<script setup lang="ts">
import type { AgentTask } from './types'
import { computed } from 'wevu'
import { agentCheckIcon, agentCloseIcon } from './agent-icons'
import { agentPartStatusLabels } from './presentation'

const props = withDefaults(
  defineProps<{
    tasks?: AgentTask[]
    title?: string
  }>(),
  {
    tasks: () => [],
    title: '执行计划',
  },
)

const summary = computed(() => {
  const tasks = props.tasks
  let completed = 0
  let currentIndex = -1
  let failedTask: AgentTask | undefined
  let approvalTask: AgentTask | undefined

  for (let index = 0; index < tasks.length; index++) {
    const task = tasks[index]!
    if (task.status === 'completed') { completed += 1 }
    else if (task.status === 'running' && currentIndex === -1) { currentIndex = index }
    else if (task.status === 'failed') { failedTask ??= task }
    else if (task.status === 'waiting' && task.requiresApproval) { approvalTask ??= task }
  }

  const hints: string[] = []
  const currentTask = tasks[currentIndex]
  if (currentTask) { hints.push(`正在执行 ${currentTask.title}`) }
  if (failedTask) { hints.push(`阻塞于 ${failedTask.title}`) }
  if (approvalTask) { hints.push(`等待确认 ${approvalTask.title}`) }
  if (!hints.length) {
    if (!tasks.length) { hints.push('暂无任务') }
    else if (completed === tasks.length) { hints.push('全部完成') }
    else { hints.push(agentPartStatusLabels.waiting) }
  }

  return { completed, currentIndex, hints }
})
const displayTasks = computed(() =>
  props.tasks.map((task, index) => {
    const ariaCurrent: 'step' | undefined = index === summary.value.currentIndex ? 'step' : undefined
    return {
      ...task,
      ariaCurrent,
      indexLabel: String(index + 1),
      itemClass: `agent-task-list__item is-${task.status}`,
      progressWidth: task.progress === undefined ? '' : `${Math.min(100, Math.max(0, task.progress))}%`,
      statusLabel: task.status === 'waiting' && task.requiresApproval ? '等待确认' : agentPartStatusLabels[task.status],
    }
  }),
)
</script>

<template>
  <view class="agent-task-list" aria-live="polite">
    <view class="agent-task-list__header">
      <view class="agent-task-list__heading">
        <text class="agent-task-list__title">
          {{ title }}
        </text>
        <text v-for="hint in summary.hints" :key="hint" class="agent-task-list__hint">
          {{ hint }}
        </text>
      </view>
      <text class="agent-task-list__count">
        已完成 {{ summary.completed }}/{{ tasks.length }}
      </text>
    </view>
    <view class="agent-task-list__body">
      <view
        v-for="task in displayTasks"
        :key="task.id"
        :class="task.itemClass"
        :data-status="task.status"
        :aria-current="task.ariaCurrent"
      >
        <view class="agent-task-list__marker" aria-hidden="true">
          <image v-if="task.status === 'completed'" class="agent-task-list__icon" :src="agentCheckIcon" mode="aspectFit" />
          <image v-else-if="task.status === 'failed'" class="agent-task-list__icon" :src="agentCloseIcon" mode="aspectFit" />
          <view v-else-if="task.status === 'running'" class="agent-task-list__pulse" />
          <text v-else>
            {{ task.indexLabel }}
          </text>
        </view>
        <view class="agent-task-list__copy">
          <view class="agent-task-list__row">
            <text class="agent-task-list__name">
              {{ task.title }}
            </text>
            <view class="agent-task-list__meta">
              <text class="agent-task-list__chip">
                {{ task.statusLabel }}
              </text>
              <text v-if="task.meta" class="agent-task-list__duration">
                {{ task.meta }}
              </text>
            </view>
          </view>
          <text v-if="task.description" class="agent-task-list__description">
            {{ task.description }}
          </text>
          <view v-if="task.progressWidth" class="agent-task-list__track" aria-hidden="true">
            <view class="agent-task-list__fill" :style="`width:${task.progressWidth}`" />
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<style>
.agent-task-list {
  min-width: 0;
  color: var(--varo-agent-foreground);
  overflow-wrap: anywhere;
}

.agent-task-list__header {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  justify-content: space-between;
}

.agent-task-list__heading {
  display: grid;
  gap: 2px;
  min-width: 0;
}

.agent-task-list__title {
  font-size: 16px;
  font-weight: 600;
  line-height: 22px;
}

.agent-task-list__hint,
.agent-task-list__count,
.agent-task-list__duration {
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  line-height: 18px;
  color: var(--varo-agent-text);
}

.agent-task-list__description {
  font-size: 14px;
  line-height: 22px;
  color: var(--varo-agent-text);
}

.agent-task-list__count {
  flex: none;
}

.agent-task-list__body {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  padding: 8px 0 0 12px;
}

.agent-task-list__item {
  position: relative;
  padding: 8px 0 8px 18px;
  border-left: 1px solid var(--varo-agent-border);
}

.agent-task-list__marker {
  position: absolute;
  top: 14px;
  left: -11px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  font-size: 10px;
  font-weight: 800;
  color: var(--varo-agent-muted, #667085);
  background: var(--varo-agent-surface, #fff);
  border: 1px solid var(--varo-agent-border, #dbe3ea);
  border-radius: 999px;
}

.agent-task-list__item.is-completed .agent-task-list__marker {
  color: var(--varo-ui-success-text);
  background: var(--varo-agent-success-soft, #dcfce7);
  border-color: var(--varo-agent-success, #16a34a);
}

.agent-task-list__item.is-running .agent-task-list__marker {
  color: var(--varo-ui-primary-text);
  background: var(--varo-agent-primary-soft, #ccfbf1);
  border-color: var(--varo-agent-primary, #0f766e);
}

.agent-task-list__item.is-failed .agent-task-list__marker {
  color: var(--varo-ui-danger-text);
  background: var(--varo-agent-danger-soft, #fee2e2);
  border-color: var(--varo-agent-danger, #dc2626);
}

.agent-task-list__icon {
  width: 12px;
  height: 12px;
}

.agent-task-list__pulse {
  width: 7px;
  height: 7px;
  background: currentcolor;
  border-radius: 999px;
  animation: agent-task-list-pulse 1s ease-in-out infinite;
}

.agent-task-list__copy {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
}

.agent-task-list__row,
.agent-task-list__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 8px;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
}

.agent-task-list__name {
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
}

.agent-task-list__chip {
  padding: 2px 7px;
  font-size: 12px;
  font-weight: 600;
  line-height: 18px;
  color: var(--varo-agent-text);
  border: 1px solid var(--varo-agent-border);
  border-radius: 999px;
}

.agent-task-list__item.is-completed .agent-task-list__chip {
  color: var(--varo-ui-success-text);
  background: var(--varo-agent-success-soft, #dcfce7);
}

.agent-task-list__item.is-running .agent-task-list__chip {
  color: var(--varo-ui-primary-text);
  background: var(--varo-agent-primary-soft, #ccfbf1);
}

.agent-task-list__item.is-failed .agent-task-list__chip {
  color: var(--varo-ui-danger-text);
  background: var(--varo-agent-danger-soft, #fee2e2);
}

.agent-task-list__track {
  width: 100%;
  height: 4px;
  overflow: hidden;
  background: var(--varo-agent-fill, #f1f5f9);
  border-radius: 999px;
}

.agent-task-list__fill {
  height: 100%;
  background: var(--varo-agent-primary, #0f766e);
  border-radius: inherit;
}

.agent-task-list__item.is-completed .agent-task-list__fill {
  background: var(--varo-agent-success, #16a34a);
}

.agent-task-list__item.is-failed .agent-task-list__fill {
  background: var(--varo-agent-danger, #dc2626);
}

.agent-task-list__item.is-running {
  background: color-mix(in srgb, var(--varo-agent-primary-soft, #ccfbf1) 42%, transparent);
  border-radius: 0 12px 12px 0;
}

@keyframes agent-task-list-pulse {
  50% {
    opacity: 0.35;
  }
}

@media (prefers-reduced-motion: reduce) {
  .agent-task-list__pulse {
    animation: none;
  }
}
</style>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>
