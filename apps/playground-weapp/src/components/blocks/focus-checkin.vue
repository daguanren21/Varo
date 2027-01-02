<script setup lang="ts">
import type { FocusBuddy, FocusCheckinIntent } from './focus-checkin-actions'
import { computed } from 'wevu'
import VButton from '../ui/v-button.vue'
import { calculateFocusProgress, canTriggerFocusAction, countCheckedInBuddies, formatCountdown } from './focus-checkin-actions'

defineOptions({ properties: { buddies: { type: Array, value: [] } } })
const props = withDefaults(defineProps<{
  title?: string
  taskLabel?: string
  remainingSeconds?: number
  totalSeconds?: number
  running?: boolean
  buddies?: FocusBuddy[]
  disabled?: boolean
}>(), {
  title: '专注与打卡',
  taskLabel: '番茄专注',
  remainingSeconds: 1500,
  totalSeconds: 1500,
  running: false,
  buddies: () => [],
  disabled: false,
})

const emit = defineEmits<{ intent: [intent: FocusCheckinIntent] }>()

const countdownText = computed(() => formatCountdown(props.remainingSeconds))
const progressText = computed(() => `已完成 ${calculateFocusProgress(props.remainingSeconds, props.totalSeconds)}%`)
const checkedInSummary = computed(() => `${countCheckedInBuddies(props.buddies)} / ${props.buddies.length} 已打卡`)
const toggleLabel = computed(() => (props.running ? '暂停专注' : '开始专注'))
const resetDisabled = computed(() => !canTriggerFocusAction('reset', props.remainingSeconds, props.totalSeconds, props.disabled))
const toggleDisabled = computed(() => !canTriggerFocusAction('toggle', props.remainingSeconds, props.totalSeconds, props.disabled))
const checkinDisabled = computed(() => !canTriggerFocusAction('checkin', props.remainingSeconds, props.totalSeconds, props.disabled))

function trigger(action: FocusCheckinIntent['action']) {
  if (canTriggerFocusAction(action, props.remainingSeconds, props.totalSeconds, props.disabled)) {
    emit('intent', { action })
  }
}
</script>

<template>
  <view class="grid min-w-0 gap-4 rounded-2xl border border-[var(--varo-ui-border)] bg-[var(--varo-ui-surface)] p-4 text-sm text-[var(--varo-ui-text)]" :aria-label="title">
    <view class="flex items-center justify-between gap-2">
      <text class="text-base font-semibold">
        {{ title }}
      </text>
      <text class="text-xs text-[var(--varo-ui-text-muted)]">
        {{ taskLabel }}
      </text>
    </view>

    <view class="grid justify-items-center gap-2 rounded-xl bg-[var(--varo-ui-surface-muted)] px-4 py-5">
      <text class="font-mono text-4xl font-semibold tabular-nums tracking-tight">
        {{ countdownText }}
      </text>
      <text class="text-xs tabular-nums text-[var(--varo-ui-text-regular)]">
        {{ progressText }}
      </text>
    </view>

    <view class="flex gap-2">
      <VButton variant="outline" :disabled="resetDisabled" @click="trigger('reset')">
        重置
      </VButton>
      <VButton class-name="flex-1" :disabled="toggleDisabled" @click="trigger('toggle')">
        {{ toggleLabel }}
      </VButton>
    </view>

    <view v-if="buddies.length" class="grid gap-2 border-t border-[var(--varo-ui-border-lighter)] pt-3">
      <view class="flex items-center justify-between text-xs text-[var(--varo-ui-text-muted)]">
        <text>今日搭子组</text>
        <text class="tabular-nums">
          {{ checkedInSummary }}
        </text>
      </view>
      <view class="grid grid-cols-3 gap-2">
        <view v-for="buddy in buddies" :key="buddy.id" class="grid gap-1 rounded-xl border border-[var(--varo-ui-border-lighter)] p-2 text-center">
          <text class="truncate text-xs font-medium">
            {{ buddy.name }}
          </text>
          <text class="truncate text-xs text-[var(--varo-ui-text-regular)]">
            {{ buddy.statusLabel }}
          </text>
        </view>
      </view>
      <VButton variant="ghost" :disabled="checkinDisabled" @click="trigger('checkin')">
        立即打卡
      </VButton>
    </view>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
