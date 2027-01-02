<script setup lang="ts">
import type { AgentTask } from './types'
import { computed } from 'wevu'
import AgentTaskList from './AgentTaskList.vue'

const props = withDefaults(
  defineProps<{
    busy?: boolean
    disabled?: boolean
    tasks?: AgentTask[]
    title?: string
  }>(),
  {
    busy: false,
    disabled: false,
    tasks: () => [],
    title: '执行计划',
  },
)

const emit = defineEmits<{
  approve: [task: AgentTask]
  cancel: []
  retry: [task: AgentTask]
}>()

const actionableTasks = computed(() => {
  if (props.busy) { return [] }
  return props.tasks.filter(task =>
    (task.status === 'failed' && task.retryable)
    || (task.status === 'waiting' && task.requiresApproval),
  ).map(task => ({
    approveLabel: `批准${task.title}`,
    retryLabel: `重试${task.title}`,
    rowClass: `agent-workspace-card__row is-${task.status}`,
    statusLabel: task.status === 'failed' ? '执行失败' : '等待确认',
    task,
  }))
})
const canCancel = computed(() => props.busy || props.tasks.some(task => task.status === 'running'))
const showControls = computed(() => actionableTasks.value.length > 0 || canCancel.value)

function requestTask(action: 'approve' | 'retry', id: string) {
  if (props.disabled || props.busy) { return }
  const task = props.tasks.find(item => item.id === id)
  if (!task) { return }
  if (action === 'approve' && task.status === 'waiting' && task.requiresApproval) {
    emit('approve', task)
  }
  if (action === 'retry' && task.status === 'failed' && task.retryable) {
    emit('retry', task)
  }
}

function cancel() {
  if (!props.disabled && canCancel.value) { emit('cancel') }
}
</script>

<template>
  <view class="agent-task-runner" :class="disabled && 'is-disabled'">
    <AgentTaskList class="block w-full min-w-0 max-w-full overflow-hidden" :tasks="tasks" :title="title" />

    <view v-if="showControls" class="agent-task-runner__controls">
      <view v-if="actionableTasks.length" class="agent-workspace-card__body">
        <view
          v-for="entry in actionableTasks"
          :key="entry.task.id"
          :class="entry.rowClass"
          :data-status="entry.task.status"
        >
          <view class="agent-workspace-card__copy">
            <text class="agent-workspace-card__name">
              {{ entry.task.title }}
            </text>
            <text v-if="entry.task.description" class="agent-workspace-card__detail">
              {{ entry.task.description }}
            </text>
            <text class="agent-workspace-card__chip">
              {{ entry.statusLabel }}
            </text>
          </view>
          <button
            v-if="entry.task.status === 'failed'"
            class="agent-native-button agent-workspace-card__action agent-workspace-card__action--primary"
            type="button"
            :disabled="disabled"
            :aria-label="entry.retryLabel"
            hover-class="agent-workspace-card__action--pressed"
            :hover-start-time="20"
            :hover-stay-time="70"
            @click="requestTask('retry', entry.task.id)"
          >
            重试
          </button>
          <button
            v-else
            class="agent-native-button agent-workspace-card__action agent-workspace-card__action--primary"
            type="button"
            :disabled="disabled"
            :aria-label="entry.approveLabel"
            hover-class="agent-workspace-card__action--pressed"
            :hover-start-time="20"
            :hover-stay-time="70"
            @click="requestTask('approve', entry.task.id)"
          >
            批准
          </button>
        </view>
      </view>

      <view v-if="canCancel" class="agent-task-runner__cancel">
        <text class="agent-workspace-card__hint">
          任务正在执行
        </text>
        <button
          class="agent-native-button agent-workspace-card__action agent-workspace-card__action--danger"
          type="button"
          :disabled="disabled"
          aria-label="取消当前任务"
          hover-class="agent-workspace-card__action--pressed"
          :hover-start-time="20"
          :hover-stay-time="70"
          @click="cancel"
        >
          取消
        </button>
      </view>
    </view>
  </view>
</template>

<style>
.agent-task-runner,
.agent-task-runner__controls,
.agent-workspace-card__body,
.agent-workspace-card__copy {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
  min-width: 0;
  overflow-wrap: anywhere;
}

.agent-workspace-card__row {
  display: flex;
  gap: 8px;
  align-items: center;
  min-width: 0;
  padding: 12px;
  background: var(--varo-agent-primary-soft);
  border-left: 3px solid var(--varo-ui-primary-text);
  border-radius: 0 12px 12px 0;
}

.agent-workspace-card__row.is-failed {
  background: var(--varo-agent-danger-soft);
  border-color: var(--varo-ui-danger-text);
}

.agent-workspace-card__copy {
  flex: 1;
  gap: 4px;
}

.agent-workspace-card__name {
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
  color: var(--varo-agent-foreground);
}

.agent-workspace-card__detail {
  font-size: 14px;
  line-height: 22px;
  color: var(--varo-agent-text);
}

.agent-workspace-card__hint,
.agent-workspace-card__chip {
  font-size: 12px;
  line-height: 18px;
  color: var(--varo-agent-text);
}

.agent-workspace-card__chip {
  font-weight: 500;
  color: var(--varo-ui-primary-text);
}

.agent-workspace-card__row.is-failed .agent-workspace-card__chip {
  color: var(--varo-ui-danger-text);
}

.agent-task-runner__cancel {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
}

.agent-workspace-card__action {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 40px;
  padding: 0 10px;
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  color: var(--varo-ui-danger-text);
  background: transparent;
  border: 1px solid transparent;
  border-radius: 10px;
}

.agent-workspace-card__action--primary {
  color: var(--varo-agent-primary-foreground);
  background: var(--varo-agent-primary);
}

.agent-workspace-card__row.is-failed .agent-workspace-card__action {
  color: var(--varo-agent-foreground);
  background: var(--varo-agent-surface);
  border-color: var(--varo-agent-border-strong);
}

.agent-workspace-card__action--pressed {
  opacity: 0.82;
}

.is-disabled .agent-workspace-card__action {
  opacity: 0.55;
}
</style>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>
