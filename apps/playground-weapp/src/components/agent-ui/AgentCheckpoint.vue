<script setup lang="ts">
import type { AgentCheckpointIntent, AgentCheckpointProps, CheckpointAction, CheckpointPreview } from './agent-checkpoint.types'
import { computed, shallowRef, watch } from 'wevu'
import AgentCheckpointRow from './agent-checkpoint-row.vue'
import { checkpointAction, checkpointRows } from './agent-checkpoint.types'

defineOptions({
  properties: {
    checkpoints: { type: Array, value: [] },
    currentId: { type: null, value: null },
  },
})
const props = withDefaults(defineProps<AgentCheckpointProps>(), { disabled: false, restoring: false, error: '' })
const emit = defineEmits<{ restore: [intent: AgentCheckpointIntent] }>()
const preview = shallowRef<CheckpointPreview | null>(null)
let step = 0
const rows = computed(() => checkpointRows(props, preview.value))
const failed = computed(() => Boolean(props.error))

watch(rows, (items) => {
  if (preview.value && !items.some(item => item.selected)) { preview.value = null }
}, { flush: 'sync' })

function act(action: CheckpointAction) {
  const result = checkpointAction(rows.value, action, props.currentId, ++step)
  if (!result) { return }
  preview.value = result.preview
  if (result.restore) { emit('restore', result.restore) }
}
</script>

<template>
  <view class="agent-checkpoint grid min-w-0 grid-cols-1 gap-2 text-sm text-[var(--varo-agent-foreground)]" role="region" aria-label="检查点历史">
    <text v-if="restoring" class="text-[var(--varo-ui-primary-text)]" role="status">
      正在恢复快照
    </text>
    <text v-else-if="disabled" class="text-[var(--varo-agent-text)]" role="status">
      检查点已停用
    </text>
    <text v-if="error" class="whitespace-pre-wrap break-all text-[var(--varo-ui-danger-text)]" role="alert">
      {{ error }}
    </text>
    <view v-if="rows.length" class="grid min-w-0 grid-cols-1 gap-2" role="list">
      <AgentCheckpointRow v-for="row in rows" :key="row.key" :row="row" :failed="failed" @action="act" />
    </view>
    <text v-else class="text-[var(--varo-agent-text)]" role="status">
      暂无检查点
    </text>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
