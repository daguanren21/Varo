<script setup lang="ts">
import type { AgentThreadVersion } from '@varo-ui/ai'
import { computed } from 'wevu'
import { agentBranchIcon } from './agent-icons'

const props = withDefaults(
  defineProps<{
    activeId?: string
    disabled?: boolean
    title?: string
    versions?: readonly AgentThreadVersion[]
  }>(),
  {
    activeId: '',
    disabled: false,
    title: '会话版本',
    versions: () => [],
  },
)

const emit = defineEmits<{
  branch: [version: AgentThreadVersion]
  pin: [version: AgentThreadVersion]
  select: [version: AgentThreadVersion]
}>()

const displayVersions = computed(() => {
  const labels = new Map<string, string>()
  props.versions.forEach((version, index) => {
    labels.set(version.id, version.label || `版本 ${index + 1}`)
  })
  return props.versions.map((version, index) => {
    const active = version.id === props.activeId
    const label = version.label || `版本 ${index + 1}`
    return {
      active,
      activeAttr: String(active),
      branchLabel: `从${label}创建分支`,
      cardStateClass: active ? 'agent-thread-versions__card--active' : '',
      label,
      parentLabel: version.parentId ? labels.get(version.parentId) || version.parentId : '起始版本',
      pinLabel: `固定${label}`,
      selectLabel: `选择${label}`,
      summary: version.summary || '暂无版本摘要',
      version,
    }
  })
})
const headingHint = computed(() => {
  const active = displayVersions.value.find(entry => entry.active)
  return active ? `当前 ${active.label}` : '选择一个会话版本'
})
const countLabel = computed(() => `${props.versions.length} 个版本`)

function requestVersion(action: 'branch' | 'pin' | 'select', id: string) {
  if (props.disabled) { return }
  const version = props.versions.find(item => item.id === id)
  if (!version || (action === 'select' && id === props.activeId) || (action === 'pin' && version.pinned)) { return }
  if (action === 'branch') { emit('branch', version) }
  else if (action === 'pin') { emit('pin', version) }
  else { emit('select', version) }
}
</script>

<template>
  <view class="agent-thread-versions" :class="disabled && 'is-disabled'" :aria-label="title">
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

    <view v-if="displayVersions.length" class="agent-thread-versions__list" role="list" aria-label="会话版本列表">
      <view
        v-for="entry in displayVersions"
        :key="entry.version.id"
        class="agent-thread-versions__card"
        :class="entry.cardStateClass"
        :data-active="entry.activeAttr"
        role="listitem"
      >
        <view class="agent-workspace-card__row-main">
          <view class="agent-workspace-card__mark" aria-hidden="true">
            <image class="agent-workspace-card__icon" :src="agentBranchIcon" mode="aspectFit" />
          </view>
          <text class="agent-workspace-card__name">
            {{ entry.label }}
          </text>
          <text v-if="entry.active" class="agent-workspace-card__chip">
            当前
          </text>
          <text v-else-if="entry.version.pinned" class="agent-workspace-card__chip">
            已固定
          </text>
        </view>
        <text class="agent-workspace-card__detail">
          {{ entry.summary }}
        </text>
        <view class="agent-thread-versions__meta">
          <text>来源：{{ entry.parentLabel }}</text>
          <text v-if="entry.version.createdAt">
            创建：{{ entry.version.createdAt }}
          </text>
        </view>
        <view class="agent-thread-versions__actions">
          <button
            v-if="!entry.active"
            class="agent-native-button agent-workspace-card__action agent-workspace-card__action--primary"
            type="button"
            :disabled="disabled"
            :aria-label="entry.selectLabel"
            hover-class="agent-workspace-card__action--pressed"
            :hover-start-time="20"
            :hover-stay-time="70"
            @click="requestVersion('select', entry.version.id)"
          >
            选择
          </button>
          <button
            class="agent-native-button agent-workspace-card__action"
            type="button"
            :disabled="disabled"
            :aria-label="entry.branchLabel"
            hover-class="agent-workspace-card__action--pressed"
            :hover-start-time="20"
            :hover-stay-time="70"
            @click="requestVersion('branch', entry.version.id)"
          >
            分支
          </button>
          <button
            v-if="!entry.version.pinned"
            class="agent-native-button agent-workspace-card__action"
            type="button"
            :disabled="disabled"
            :aria-label="entry.pinLabel"
            hover-class="agent-workspace-card__action--pressed"
            :hover-start-time="20"
            :hover-stay-time="70"
            @click="requestVersion('pin', entry.version.id)"
          >
            固定
          </button>
        </view>
      </view>
    </view>
    <view v-else class="agent-workspace-card__empty">
      <text>暂无会话版本</text>
    </view>
  </view>
</template>

<style>
.agent-thread-versions {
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
.agent-workspace-card__empty,
.agent-thread-versions__meta {
  font-size: 12px;
  line-height: 18px;
  color: var(--varo-agent-text);
}

.agent-workspace-card__count,
.agent-workspace-card__chip {
  flex: none;
  padding: 4px 8px;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  line-height: 18px;
  color: var(--varo-ui-primary-text);
  background: var(--varo-agent-primary-soft);
  border-radius: 999px;
}

.agent-thread-versions__list {
  display: grid;
  flex-basis: 100%;
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
  min-width: 0;
  padding: 4px;
  background: var(--varo-agent-surface-strong);
  border-radius: var(--varo-agent-radius);
}

.agent-thread-versions__card,
.agent-thread-versions__meta,
.agent-thread-versions__actions,
.agent-workspace-card__row-main {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 8px;
  align-items: center;
  min-width: 0;
}

.agent-thread-versions__card {
  padding: 8px;
}

.agent-thread-versions__card--active {
  background: var(--varo-agent-surface);
  border-radius: 10px;
  box-shadow: var(--varo-ui-shadow-sm);
}

.agent-thread-versions__card--active .agent-workspace-card__name {
  color: var(--varo-ui-primary-text);
}

.agent-workspace-card__mark {
  display: grid;
  flex: none;
  place-items: center;
  width: 16px;
  height: 16px;
}

.agent-workspace-card__icon {
  width: 14px;
  height: 14px;
}

.agent-workspace-card__name {
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
}

.agent-workspace-card__detail {
  flex-basis: 100%;
  font-size: 14px;
  line-height: 22px;
  color: var(--varo-agent-text);
}

.agent-thread-versions__actions {
  margin-left: auto;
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
  border-color: var(--varo-agent-border-strong);
}

.agent-workspace-card__action--pressed {
  background: var(--varo-agent-fill);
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
