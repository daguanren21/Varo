<script setup lang="ts">
import type { InboxFilter } from './agent-inbox.types'
import type { AgentCenterTask } from './agent-task-center.types'
import { computed } from 'wevu'
import AgentAwaySummary from '../agent-ui/AgentAwaySummary.vue'
import AgentInbox from './agent-inbox.vue'
import { summarizeAgentTasks } from './agent-task-center.types'

defineOptions({
  properties: {
    tasks: { type: Array, value: [] },
    since: { type: null, value: null },
    filter: { type: null, value: null },
    pendingIds: { type: Array, value: [] },
  },
})
const props = withDefaults(defineProps<{
  tasks: readonly AgentCenterTask[]
  since?: number
  filter?: InboxFilter
  pendingIds?: readonly string[]
  acknowledging?: boolean
  disabled?: boolean
}>(), { acknowledging: false, disabled: false })
const emit = defineEmits<{
  'open': [id: string]
  'retry': [id: string]
  'acknowledge': [watermark: number]
  'update:filter': [filter: InboxFilter]
}>()
const summary = computed(() => summarizeAgentTasks(props.tasks ?? [], props.since))

function acknowledge(watermark: number) {
  if (!props.disabled && !props.acknowledging && summary.value?.watermark === watermark) { emit('acknowledge', watermark) }
}
</script>

<template>
  <view class="grid min-w-0 grid-cols-1 gap-3">
    <AgentAwaySummary v-if="summary" :summary="summary" :disabled="disabled" :acknowledging="acknowledging" @acknowledge="acknowledge" />
    <AgentInbox
      :tasks="tasks" :filter="filter" :pending-ids="pendingIds" :disabled="disabled"
      @update:filter="emit('update:filter', $event)" @open="emit('open', $event)" @retry="emit('retry', $event)"
    />
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
