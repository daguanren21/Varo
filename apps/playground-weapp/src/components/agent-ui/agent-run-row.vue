<script setup lang="ts">
import type { AgentRunRow } from './agent-run-tree.types'
import { watch } from 'wevu'
import VButton from '../ui/v-button.vue'

defineOptions({ properties: { row: { type: null, value: null } } })
const props = defineProps<{
  row: AgentRunRow | null
  disabled: boolean
}>()
const emit = defineEmits<{
  toggle: [request: { id: string, expanded: boolean }]
  select: [id: string]
}>()
// Native attachment can precede the first row. Bind the keyed child to that first ID.
let rowId: string | undefined
watch(() => props.row?.id, (id) => {
  rowId ??= id
}, { immediate: true, flush: 'sync' })

function toggle(expanded: boolean) {
  const row = props.row
  if (!props.disabled && row?.toggleText && row.id === rowId && row.expanded !== expanded) {
    emit('toggle', { id: row.id, expanded })
  }
}

function select() {
  if (!props.disabled && props.row && props.row.id === rowId) { emit('select', rowId) }
}
</script>

<template>
  <view
    v-if="row" class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 py-2 pl-3"
    role="listitem" :style="row.style" :data-status="row.status" :aria-level="row.level" :aria-label="row.label"
  >
    <view class="min-w-0 grow basis-28 break-all">
      <view class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-4 text-[var(--varo-agent-text)]">
        <text>{{ row.kindLabel }}</text>
        <text role="status" class="font-semibold" :aria-label="row.statusLabel" :style="row.statusStyle">
          {{ row.statusText }}
        </text>
        <text v-if="row.duration" class="tabular-nums">
          {{ row.duration }}
        </text>
        <text v-if="row.selected" class="font-semibold text-[var(--varo-ui-primary-text)]">
          已选中
        </text>
      </view>
      <text class="mt-1 block whitespace-pre-wrap font-semibold leading-5">
        {{ row.title }}
      </text>
      <text v-if="row.summary" class="mt-1 block whitespace-pre-wrap leading-5 text-[var(--varo-agent-text)]">
        {{ row.summary }}
      </text>
    </view>
    <view class="ml-auto flex flex-wrap items-center gap-1">
      <VButton v-if="row.expanded" variant="ghost" size="sm" :disabled="disabled" :aria-label="row.toggleLabel" :aria-pressed="row.expanded" @click="toggle(false)">
        {{ row.toggleText }}
      </VButton>
      <VButton v-else-if="row.toggleText" variant="ghost" size="sm" :disabled="disabled" :aria-label="row.toggleLabel" :aria-pressed="row.expanded" @click="toggle(true)">
        {{ row.toggleText }}
      </VButton>
      <VButton variant="text" size="sm" :disabled="disabled" :aria-label="row.selectLabel" :aria-pressed="row.selected" @click="select">
        查看
      </VButton>
    </view>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
