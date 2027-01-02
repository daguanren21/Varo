<script setup lang="ts">
import type { FocusBuddy, FocusCheckinIntent } from './focus-checkin-actions'
import { computed } from 'vue'
import { VAvatar } from '../ui/avatar'
import { VButton } from '../ui/button'
import { VCard } from '../ui/card'
import { VDivider } from '../ui/divider'
import { VProgress } from '../ui/progress'
import { VTag } from '../ui/tag'
import { calculateFocusProgress, canTriggerFocusAction, countCheckedInBuddies, formatCountdown } from './focus-checkin-actions'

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
const checkedInSummary = computed(() => `${countCheckedInBuddies(props.buddies)} / ${props.buddies.length} 已打卡`)
const toggleLabel = computed(() => (props.running ? '暂停专注' : '开始专注'))
const canToggle = computed(() => canTriggerFocusAction('toggle', props.remainingSeconds, props.totalSeconds, props.disabled))
const canReset = computed(() => canTriggerFocusAction('reset', props.remainingSeconds, props.totalSeconds, props.disabled))
const canCheckin = computed(() => canTriggerFocusAction('checkin', props.remainingSeconds, props.totalSeconds, props.disabled))

function trigger(action: FocusCheckinIntent['action']) {
  if (canTriggerFocusAction(action, props.remainingSeconds, props.totalSeconds, props.disabled)) {
    emit('intent', { action })
  }
}
</script>

<template>
  <VCard class="grid min-w-0 gap-4 text-sm text-[var(--varo-ui-text)]" :aria-label="title">
    <div class="flex items-center justify-between gap-2">
      <h2 class="m-0 text-base font-semibold">
        {{ title }}
      </h2>
      <VTag tone="primary" size="sm" round>
        {{ taskLabel }}
      </VTag>
    </div>

    <VCard variant="muted" class="grid gap-3">
      <div class="text-center font-mono text-4xl font-semibold tabular-nums tracking-tight">
        {{ countdownText }}
      </div>
      <VProgress :percentage="progressPercent" :status="running ? 'active' : 'default'" />
    </VCard>

    <div class="flex gap-2">
      <VButton variant="outline" :disabled="!canReset" @click="trigger('reset')">
        重置
      </VButton>
      <VButton class="flex-1" :disabled="!canToggle" @click="trigger('toggle')">
        {{ toggleLabel }}
      </VButton>
    </div>

    <template v-if="buddies.length">
      <VDivider />
      <div class="grid gap-3">
        <div class="flex items-center justify-between text-xs text-[var(--varo-ui-text-muted)]">
          <span>今日搭子组</span>
          <span class="font-mono tabular-nums">{{ checkedInSummary }}</span>
        </div>
        <div class="grid grid-cols-3 gap-2">
          <VCard v-for="buddy in buddies" :key="buddy.id" variant="outline" class="grid justify-items-center gap-1.5 text-center">
            <VAvatar :fallback="buddy.name.slice(0, 1)" size="32" />
            <span class="w-full truncate text-xs font-medium">{{ buddy.name }}</span>
            <VTag :tone="buddy.checkedIn ? 'success' : 'default'" size="sm">
              {{ buddy.statusLabel }}
            </VTag>
          </VCard>
        </div>
        <VButton variant="ghost" :disabled="!canCheckin" @click="trigger('checkin')">
          立即打卡
        </VButton>
      </div>
    </template>
  </VCard>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-image.css';
@import '../../styles/varo-avatar.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-card.css';
@import '../../styles/varo-divider.css';
@import '../../styles/varo-progress.css';
@import '../../styles/varo-icon.css';
@import '../../styles/varo-tag.css';
</style>
