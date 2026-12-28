<script setup lang="ts">
import type { AgentMemoryIntent, AgentMemoryPanelProps, MemoryAction, MemoryRow } from './agent-memory-panel.types'
import { onBeforeUnmount, ref, shallowRef, watch } from 'wevu'
import { memoryRows, memoryStep } from './agent-memory-panel.types'
import AgentMemoryRow from './agent-memory-row.vue'

defineOptions({ properties: { entries: { type: Array, value: [] } } })
const props = withDefaults(defineProps<AgentMemoryPanelProps>(), { disabled: false, readonly: false })
const emit = defineEmits<{ intent: [intent: AgentMemoryIntent] }>()
const rows = ref<MemoryRow[]>([])
const invalid = shallowRef('')
let generation = 0
let disposed = false
onBeforeUnmount(() => { disposed = true })

watch(() => [props.entries, props.disabled, props.readonly], () => {
  const next = memoryRows(props, rows.value, ++generation)
  invalid.value = typeof next === 'string' ? next : ''
  rows.value = typeof next === 'string' ? [] : next
}, { deep: true, immediate: true, flush: 'sync' })

function act(action: MemoryAction) {
  if (disposed) { return }
  const index = rows.value.findIndex(row => row.key === action.key)
  if (index < 0) { return }
  const next = memoryStep(rows.value[index], action, ++generation)
  if (!next) { return }
  rows.value[index] = next.row
  if (next.intent) { emit('intent', next.intent) }
}
</script>

<template>
  <view class="agent-memory-panel grid min-w-0 grid-cols-1 gap-3 text-sm text-[var(--varo-agent-foreground)]" role="region" aria-label="长期记忆">
    <text v-if="invalid" class="text-[var(--varo-ui-danger-text)]" role="alert">
      {{ invalid }}
    </text>
    <text v-else-if="!rows.length" class="rounded-xl bg-[var(--varo-agent-fill)] p-4 text-[var(--varo-agent-text)]" role="status">
      暂无长期记忆
    </text>
    <template v-else>
      <text v-if="disabled" class="text-[var(--varo-agent-text)]" role="status">
        记忆管理已停用
      </text>
      <AgentMemoryRow v-for="row in rows" :key="row.key" :row="row" @action="act" />
    </template>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
