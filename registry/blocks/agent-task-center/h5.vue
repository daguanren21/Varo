<script setup lang="ts">
import type { InboxFilter } from './agent-inbox.types'
import type { AgentCenterTask } from './agent-task-center.types'
import { computed } from 'vue'
import AgentAwaySummary from '../agent-ui/AgentAwaySummary.vue'
import AgentInbox from './agent-inbox.vue'
import { summarizeAgentTasks } from './agent-task-center.types'

const props = defineProps<{
  tasks: readonly AgentCenterTask[]
  since?: number
  filter?: InboxFilter
  pendingIds?: readonly string[]
  acknowledging?: boolean
  disabled?: boolean
}>()
const emit = defineEmits<{
  'open': [id: string]
  'retry': [id: string]
  'acknowledge': [watermark: number]
  'update:filter': [filter: InboxFilter]
}>()
const summary = computed(() => summarizeAgentTasks(props.tasks, props.since))

function acknowledge(watermark: number) {
  if (!props.disabled && !props.acknowledging && summary.value?.watermark === watermark) { emit('acknowledge', watermark) }
}
</script>

<template>
  <div class="grid min-w-0 grid-cols-1 gap-3">
    <AgentAwaySummary v-if="summary" :summary="summary" :disabled="disabled" :acknowledging="acknowledging" @acknowledge="acknowledge" />
    <AgentInbox
      :tasks="tasks" :filter="filter" :pending-ids="pendingIds" :disabled="disabled"
      @update:filter="emit('update:filter', $event)" @open="emit('open', $event)" @retry="emit('retry', $event)"
    />
  </div>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-card.css';
</style>
