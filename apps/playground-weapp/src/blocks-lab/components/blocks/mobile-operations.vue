<script setup lang="ts">
import type { MobileOperationsProps, OperationFilters, OperationsIntent } from './mobile-operations-actions'
import { computed } from 'wevu'
import VButton from '../../../components/ui/v-button.vue'
import VInput from '../../../components/ui/v-input.vue'
import { operationRows, operationsIntentAllowed, operationsPageError } from './mobile-operations-actions'
import OperationDetail from './mobile-operations-detail.vue'

defineOptions({ properties: {
  items: { type: Array, value: [] },
  statuses: { type: Array, value: [] },
  categories: { type: Array, value: [] },
  filters: { type: Object, value: { search: '', status: '', category: '' } },
} })
const props = withDefaults(defineProps<MobileOperationsProps>(), { items: () => [], statuses: () => [], categories: () => [], filters: () => ({ search: '', status: '', category: '' }), page: 1, total: 0, selectedId: '', pageSize: 20, title: 'Operations', loading: false, busy: false, disabled: false, error: '' })
const emit = defineEmits<{ intent: [intent: OperationsIntent] }>()
const configurationError = computed(() => operationsPageError(props.items, props.page, props.pageSize, props.total))
const blocked = computed(() => props.loading || props.busy || props.disabled || !!configurationError.value || !!props.error)
const pageCount = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))
const progress = computed(() => `Page ${props.page} of ${pageCount.value} · ${props.total} records · up to ${props.pageSize} per page`)
const rows = computed(() => configurationError.value
  ? []
  : operationRows(props, blocked.value).map(row => ({
      ...row,
      label: `View ${row.title}`,
    })))
// A keyed native loop retires the old Close button even for a direct A → B switch.
const selections = computed(() => {
  const id = props.selectedId
  if (!id) { return [] }
  const item = configurationError.value ? null : props.items.find(row => row.id === id && row.canView === true) ?? null
  return [{ id, item }]
})
const statusChoices = computed(() => props.statuses.map(choice => ({ ...choice, label: `Status: ${choice.label}`, selected: choice.id === props.filters.status, locked: blocked.value || !!choice.disabled || choice.id === props.filters.status })))
const categoryChoices = computed(() => props.categories.map(choice => ({ ...choice, label: `Category: ${choice.label}`, selected: choice.id === props.filters.category, locked: blocked.value || !!choice.disabled || choice.id === props.filters.category })))
function dispatch(intent: OperationsIntent) {
  if (operationsIntentAllowed(props, intent)) { emit('intent', intent) }
}
function filter(key: keyof OperationFilters, value: string) {
  dispatch({ type: 'filter', filters: { ...props.filters, [key]: value } })
}
</script>

<template>
  <view class="grid min-w-0 gap-4 bg-[var(--varo-ui-surface)] p-4 text-sm leading-6 text-[var(--varo-ui-text)]" :aria-label="title" :aria-busy="loading || busy">
    <text class="block break-words text-xl font-semibold">
      {{ title }}
    </text>
    <view class="grid gap-3" aria-label="Operation filters">
      <VInput :value="filters.search" label="Search records" placeholder="Search titles and summaries" :disabled="blocked" @update:value="filter('search', $event)" />
      <view class="flex flex-wrap gap-2" role="group" aria-label="Status filter">
        <VButton v-for="choice in statusChoices" :key="choice.id" variant="outline" :aria-pressed="choice.selected" :disabled="choice.locked" @click="filter('status', choice.id)">
          {{ choice.label }}
        </VButton>
      </view>
      <view class="flex flex-wrap gap-2" role="group" aria-label="Category filter">
        <VButton v-for="choice in categoryChoices" :key="choice.id" variant="outline" :aria-pressed="choice.selected" :disabled="choice.locked" @click="filter('category', choice.id)">
          {{ choice.label }}
        </VButton>
      </view>
    </view>
    <text v-if="loading" role="status">
      Loading records; retained data is read-only.
    </text>
    <text v-if="busy" role="status">
      Awaiting application decision
    </text>
    <text v-if="error" class="block break-words text-[var(--varo-ui-danger-text)]" role="alert">
      {{ error }}
    </text>
    <text v-if="configurationError" class="block break-words text-[var(--varo-ui-danger-text)]" role="alert">
      {{ configurationError }}
    </text>
    <text v-else-if="!items.length && !loading" role="status">
      No records match these filters.
    </text>
    <view class="grid gap-4" role="list" aria-label="Operation records">
      <view v-for="row in rows" :key="row.key" role="listitem" class="grid min-w-0 gap-2 border-b border-[var(--varo-ui-border-lighter)] pb-3">
        <text class="block break-words font-semibold">
          {{ row.title }}
        </text><text class="block break-words">
          {{ row.summary }}
        </text><text class="block break-words">
          Status: {{ row.statusLabel }}
        </text><text v-if="row.error" class="block break-words text-[var(--varo-ui-danger-text)]" role="alert">
          {{ row.error }}
        </text><VButton variant="outline" :aria-label="row.label" :disabled="row.locked" @click="dispatch({ type: 'select', id: row.id, revision: row.revision })">
          {{ row.label }}
        </VButton>
      </view>
    </view>
    <view v-if="!configurationError" class="grid gap-2" aria-label="Pagination">
      <text role="status">
        {{ progress }}
      </text><view class="flex flex-wrap gap-2">
        <VButton variant="outline" aria-label="Previous page" :disabled="blocked || page <= 1" @click="dispatch({ type: 'page', page: page - 1 })">
          Previous page
        </VButton><VButton variant="outline" aria-label="Next page" :disabled="blocked || page >= pageCount" @click="dispatch({ type: 'page', page: page + 1 })">
          Next page
        </VButton>
      </view>
    </view>
    <OperationDetail v-for="selection in selections" :key="selection.id" :item="selection.item" :disabled="blocked" @action="dispatch" @close="dispatch({ type: 'close' })" />
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
