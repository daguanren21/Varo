<script setup lang="ts">
import type { FocusBuddy, FocusCheckinIntent } from './focus-checkin-actions'
import { computed, ref } from 'vue'
import { VAvatar } from '../ui/avatar'
import { VButton } from '../ui/button'
import { VCard } from '../ui/card'
import { VProgress } from '../ui/progress'
import { VSwitch } from '../ui/switch'
import { VTag } from '../ui/tag'
import { calculateFocusProgress, canTriggerFocusAction, countCheckedInBuddies, formatCountdown } from './focus-checkin-actions'

const props = withDefaults(defineProps<{
  title?: string
  taskLabel?: string
  subtitle?: string
  remainingSeconds?: number
  totalSeconds?: number
  running?: boolean
  buddies?: FocusBuddy[]
  silentReminder?: boolean
  scheme?: 'light' | 'dark'
  disabled?: boolean
}>(), {
  title: '专注与打卡',
  taskLabel: '第 3 轮专注 · 25 分钟',
  subtitle: 'Varo Blocks 适配',
  remainingSeconds: 1500,
  totalSeconds: 1500,
  running: false,
  buddies: () => [],
  silentReminder: true,
  scheme: 'dark',
  disabled: false,
})

const emit = defineEmits<{ intent: [intent: FocusCheckinIntent] }>()

const activeTab = ref<'focus' | 'sleep' | 'stats'>('focus')
const reminderOn = ref(props.silentReminder)

const darkVars = computed(() => props.scheme === 'dark'
  ? {
      '--varo-ui-bg': '#0b0c10',
      '--varo-ui-surface': '#14151b',
      '--varo-ui-surface-muted': '#1d1f29',
      '--varo-ui-seg-track': '#14151b',
      '--varo-ui-seg-thumb': '#2c2f3e',
      '--varo-ui-fill': 'rgba(255, 255, 255, 0.08)',
      '--varo-ui-border': 'rgba(255, 255, 255, 0.1)',
      '--varo-ui-border-lighter': 'rgba(255, 255, 255, 0.08)',
      '--varo-ui-text': '#eef0f7',
      '--varo-ui-text-regular': '#9fa5ba',
      '--varo-ui-text-muted': '#7c8299',
      '--varo-ui-primary': '#818cf8',
      '--varo-ui-primary-foreground': '#0f0e24',
      '--varo-ui-primary-soft': '#1e1b4b',
      '--varo-ui-primary-text': '#e0e7ff',
      '--varo-ui-success-soft': 'rgba(74, 222, 128, 0.14)',
      '--varo-ui-success-text': '#4ade80',
    }
  : undefined)

const countdownText = computed(() => formatCountdown(props.remainingSeconds))
const progressPercent = computed(() => calculateFocusProgress(props.remainingSeconds, props.totalSeconds))
const checkedInSummary = computed(() => `${countCheckedInBuddies(props.buddies)} / ${props.buddies.length} 已打卡`)
const toggleLabel = computed(() => (props.running ? '暂停专注' : '开始专注'))
const canToggle = computed(() => canTriggerFocusAction('toggle', props.remainingSeconds, props.totalSeconds, props.disabled))
const canReset = computed(() => canTriggerFocusAction('reset', props.remainingSeconds, props.totalSeconds, props.disabled))

function trigger(action: FocusCheckinIntent['action']) {
  if (canTriggerFocusAction(action, props.remainingSeconds, props.totalSeconds, props.disabled)) {
    emit('intent', { action })
  }
}
</script>

<template>
  <section class="grid min-w-0 gap-3 rounded-2xl bg-[var(--varo-ui-bg)] p-3 text-sm text-[var(--varo-ui-text)] antialiased" :style="darkVars" :aria-label="title">
    <div class="grid grid-cols-3 gap-1 rounded-[10px] border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-seg-track,var(--varo-ui-surface-muted))] p-[3px] text-center text-xs font-medium">
      <button type="button" class="rounded-[7px] py-1.5 transition-colors" :class="activeTab === 'focus' ? 'bg-[var(--varo-ui-seg-thumb,var(--varo-ui-surface))] text-[var(--varo-ui-text)] shadow-sm' : 'text-[var(--varo-ui-text-secondary,var(--varo-ui-text-muted))]'" @click="activeTab = 'focus'">
        番茄专注
      </button>
      <button type="button" class="rounded-[7px] py-1.5 transition-colors" :class="activeTab === 'sleep' ? 'bg-[var(--varo-ui-seg-thumb,var(--varo-ui-surface))] text-[var(--varo-ui-text)] shadow-sm' : 'text-[var(--varo-ui-text-secondary,var(--varo-ui-text-muted))]'" @click="activeTab = 'sleep'">
        早睡搭子
      </button>
      <button type="button" class="rounded-[7px] py-1.5 transition-colors" :class="activeTab === 'stats' ? 'bg-[var(--varo-ui-seg-thumb,var(--varo-ui-surface))] text-[var(--varo-ui-text)] shadow-sm' : 'text-[var(--varo-ui-text-secondary,var(--varo-ui-text-muted))]'" @click="activeTab = 'stats'">
        统计
      </button>
    </div>

    <VCard variant="outline" class="grid justify-items-center gap-3">
      <VTag tone="primary" size="sm" round>
        {{ taskLabel }}
      </VTag>

      <div class="relative grid h-[184px] w-[184px] place-items-center">
        <VProgress type="circle" :percentage="progressPercent" :size="184" :stroke-width="8" :status="running ? 'active' : 'default'" :show-text="false" />
        <div class="pointer-events-none absolute inset-0 grid content-center justify-items-center gap-1">
          <div class="text-4xl font-semibold tabular-nums tracking-tight">
            {{ countdownText }}
          </div>
          <div class="text-xs text-[var(--varo-ui-text-muted)]">
            {{ subtitle }}
          </div>
        </div>
      </div>

      <div class="flex w-full gap-2">
        <VButton color="var(--varo-ui-primary-soft)" foreground-color="var(--varo-ui-primary-text)" class="flex-1" :disabled="!canReset" @click="trigger('reset')">
          重置
        </VButton>
        <VButton class="flex-[1.5]" :disabled="!canToggle" @click="trigger('toggle')">
          {{ toggleLabel }}
        </VButton>
      </div>
    </VCard>

    <template v-if="buddies.length">
      <div class="flex items-center justify-between px-1 text-xs text-[var(--varo-ui-text-muted)]">
        <span>今日搭子班 · 23:00 早睡组</span>
        <span class="tabular-nums">{{ checkedInSummary }}</span>
      </div>

      <div class="grid grid-cols-3 gap-2">
        <VCard v-for="buddy in buddies" :key="buddy.id" variant="outline" class="grid justify-items-center gap-1.5 text-center">
          <div
            style="

--varo-ui-surface-muted: var(--varo-ui-primary-soft); --varo-ui-text-muted: var(--varo-ui-primary-text);"
          >
            <VAvatar :fallback="buddy.name.slice(0, 1)" :size="32" />
          </div>
          <span class="w-full truncate text-xs font-medium">{{ buddy.name }}</span>
          <VTag :tone="buddy.checkedIn ? 'success' : 'primary'" size="sm">
            {{ buddy.statusLabel }}
          </VTag>
        </VCard>
      </div>
    </template>

    <VCard variant="outline">
      <div class="flex items-center justify-between gap-3">
        <div>
          <div class="font-medium">
            专注结束自动静默提醒
          </div>
          <div class="mt-0.5 text-xs text-[var(--varo-ui-text-muted)]">
            轻震动提示，不打断同组搭子
          </div>
        </div>
        <VSwitch v-model="reminderOn" size="sm" :disabled="disabled" />
      </div>
    </VCard>
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-image.css';
@import '../../styles/varo-avatar.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-card.css';
@import '../../styles/varo-progress.css';
@import '../../styles/varo-switch.css';
@import '../../styles/varo-icon.css';
@import '../../styles/varo-tag.css';
</style>
