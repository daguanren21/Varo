<script setup lang="ts">
import type { AgentActivityAction, AgentActivityTask } from './agent-activity-actions'
import { computed } from 'vue'
import { AgentActivity } from '../agent-ui/advanced'
import { VButton } from '../ui/button'
import { agentActivityRows, canRequestAgentActivityAction } from './agent-activity-actions'

const props = withDefaults(defineProps<{
  items: AgentActivityTask[]
  disabled?: boolean
  title?: string
  emptyText?: string
}>(), {
  disabled: false,
  title: 'Task activity',
  emptyText: 'No activity yet',
})

const emit = defineEmits<{
  start: [item: AgentActivityTask]
  approve: [item: AgentActivityTask]
  retry: [item: AgentActivityTask]
  cancel: [item: AgentActivityTask]
}>()

const rows = computed(() => agentActivityRows(props.items, props.disabled))

function request(id: string, action: AgentActivityAction) {
  const item = props.items.find(candidate => candidate.id === id)
  if (!item || !canRequestAgentActivityAction(item, action, props.disabled)) { return }
  switch (action) {
    case 'start': emit('start', item); break
    case 'approve': emit('approve', item); break
    case 'retry': emit('retry', item); break
    case 'cancel': emit('cancel', item); break
  }
}
</script>

<template>
  <section class="grid min-w-0 grid-cols-1 gap-3 text-[var(--varo-agent-foreground)] [overflow-wrap:anywhere]" :aria-label="title">
    <AgentActivity :items="items" :title="title" />
    <p v-if="!items.length" class="m-0 p-3 text-center text-sm leading-[22px] text-[var(--varo-agent-muted)]" role="status">
      {{ emptyText }}
    </p>
    <div v-else class="min-w-0 overflow-hidden rounded-[var(--varo-agent-radius)] border border-[var(--varo-agent-border)] bg-[var(--varo-agent-surface)]">
      <header class="flex items-center justify-between gap-2 p-3">
        <strong class="text-base font-semibold">Task actions</strong>
        <span class="rounded-full bg-[var(--varo-agent-primary-soft)] px-2.5 py-1 text-xs leading-[18px] text-[var(--varo-ui-primary-text)] tabular-nums">{{ rows.length }}</span>
      </header>
      <ul class="m-0 grid min-w-0 list-none grid-cols-1 p-0" aria-label="Task actions">
        <li
          v-for="row in rows"
          :key="row.id"
          class="flex min-w-0 flex-wrap items-center gap-2 border-t border-[var(--varo-agent-border)] p-3"
          :class="row.rowClass"
          :data-activity-task="row.id"
        >
          <span class="min-w-0 text-base leading-[22px] font-semibold">{{ row.title }}</span>
          <div v-if="row.actions.length" class="ml-auto flex max-w-full flex-wrap justify-end gap-2 text-sm">
            <VButton
              v-for="action in row.actions"
              :key="action.action"
              :variant="action.variant"
              :color="action.color"
              :aria-label="action.ariaLabel"
              :disabled="action.disabled"
              @click="request(row.id, action.action)"
            >
              {{ action.label }}
            </VButton>
          </div>
          <span v-else class="ml-auto text-xs leading-[18px] text-[var(--varo-agent-muted)]">No actions available</span>
        </li>
      </ul>
    </div>
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-icon.css';
@import '../../styles/varo-file-type.css';
@import '../../styles/varo-agent.css';
@import '../agent-ui/agent-advanced.css';
@import '../agent-ui/agent-artifact.css';
@import '../../styles/varo-button.css';
</style>
