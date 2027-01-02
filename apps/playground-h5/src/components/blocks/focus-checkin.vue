<script setup lang="ts">
import type { FocusBuddy, FocusCheckinIntent } from './focus-checkin-actions'
import { computed } from 'vue'
import { VButton } from '../ui/button'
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
  <section class="grid min-w-0 gap-4 rounded-2xl border border-[var(--varo-ui-border)] bg-[var(--varo-ui-surface)] p-4 text-sm text-[var(--varo-ui-text)]" :aria-label="title">
    <div class="flex items-center justify-between gap-2">
      <h2 class="m-0 text-base font-semibold">
        {{ title }}
      </h2>
      <span class="text-xs text-[var(--varo-ui-text-muted)]">{{ taskLabel }}</span>
    </div>

    <div class="grid justify-items-center gap-2 rounded-xl bg-[var(--varo-ui-surface-muted)] px-4 py-5">
      <div class="font-mono text-4xl font-semibold tabular-nums tracking-tight">
        {{ countdownText }}
      </div>
      <div class="text-xs tabular-nums text-[var(--varo-ui-text-regular)]">
        已完成 {{ progressPercent }}%
      </div>
    </div>

    <div class="flex gap-2">
      <VButton variant="outline" :disabled="!canReset" @click="trigger('reset')">
        重置
      </VButton>
      <VButton class="flex-1" :disabled="!canToggle" @click="trigger('toggle')">
        {{ toggleLabel }}
      </VButton>
    </div>

    <div v-if="buddies.length" class="grid gap-2 border-t border-[var(--varo-ui-border-lighter)] pt-3">
      <div class="flex items-center justify-between text-xs text-[var(--varo-ui-text-muted)]">
        <span>今日搭子组</span>
        <span class="tabular-nums">{{ checkedInSummary }}</span>
      </div>
      <ul class="m-0 grid list-none grid-cols-3 gap-2 p-0">
        <li v-for="buddy in buddies" :key="buddy.id" class="grid gap-1 rounded-xl border border-[var(--varo-ui-border-lighter)] p-2 text-center">
          <span class="truncate text-xs font-medium">{{ buddy.name }}</span>
          <span class="truncate text-xs text-[var(--varo-ui-text-regular)]">{{ buddy.statusLabel }}</span>
        </li>
      </ul>
      <VButton variant="ghost" :disabled="!canCheckin" @click="trigger('checkin')">
        立即打卡
      </VButton>
    </div>
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
</style>
