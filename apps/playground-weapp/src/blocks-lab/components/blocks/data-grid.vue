<script setup lang="ts">
import type { DataGridProps, GridIntent } from './data-grid-actions'
import { computed, shallowRef, watch } from 'wevu'
import VButton from '../../../components/ui/v-button.vue'
import VInput from '../../../components/ui/v-input.vue'
import { gridConfigurationError, gridEditorFields, gridIntentAllowed, gridRows } from './data-grid-actions'

defineOptions({ properties: { records: { type: Array, value: [] }, columns: { type: Array, value: [] }, columnIds: { type: Array, value: [] }, expandedIds: { type: Array, value: [] }, fieldErrors: { type: Object, value: {} }, draft: { type: null, value: null } } })
const props = withDefaults(defineProps<DataGridProps>(), { records: () => [], columns: () => [], columnIds: () => [], expandedIds: () => [], query: '', grouped: false, page: 1, total: 0, pageSize: 20, draft: null, fieldErrors: () => ({}), error: '', title: 'Basic data grid', loading: false, busy: false, disabled: false })
const emit = defineEmits<{ intent: [intent: GridIntent] }>()
const configurationError = computed(() => gridConfigurationError(props))
const blocked = computed(() => props.loading || props.busy || props.disabled || !!configurationError.value)
const queryLocked = computed(() => blocked.value || !!props.draft)
const columnChoices = computed(() => configurationError.value
  ? []
  : props.columns.map(column => ({
      id: column.id,
      selected: props.columnIds.includes(column.id),
      labelText: `Column: ${column.label}`,
      locked: blocked.value || !!column.disabled,
    })))
const sections = computed(() => configurationError.value ? [] : gridRows(props))
const editingRow = computed(() => !configurationError.value && props.records.some(record => record.id === props.draft?.rowId))
// Only keyed loops retire native nodes. Keep the keyboard through typing,
// replace Save for each draft revision, and the whole editor on row changes.
const session = shallowRef(1)
const revision = shallowRef(1)
watch(() => props.draft?.rowId, () => { session.value++ }, { flush: 'sync' })
watch(() => props.draft, () => { revision.value++ }, { deep: true, flush: 'sync' })
const editors = computed(() => {
  const draft = props.draft
  if (!draft) { return [] }
  return [{
    session: session.value,
    fields: configurationError.value ? [] : gridEditorFields(props),
    saves: [{
      revision: revision.value,
      disabled: !gridIntentAllowed(props, { action: 'save', id: draft.rowId, values: draft.values }),
    }],
  }]
})
const previousDisabled = computed(() => !gridIntentAllowed(props, { action: 'page', page: props.page - 1 }))
const nextDisabled = computed(() => !gridIntentAllowed(props, { action: 'page', page: props.page + 1 }))
const pageLabel = computed(() => `Page ${props.page} of ${Math.max(1, Math.ceil(props.total / props.pageSize))} · ${props.total} records`)
function dispatch(intent: GridIntent) {
  if (gridIntentAllowed(props, intent)) { emit('intent', intent) }
}
function toggleColumn(id: string) {
  dispatch({ action: 'columns', ids: props.columnIds.includes(id) ? props.columnIds.filter(value => value !== id) : [...props.columnIds, id] })
}
function field(source: number, fieldId: string, value: string) {
  if (source === session.value && props.draft) { dispatch({ action: 'field', id: props.draft.rowId, fieldId, value }) }
}
function save(source: number) {
  if (source === revision.value && props.draft) { dispatch({ action: 'save', id: props.draft.rowId, values: { ...props.draft.values } }) }
}
function cancel(source: number) {
  if (source === session.value && props.draft) { dispatch({ action: 'cancel', id: props.draft.rowId }) }
}
</script>

<template>
  <view class="grid min-w-0 gap-4 bg-[var(--varo-ui-surface)] p-4 text-sm leading-6 text-[var(--varo-ui-text)]" :aria-label="title" :aria-busy="loading || busy">
    <text class="block break-words text-xl font-semibold">
      {{ title }}
    </text><text class="block">
      Base · Columns · Editing · Expansion · Filtering · Grouping. Up to 8 columns and 50 records per page (default 20). Pagination is not virtualization.
    </text>
    <text v-if="loading" role="status">
      Loading records…
    </text><text v-if="busy" role="status">
      Grid decision pending
    </text><text v-if="error" role="alert" class="block break-words text-[var(--varo-ui-danger-text)]">
      {{ error }}
    </text><text v-if="configurationError" role="alert">
      {{ configurationError }}
    </text>
    <template v-else>
      <VInput :value="query" label="Filter records" placeholder="Filter local records" :disabled="queryLocked" @update:value="dispatch({ action: 'filter', query: $event })" />
      <view class="flex flex-wrap gap-2">
        <VButton variant="outline" aria-label="Group records" :aria-pressed="grouped" :disabled="queryLocked" @click="dispatch({ action: 'group', grouped: !grouped })">
          Group records
        </VButton><VButton v-for="column in columnChoices" :key="column.id" variant="outline" :aria-label="column.labelText" :aria-pressed="column.selected" :disabled="column.locked" @click="toggleColumn(column.id)">
          {{ column.labelText }}<text v-if="column.selected">
            (shown)
          </text>
        </VButton>
      </view>
      <view v-for="section in sections" :key="section.id" class="grid gap-3">
        <text v-if="section.label" class="block break-words font-semibold" data-grid-group="heading">
          {{ section.label }}
        </text><view v-for="row in section.rows" :key="row.id" class="grid min-w-0 gap-2 border-t border-[var(--varo-ui-border)] pt-3" :data-grid-record="row.id">
          <text class="block break-words font-semibold">
            {{ row.primary }}
          </text><text v-for="cell in row.fields" :key="cell.id" class="block break-words" :data-grid-cell="cell.id">
            {{ cell.label }}: {{ cell.value }}
          </text><view class="flex flex-wrap gap-2">
            <VButton variant="outline" :aria-label="row.expandLabel" :disabled="row.expandLocked" @click="dispatch({ action: 'expand', id: row.id, expanded: !row.expanded })">
              {{ row.expandLabel }}
            </VButton><VButton variant="outline" :aria-label="row.editLabel" :disabled="row.editLocked" @click="dispatch({ action: 'edit', id: row.id })">
              {{ row.editLabel }}
            </VButton>
          </view><text v-if="row.expanded" class="block break-words" data-grid-detail="expanded">
            {{ row.detail }}
          </text>
        </view>
      </view>
      <text v-if="!records.length && !loading" role="status">
        No matching records
      </text>
      <view class="flex flex-wrap items-center gap-2">
        <VButton variant="outline" aria-label="Previous records" :disabled="previousDisabled" @click="dispatch({ action: 'page', page: page - 1 })">
          Previous records
        </VButton><text data-grid-page="current">
          {{ pageLabel }}
        </text><VButton variant="outline" aria-label="Next records" :disabled="nextDisabled" @click="dispatch({ action: 'page', page: page + 1 })">
          Next records
        </VButton>
      </view>
    </template>
    <view v-for="editor in editors" :key="editor.session" class="grid gap-3 border-t border-[var(--varo-ui-border)] pt-3" role="group" aria-label="Edit record">
      <text class="block font-semibold">
        Edit record
      </text><text v-if="!configurationError && !editingRow" role="alert">
        The editing record is not on the current page. Cancel to close the retained draft.
      </text>
      <VInput
        v-for="entry in editor.fields" :key="entry.id" :label="entry.label" :placeholder="entry.placeholder"
        :value="entry.value" :disabled="entry.locked || blocked" :invalid="!!entry.error"
        :error-message="entry.error" @update:value="field(editor.session, entry.id, $event)"
      />
      <view class="flex flex-wrap gap-2">
        <VButton v-for="action in editor.saves" :key="action.revision" aria-label="Save record" :disabled="action.disabled" @click="save(action.revision)">
          Save record
        </VButton><VButton variant="ghost" aria-label="Cancel edit" @click="cancel(editor.session)">
          Cancel edit
        </VButton>
      </view>
    </view>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
