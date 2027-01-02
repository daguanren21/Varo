<script setup lang="ts">
import type { FocusBuddy, FocusCheckinIntent } from './focus-checkin-actions'
import { computed } from 'wevu'
import VAvatar from '../ui/avatar.vue'
import VTag from '../ui/tag.vue'
import VButton from '../ui/v-button.vue'
import VCard from '../ui/v-card.vue'
import VDivider from '../ui/v-divider.vue'
import VProgress from '../ui/v-progress.vue'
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
const progressPercent = computed(() => calculateFocusProgress(props.remainingSeconds, props.totalSeconds))
const progressStatus = computed<'active' | 'default'>(() => (props.running ? 'active' : 'default'))
const checkedInSummary = computed(() => `${countCheckedInBuddies(props.buddies)} / ${props.buddies.length} 已打卡`)
const toggleLabel = computed(() => (props.running ? '暂停专注' : '开始专注'))
const resetDisabled = computed(() => !canTriggerFocusAction('reset', props.remainingSeconds, props.totalSeconds, props.disabled))
const toggleDisabled = computed(() => !canTriggerFocusAction('toggle', props.remainingSeconds, props.totalSeconds, props.disabled))
const checkinDisabled = computed(() => !canTriggerFocusAction('checkin', props.remainingSeconds, props.totalSeconds, props.disabled))
const buddyRows = computed(() => props.buddies.map(buddy => ({
  ...buddy,
  initial: buddy.name.slice(0, 1),
  tone: buddy.checkedIn ? 'success' as const : 'default' as const,
})))

function trigger(action: FocusCheckinIntent['action']) {
  if (canTriggerFocusAction(action, props.remainingSeconds, props.totalSeconds, props.disabled)) {
    emit('intent', { action })
  }
}
</script>

<template>
  <VCard class-name="grid min-w-0 gap-4 text-sm text-[var(--varo-ui-text)]" :aria-label="title">
    <view class="flex items-center justify-between gap-2">
      <text class="text-base font-semibold">
        {{ title }}
      </text>
      <VTag tone="primary" size="sm" round :label="taskLabel" />
    </view>

    <VCard variant="muted" class-name="grid gap-3">
      <text class="block text-center font-mono text-4xl font-semibold tabular-nums tracking-tight">
        {{ countdownText }}
      </text>
      <VProgress :percentage="progressPercent" :status="progressStatus" />
    </VCard>

    <view class="flex gap-2">
      <VButton variant="outline" :disabled="resetDisabled" @click="trigger('reset')">
        重置
      </VButton>
      <VButton class-name="flex-1" :disabled="toggleDisabled" @click="trigger('toggle')">
        {{ toggleLabel }}
      </VButton>
    </view>

    <view v-if="buddyRows.length" class="grid gap-3">
      <VDivider />
      <view class="flex items-center justify-between text-xs text-[var(--varo-ui-text-muted)]">
        <text>今日搭子组</text>
        <text class="font-mono tabular-nums">
          {{ checkedInSummary }}
        </text>
      </view>
      <view class="grid grid-cols-3 gap-2">
        <VCard v-for="buddy in buddyRows" :key="buddy.id" variant="outline" class-name="grid justify-items-center gap-1.5 text-center">
          <VAvatar :fallback="buddy.initial" size="32" />
          <text class="w-full truncate text-xs font-medium">
            {{ buddy.name }}
          </text>
          <VTag :tone="buddy.tone" size="sm" :label="buddy.statusLabel" />
        </VCard>
      </view>
      <VButton variant="ghost" :disabled="checkinDisabled" @click="trigger('checkin')">
        立即打卡
      </VButton>
    </view>
  </VCard>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
