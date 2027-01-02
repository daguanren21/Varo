<script setup lang="ts">
import type { FocusBuddy, FocusCheckinIntent } from './focus-checkin-actions'
import { computed } from 'wevu'
import VAvatar from '../ui/avatar.vue'
import VTag from '../ui/tag.vue'
import VButton from '../ui/v-button.vue'
import VCard from '../ui/v-card.vue'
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
const progressLabel = computed(() => `${progressPercent.value}% 已完成`)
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
  <view class="grid min-w-0 gap-3 text-sm text-[var(--varo-ui-text)]" :aria-label="title">
    <VCard>
      <view class="grid justify-items-center gap-4">
        <view class="flex w-full items-center justify-between gap-2">
          <text class="text-base font-semibold">
            {{ title }}
          </text>
          <VTag tone="primary" size="sm" round :label="taskLabel" />
        </view>

        <view class="relative grid h-[176px] w-[176px] place-items-center">
          <VProgress type="circle" :percentage="progressPercent" :size="176" :stroke-width="8" :status="progressStatus" :show-text="false" />
          <view class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1">
            <text class="font-mono text-4xl font-semibold tabular-nums tracking-tight">
              {{ countdownText }}
            </text>
            <text class="text-xs text-[var(--varo-ui-text-muted)]">
              {{ progressLabel }}
            </text>
          </view>
        </view>

        <view class="flex w-full gap-2">
          <view class="flex-1">
            <VButton variant="outline" block :disabled="resetDisabled" @click="trigger('reset')">
              重置
            </VButton>
          </view>
          <view class="flex-[1.5]">
            <VButton block :disabled="toggleDisabled" @click="trigger('toggle')">
              {{ toggleLabel }}
            </VButton>
          </view>
        </view>
      </view>
    </VCard>

    <view v-if="buddyRows.length" class="grid gap-2.5">
      <view class="flex items-center justify-between px-1 text-xs text-[var(--varo-ui-text-muted)]">
        <text>今日搭子组</text>
        <text class="font-mono tabular-nums">
          {{ checkedInSummary }}
        </text>
      </view>

      <view class="grid grid-cols-3 gap-2">
        <VCard v-for="buddy in buddyRows" :key="buddy.id">
          <view class="flex flex-col items-center gap-1.5 text-center">
            <VAvatar :fallback="buddy.initial" size="32" />
            <text class="w-full truncate text-xs font-medium">
              {{ buddy.name }}
            </text>
            <VTag :tone="buddy.tone" size="sm" :label="buddy.statusLabel" />
          </view>
        </VCard>
      </view>

      <VButton variant="outline" block :disabled="checkinDisabled" @click="trigger('checkin')">
        立即打卡
      </VButton>
    </view>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
