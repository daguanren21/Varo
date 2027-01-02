<script setup lang="ts">
import type { AgentActivityAction, AgentActivityTask } from './agent-activity-actions'
import { computed } from 'wevu'
import AgentActivity from '../agent-ui/AgentActivity.vue'
import VButton from '../ui/v-button.vue'
import { agentActivityRows, canRequestAgentActivityAction } from './agent-activity-actions'

defineOptions({
  properties: {
    items: { type: Array, value: [] },
  },
})

const props = withDefaults(defineProps<{
  items: AgentActivityTask[]
  disabled?: boolean
  title?: string
  emptyText?: string
}>(), {
  items: () => [],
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

const activityItems = computed(() => props.items.map(item =>
  item.status === 'waiting' && item.requiresApproval !== true && item.actions?.includes('approve')
    ? { ...item, requiresApproval: true }
    : item,
))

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
  <view class="grid min-w-0 grid-cols-1 gap-3 text-[var(--varo-agent-foreground)] [overflow-wrap:anywhere]" :aria-label="title">
    <AgentActivity class="block min-w-0" :items="activityItems" :title="title" />
    <text v-if="!items.length" class="p-3 text-center text-sm leading-[22px] text-[var(--varo-agent-muted)]" role="status">
      {{ emptyText }}
    </text>
    <view v-else class="min-w-0 overflow-hidden rounded-[var(--varo-agent-radius)] border border-[var(--varo-agent-border)] bg-[var(--varo-agent-surface)]">
      <view class="flex items-center justify-between gap-2 p-3">
        <text class="text-base font-semibold">
          Task actions
        </text>
        <text class="rounded-full bg-[var(--varo-agent-primary-soft)] px-2.5 py-1 text-xs leading-[18px] text-[var(--varo-ui-primary-text)] tabular-nums">
          {{ rows.length }}
        </text>
      </view>
      <view class="grid min-w-0 grid-cols-1" role="list" aria-label="Task actions">
        <view
          v-for="row in rows"
          :key="row.id"
          class="flex min-w-0 flex-wrap items-center gap-2 border-t border-[var(--varo-agent-border)] p-3"
          :class="row.rowClass"
          :data-activity-task="row.id"
          role="listitem"
        >
          <text class="min-w-0 text-base leading-[22px] font-semibold">
            {{ row.title }}
          </text>
          <view v-if="row.actions.length" class="ml-auto flex max-w-full flex-wrap justify-end gap-2 text-sm">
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
          </view>
          <text v-else class="ml-auto text-xs leading-[18px] text-[var(--varo-agent-muted)]">
            No actions available
          </text>
        </view>
      </view>
    </view>
  </view>
</template>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>
