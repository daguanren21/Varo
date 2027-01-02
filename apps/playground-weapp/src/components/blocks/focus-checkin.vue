<script setup lang="ts">
import type { FocusBuddy, FocusCheckinIntent } from './focus-checkin-actions'
import { computed, ref } from 'wevu'
import VAvatar from '../ui/avatar.vue'
import VTag from '../ui/tag.vue'
import VButton from '../ui/v-button.vue'
import VCard from '../ui/v-card.vue'
import VProgress from '../ui/v-progress.vue'
import VSwitch from '../ui/v-switch.vue'
import { calculateFocusProgress, canTriggerFocusAction, countCheckedInBuddies, formatCountdown } from './focus-checkin-actions'

defineOptions({ properties: { buddies: { type: Array, value: [] } } })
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

const rootStyle = computed(() => props.scheme === 'dark'
  ? '--varo-ui-bg:#0b0c10;--varo-ui-surface:#14151b;--varo-ui-surface-muted:#1d1f29;--varo-ui-seg-track:#14151b;--varo-ui-seg-thumb:#2c2f3e;--varo-ui-fill:rgba(255,255,255,0.08);--varo-ui-border:rgba(255,255,255,0.1);--varo-ui-border-lighter:rgba(255,255,255,0.08);--varo-ui-text:#eef0f7;--varo-ui-text-regular:#9fa5ba;--varo-ui-text-muted:#7c8299;--varo-ui-primary:#818cf8;--varo-ui-primary-foreground:#0f0e24;--varo-ui-primary-soft:#1e1b4b;--varo-ui-primary-text:#e0e7ff;--varo-ui-success-soft:rgba(74,222,128,0.14);--varo-ui-success-text:#4ade80;'
  : '')

const tabFocusClass = computed(() => activeTab.value === 'focus' ? 'rounded-[7px] bg-[var(--varo-ui-seg-thumb,var(--varo-ui-surface))] py-1.5 text-[var(--varo-ui-text)] shadow-sm' : 'rounded-[7px] py-1.5 text-[var(--varo-ui-text-muted)]')
const tabSleepClass = computed(() => activeTab.value === 'sleep' ? 'rounded-[7px] bg-[var(--varo-ui-seg-thumb,var(--varo-ui-surface))] py-1.5 text-[var(--varo-ui-text)] shadow-sm' : 'rounded-[7px] py-1.5 text-[var(--varo-ui-text-muted)]')
const tabStatsClass = computed(() => activeTab.value === 'stats' ? 'rounded-[7px] bg-[var(--varo-ui-seg-thumb,var(--varo-ui-surface))] py-1.5 text-[var(--varo-ui-text)] shadow-sm' : 'rounded-[7px] py-1.5 text-[var(--varo-ui-text-muted)]')

const countdownText = computed(() => formatCountdown(props.remainingSeconds))
const progressPercent = computed(() => calculateFocusProgress(props.remainingSeconds, props.totalSeconds))
const progressStatus = computed<'active' | 'default'>(() => (props.running ? 'active' : 'default'))
const checkedInSummary = computed(() => `${countCheckedInBuddies(props.buddies)} / ${props.buddies.length} 已打卡`)
const toggleLabel = computed(() => (props.running ? '暂停专注' : '开始专注'))
const resetDisabled = computed(() => !canTriggerFocusAction('reset', props.remainingSeconds, props.totalSeconds, props.disabled))
const toggleDisabled = computed(() => !canTriggerFocusAction('toggle', props.remainingSeconds, props.totalSeconds, props.disabled))
const buddyRows = computed(() => props.buddies.map(buddy => ({
  ...buddy,
  initial: buddy.name.slice(0, 1),
  tone: buddy.checkedIn ? 'success' as const : 'primary' as const,
})))

function trigger(action: FocusCheckinIntent['action']) {
  if (canTriggerFocusAction(action, props.remainingSeconds, props.totalSeconds, props.disabled)) {
    emit('intent', { action })
  }
}
</script>

<template>
  <view class="grid min-w-0 gap-3 rounded-2xl bg-[var(--varo-ui-bg)] p-3 text-sm text-[var(--varo-ui-text)] antialiased" :style="rootStyle" :aria-label="title">
    <view class="grid grid-cols-3 gap-1 rounded-[10px] border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-seg-track,var(--varo-ui-surface-muted))] p-[3px] text-center text-xs font-medium">
      <view :class="tabFocusClass" @tap="activeTab = 'focus'">
        <text>番茄专注</text>
      </view>
      <view :class="tabSleepClass" @tap="activeTab = 'sleep'">
        <text>早睡搭子</text>
      </view>
      <view :class="tabStatsClass" @tap="activeTab = 'stats'">
        <text>统计</text>
      </view>
    </view>

    <VCard variant="outline">
      <view class="grid justify-items-center gap-3">
        <VTag tone="primary" size="sm" round :label="taskLabel" />

        <view class="relative grid h-[184px] w-[184px] place-items-center">
          <VProgress type="circle" :percentage="progressPercent" :size="184" :stroke-width="8" :status="progressStatus" :show-text="false" />
          <view class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1">
            <text class="text-4xl font-semibold tabular-nums tracking-tight">
              {{ countdownText }}
            </text>
            <text class="text-xs text-[var(--varo-ui-text-muted)]">
              {{ subtitle }}
            </text>
          </view>
        </view>

        <view class="flex w-full gap-2">
          <view class="flex-1">
            <VButton color="var(--varo-ui-primary-soft)" foreground-color="var(--varo-ui-primary-text)" block :disabled="resetDisabled" @click="trigger('reset')">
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

    <view v-if="buddyRows.length" class="grid gap-2">
      <view class="flex items-center justify-between px-1 text-xs text-[var(--varo-ui-text-muted)]">
        <text>今日搭子班 · 23:00 早睡组</text>
        <text class="tabular-nums">
          {{ checkedInSummary }}
        </text>
      </view>

      <view class="grid grid-cols-3 gap-2">
        <VCard v-for="buddy in buddyRows" :key="buddy.id" variant="outline">
          <view class="flex flex-col items-center gap-1.5 text-center">
            <view
              style="

--varo-ui-surface-muted:var(--varo-ui-primary-soft);--varo-ui-text-muted:var(--varo-ui-primary-text);"
            >
              <VAvatar :fallback="buddy.initial" :size="32" />
            </view>
            <text class="w-full truncate text-xs font-medium">
              {{ buddy.name }}
            </text>
            <VTag :tone="buddy.tone" size="sm" :label="buddy.statusLabel" />
          </view>
        </VCard>
      </view>
    </view>

    <VCard variant="outline">
      <view class="flex items-center justify-between gap-3">
        <view>
          <text class="block font-medium">
            专注结束自动静默提醒
          </text>
          <text class="mt-0.5 block text-xs text-[var(--varo-ui-text-muted)]">
            轻震动提示，不打断同组搭子
          </text>
        </view>
        <VSwitch :model-value="reminderOn" size="sm" :disabled="disabled" @change="reminderOn = $event" />
      </view>
    </VCard>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
