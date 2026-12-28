<script setup lang="ts">
import type { AgentSourceReceiptItem } from './workspace-types'
import { computed } from 'wevu'
import { agentReceiptIcon } from './agent-icons'

const props = withDefaults(
  defineProps<{
    disabled?: boolean
    items?: AgentSourceReceiptItem[]
    summary?: string
    title?: string
  }>(),
  {
    disabled: false,
    items: () => [],
    summary: '',
    title: '来源回执',
  },
)

const emit = defineEmits<{
  connect: [item: AgentSourceReceiptItem]
  open: [item: AgentSourceReceiptItem]
}>()

const readCount = computed(() => props.items.filter(item => item.status === 'read').length)
const failedCount = computed(() => props.items.filter(item => item.status === 'failed').length)
const headingHint = computed(() => {
  if (failedCount.value) { return `${failedCount.value} 个来源读取失败` }
  if (props.summary) { return props.summary }
  if (props.items.length && readCount.value === props.items.length) { return '全部来源已核对' }
  return '回答完成后核对来源'
})
const countLabel = computed(() => `${readCount.value}/${props.items.length}`)
const displayItems = computed(() => props.items.map((item) => {
  const statusLabel = item.status === 'read' ? '已读取' : item.status === 'skipped' ? '已跳过' : '读取失败'
  return {
    canConnect: item.status === 'failed',
    canOpen: item.status === 'read',
    connectLabel: `连接${item.label}`,
    countLabel: item.itemCount === undefined ? '' : `${item.itemCount} 项`,
    item,
    openLabel: `查看${item.label}`,
    rowClass: `agent-workspace-card__row is-${item.status}`,
    statusLabel,
  }
}))

function openReceipt(id: string) {
  if (props.disabled) { return }
  const item = props.items.find(entry => entry.id === id)
  if (item?.status === 'read') { emit('open', item) }
}

function connectReceipt(id: string) {
  if (props.disabled) { return }
  const item = props.items.find(entry => entry.id === id)
  if (item?.status === 'failed') { emit('connect', item) }
}
</script>

<template>
  <view class="agent-source-receipt" :class="disabled && 'is-disabled'" :aria-label="title">
    <view class="agent-workspace-card__header">
      <view class="agent-workspace-card__heading">
        <text class="agent-workspace-card__title">
          {{ title }}
        </text>
        <text class="agent-workspace-card__hint">
          {{ headingHint }}
        </text>
      </view>
      <text class="agent-workspace-card__count">
        {{ countLabel }}
      </text>
    </view>

    <view v-if="displayItems.length" class="agent-workspace-card__body">
      <view
        v-for="entry in displayItems"
        :key="entry.item.id"
        :class="entry.rowClass"
        :data-status="entry.item.status"
      >
        <view class="agent-workspace-card__mark" aria-hidden="true">
          <image class="agent-workspace-card__icon" :src="agentReceiptIcon" mode="aspectFit" />
        </view>
        <view class="agent-workspace-card__copy">
          <view class="agent-workspace-card__row-main">
            <text class="agent-workspace-card__name">
              {{ entry.item.label }}
            </text>
            <text v-if="entry.countLabel" class="agent-workspace-card__meta">
              {{ entry.countLabel }}
            </text>
          </view>
          <text v-if="entry.item.detail" class="agent-workspace-card__detail">
            {{ entry.item.detail }}
          </text>
          <text class="agent-workspace-card__chip">
            {{ entry.statusLabel }}
          </text>
        </view>
        <button
          v-if="entry.canOpen"
          class="agent-native-button agent-workspace-card__action"
          type="button"
          :disabled="disabled"
          :aria-label="entry.openLabel"
          hover-class="agent-workspace-card__action--pressed"
          :hover-start-time="20"
          :hover-stay-time="70"
          @click="openReceipt(entry.item.id)"
        >
          查看
        </button>
        <button
          v-else-if="entry.canConnect"
          class="agent-native-button agent-workspace-card__action agent-workspace-card__action--primary"
          type="button"
          :aria-label="entry.connectLabel"
          :disabled="disabled"
          hover-class="agent-workspace-card__action--pressed"
          :hover-start-time="20"
          :hover-stay-time="70"
          @click="connectReceipt(entry.item.id)"
        >
          连接
        </button>
      </view>
    </view>
    <view v-else class="agent-workspace-card__empty">
      <text>暂无来源回执</text>
    </view>
  </view>
</template>

<style>
.agent-source-receipt {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  min-width: 0;
  color: var(--varo-agent-foreground);
  overflow-wrap: anywhere;
}

.agent-workspace-card__header {
  display: flex;
  flex: 1;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
}

.agent-workspace-card__heading {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 8px;
  align-items: baseline;
  min-width: 0;
}

.agent-workspace-card__title {
  font-size: 16px;
  font-weight: 600;
  line-height: 22px;
}

.agent-workspace-card__hint,
.agent-workspace-card__count,
.agent-workspace-card__meta,
.agent-workspace-card__empty {
  font-size: 12px;
  line-height: 18px;
  color: var(--varo-agent-text);
}

.agent-workspace-card__count,
.agent-workspace-card__meta {
  flex: none;
  font-variant-numeric: tabular-nums;
}

.agent-workspace-card__body {
  display: grid;
  flex-basis: 100%;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
  min-width: 0;
}

.agent-workspace-card__row {
  display: flex;
  gap: 8px;
  align-items: center;
  min-width: 0;
  padding: 8px;
  border-radius: 10px;
}

.agent-workspace-card__row.is-failed {
  background: var(--varo-agent-danger-soft, #fee2e2);
}

.agent-workspace-card__mark {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  background: var(--varo-agent-fill, #f1f5f9);
  border: 1px solid var(--varo-agent-border, #dbe3ea);
  border-radius: 9px;
}

.agent-workspace-card__icon {
  width: 14px;
  height: 14px;
}

.agent-workspace-card__row.is-read .agent-workspace-card__mark {
  background: var(--varo-agent-success-soft, #dcfce7);
  border-color: var(--varo-agent-success, #16a34a);
}

.agent-workspace-card__row.is-failed .agent-workspace-card__mark {
  background: var(--varo-agent-danger-soft, #fee2e2);
  border-color: var(--varo-agent-danger, #dc2626);
}

.agent-workspace-card__copy {
  display: grid;
  flex: 1;
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
  min-width: 0;
}

.agent-workspace-card__row-main {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 8px;
  align-items: center;
  min-width: 0;
}

.agent-workspace-card__name {
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
}

.agent-workspace-card__detail {
  font-size: 14px;
  line-height: 22px;
  color: var(--varo-agent-text);
}

.agent-workspace-card__chip {
  justify-self: start;
  padding: 2px 7px;
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  color: var(--varo-agent-text);
  background: var(--varo-agent-fill);
  border-radius: 999px;
}

.agent-workspace-card__row.is-read .agent-workspace-card__chip {
  color: var(--varo-ui-success-text);
  background: var(--varo-agent-success-soft, #dcfce7);
}

.agent-workspace-card__row.is-failed .agent-workspace-card__chip {
  color: var(--varo-ui-danger-text);
  background: var(--varo-agent-danger-soft, #fee2e2);
}

.agent-workspace-card__row.is-skipped .agent-workspace-card__chip {
  color: var(--varo-ui-warning-text);
  background: var(--varo-agent-warning-soft, #fef3c7);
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
  color: var(--varo-agent-text);
  background: transparent;
  border: 1px solid transparent;
  border-radius: 10px;
}

.agent-workspace-card__action--primary {
  color: var(--varo-ui-primary-text);
}

.is-disabled .agent-workspace-card__action {
  opacity: 0.55;
}

.agent-workspace-card__action--pressed {
  background: var(--varo-agent-fill, #f1f5f9);
}
</style>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>
