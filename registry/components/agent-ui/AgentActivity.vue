<script setup lang="ts">
import type { ClassValue } from '../../lib/cn'
import type { AgentActivityItem, AgentActivityStatus } from './advanced-types'
import { computed, shallowRef, watch } from 'wevu'
import { cn } from '../../lib/cn'
import { agentChevronDownIcon, agentSearchIcon, agentSparklesIcon, agentToolIcon } from './agent-icons'
import { agentPartStatusLabels } from './presentation'

defineOptions({
  properties: {
    expandedIds: { type: null, value: null },
  },
})

const props = withDefaults(
  defineProps<{
    className?: ClassValue
    defaultExpandedIds?: string[]
    expandable?: boolean
    expandedIds?: string[]
    items?: AgentActivityItem[]
    title?: string
  }>(),
  {
    defaultExpandedIds: () => [],
    expandable: false,
    expandedIds: undefined,
    items: () => [],
    title: 'Agent activity',
  },
)

const emit = defineEmits<{
  'update:expandedIds': [ids: string[]]
}>()
const internalExpandedIds = shallowRef([...props.defaultExpandedIds])
const expandedIds = computed(() => props.expandedIds ?? internalExpandedIds.value)
watch(() => props.items.map(item => item.id), (ids) => {
  internalExpandedIds.value = internalExpandedIds.value.filter(id => ids.includes(id))
}, { immediate: true })

function toggleItem(item: AgentActivityItem) {
  if (!props.expandable || !item.detail) { return }
  const next = expandedIds.value.includes(item.id)
    ? expandedIds.value.filter(id => id !== item.id)
    : [...expandedIds.value, item.id]
  if (props.expandedIds == null) { internalExpandedIds.value = next }
  emit('update:expandedIds', next)
}

const rootClass = computed(() => cn('agent-activity', props.className))
const summary = computed(() => {
  const items = props.items
  let completed = 0
  let currentIndex = -1
  let failedItem: AgentActivityItem | undefined
  let approvalItem: AgentActivityItem | undefined
  let waiting = false
  let queued = false

  for (let index = 0; index < items.length; index++) {
    const item = items[index]!
    if (item.status === 'completed') { completed += 1 }
    else if (item.status === 'running' && currentIndex === -1) { currentIndex = index }
    else if (item.status === 'failed') { failedItem ??= item }
    else if (item.status === 'waiting') {
      if (item.requiresApproval === true) { approvalItem ??= item }
      else { waiting = true }
    }
    else if (item.status === 'queued') { queued = true }
  }

  const hints: string[] = []
  const currentItem = items[currentIndex]
  if (currentItem) { hints.push(`正在执行 ${currentItem.title}`) }
  if (failedItem) { hints.push(`阻塞于 ${failedItem.title}`) }
  if (approvalItem) { hints.push(`等待确认 ${approvalItem.title}`) }
  if (!hints.length) {
    if (!items.length) { hints.push('暂无活动') }
    else if (completed === items.length) { hints.push('全部完成') }
    else if (waiting) { hints.push(agentPartStatusLabels.waiting) }
    else if (queued) { hints.push('排队中') }
    else { hints.push('活动已结束') }
  }

  return { completed, currentIndex, hints }
})
const displayItems = computed(() =>
  props.items.map((item, index) => {
    const ariaCurrent: 'step' | undefined = index === summary.value.currentIndex ? 'step' : undefined
    const expandable = props.expandable && !!item.detail
    const expanded = expandedIds.value.includes(item.id)
    return {
      ...item,
      ariaCurrent,
      expandable,
      expanded,
      showDetail: !!item.detail && (!expandable || expanded),
      chevronClass: cn('agent-activity__chevron', expanded && 'is-open'),
      itemClass: `agent-activity__item is-${item.status} is-${item.kind}`,
      kindLabel: item.kind === 'reasoning'
        ? '推理'
        : item.kind === 'search'
          ? '检索'
          : item.kind === 'tool'
            ? '工具'
            : '轨迹',
      kindIcon: item.kind === 'search'
        ? agentSearchIcon
        : item.kind === 'tool'
          ? agentToolIcon
          : agentSparklesIcon,
      statusChipClass: `agent-advanced__status is-${item.status}`,
      statusLabel: item.status === 'queued'
        ? '排队中'
        : item.status === 'cancelled'
          ? '已取消'
          : item.status === 'waiting' && item.requiresApproval === true
            ? '等待确认'
            : agentPartStatusLabels[item.status],
    }
  }),
)

function statusDotClass(status: AgentActivityStatus) {
  return cn(
    'agent-activity__status-dot',
    `is-${status}`,
    status === 'running' && 'agent-activity__running',
  )
}
</script>

<template>
  <view :class="rootClass" aria-live="polite">
    <view class="agent-activity__header">
      <view class="agent-activity__heading">
        <text class="agent-activity__title">
          {{ title }}
        </text>
        <text v-for="hint in summary.hints" :key="hint" class="agent-activity__hint">
          {{ hint }}
        </text>
      </view>
      <text class="agent-activity__count">
        已完成 {{ summary.completed }}/{{ items.length }}
      </text>
    </view>
    <view class="agent-activity__body">
      <view
        v-for="item in displayItems"
        :key="item.id"
        :class="item.itemClass"
        :data-kind="item.kind"
        :data-status="item.status"
        :aria-current="item.ariaCurrent"
      >
        <view class="agent-activity__kind" aria-hidden="true">
          <image class="agent-activity__kind-icon" :src="item.kindIcon" mode="aspectFit" />
        </view>
        <view class="agent-activity__copy">
          <button v-if="item.expandable" class="agent-native-button agent-native-button--block agent-activity__row agent-activity__trigger" :aria-expanded="item.expanded" @click="toggleItem(item)">
            <text class="agent-activity__name">
              {{ item.title }}
            </text>
            <view :class="item.statusChipClass" :data-status="item.status">
              <view :class="statusDotClass(item.status)" aria-hidden="true" />
              <text>{{ item.statusLabel }}</text>
            </view>
            <image :class="item.chevronClass" :src="agentChevronDownIcon" mode="aspectFit" aria-hidden="true" />
          </button>
          <view v-else class="agent-activity__row">
            <text class="agent-activity__name">
              {{ item.title }}
            </text>
            <view :class="item.statusChipClass" :data-status="item.status">
              <view :class="statusDotClass(item.status)" aria-hidden="true" />
              <text>{{ item.statusLabel }}</text>
            </view>
          </view>
          <view class="agent-activity__meta">
            <text class="agent-activity__kind-label">
              {{ item.kindLabel }}
            </text>
            <text v-if="item.duration" class="agent-activity__duration">
              {{ item.duration }}
            </text>
          </view>
          <text v-if="item.showDetail" class="agent-activity__detail">
            {{ item.detail }}
          </text>
        </view>
      </view>
    </view>
  </view>
</template>

<style>
.agent-activity__trigger {
  width: 100%;
  min-height: 40px;
  padding: 0;
  margin: 0;
  color: inherit;
  text-align: left;
  background: transparent;
  border: 0;
  border-radius: 4px;
}

.agent-activity__trigger::after {
  border: 0;
}

.agent-activity__trigger .agent-activity__name {
  flex: 1;
  overflow-wrap: anywhere;
  white-space: normal;
}

.agent-activity__chevron {
  flex: none;
  width: 16px;
  height: 16px;
}

.agent-activity__chevron.is-open {
  transform: rotate(180deg);
}

.agent-activity {
  min-width: 0;
  overflow: hidden;
  color: var(--varo-agent-foreground);
  overflow-wrap: anywhere;
  background: var(--varo-agent-surface);
  border: 1px solid var(--varo-agent-border);
  border-radius: var(--varo-agent-radius);
}

.agent-activity__header {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  justify-content: space-between;
  padding: 12px;
  border-bottom: 1px solid var(--varo-agent-border);
}

.agent-activity__heading,
.agent-activity__copy {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2px;
  min-width: 0;
}

.agent-activity__title,
.agent-activity__name {
  min-width: 0;
  font-size: 16px;
  font-weight: 600;
  line-height: 22px;
}

.agent-activity__hint,
.agent-activity__count,
.agent-activity__meta,
.agent-advanced__status {
  font-size: 12px;
  line-height: 18px;
  color: var(--varo-agent-text);
}

.agent-activity__count {
  flex: none;
  padding: 4px 10px;
  font-variant-numeric: tabular-nums;
  color: var(--varo-ui-primary-text);
  background: var(--varo-agent-primary-soft);
  border-radius: 999px;
}

.agent-activity__body {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  padding: 4px 12px 4px 23px;
}

.agent-activity__item {
  position: relative;
  min-width: 0;
  padding: 8px 0 8px 20px;
  border-left: 2px solid var(--varo-agent-border);
}

.agent-activity__kind {
  position: absolute;
  top: 8px;
  left: -12px;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  background: var(--varo-agent-primary-soft);
  border-radius: 50%;
}

.agent-activity__kind-icon {
  width: 14px;
  height: 14px;
}

.agent-activity__item.is-failed .agent-activity__kind {
  background: var(--varo-agent-danger-soft);
}

.agent-activity__item.is-cancelled .agent-activity__kind {
  background: var(--varo-agent-fill);
}

.agent-activity__row {
  display: flex;
  gap: 8px;
  align-items: baseline;
  justify-content: space-between;
  min-width: 0;
}

.agent-advanced__status {
  display: flex;
  flex: none;
  gap: 6px;
  align-items: center;
  font-weight: 500;
}

.agent-activity__status-dot {
  width: 7px;
  height: 7px;
  background: var(--varo-agent-border-strong, #cbd5e1);
  border-radius: 999px;
}

.agent-activity__status-dot.is-completed {
  background: var(--varo-agent-success, #16a34a);
}

.agent-activity__status-dot.is-running {
  background: var(--varo-agent-primary, #0f766e);
}

.agent-activity__status-dot.is-failed {
  background: var(--varo-agent-danger, #dc2626);
}

.agent-activity__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.agent-activity__detail {
  font-size: 14px;
  line-height: 22px;
  color: var(--varo-agent-text);
}

.agent-activity__running {
  animation: agent-activity-pulse 1s ease-in-out infinite;
}

@keyframes agent-activity-pulse {
  50% {
    opacity: 0.35;
    transform: scale(0.72);
  }
}

@media (prefers-reduced-motion: reduce) {
  .agent-activity__running {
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
