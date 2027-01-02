import type { FocusBuddy, FocusCheckinIntent } from './focus-checkin-actions'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { VAvatar } from '../ui/avatar'
import { VButton } from '../ui/button'
import { VCard } from '../ui/card'
import { VProgress } from '../ui/progress'
import { VSwitch } from '../ui/switch'
import { VTag } from '../ui/tag'
import { calculateFocusProgress, canTriggerFocusAction, countCheckedInBuddies, formatCountdown } from './focus-checkin-actions'

export interface FocusCheckinProps {
  title?: string
  taskLabel?: string
  subtitle?: string
  remainingSeconds?: number
  totalSeconds?: number
  running?: boolean
  buddies?: readonly FocusBuddy[]
  silentReminder?: boolean
  scheme?: 'light' | 'dark'
  disabled?: boolean
  onIntent?: (intent: FocusCheckinIntent) => void
}

export function FocusCheckin({
  taskLabel = '第 3 轮专注 · 25 分钟',
  subtitle = 'Varo Blocks 适配',
  remainingSeconds = 1500,
  totalSeconds = 1500,
  running = false,
  buddies = [],
  silentReminder = true,
  disabled = false,
  onIntent,
}: FocusCheckinProps) {
  const [activeTab, setActiveTab] = useState<'focus' | 'sleep' | 'stats'>('focus')
  const [reminderOn, setReminderOn] = useState(silentReminder)
  const countdown = formatCountdown(remainingSeconds)
  const progress = calculateFocusProgress(remainingSeconds, totalSeconds)
  const checkedIn = countCheckedInBuddies(buddies)

  function trigger(action: FocusCheckinIntent['action']) {
    if (canTriggerFocusAction(action, remainingSeconds, totalSeconds, disabled)) {
      onIntent?.({ action })
    }
  }

  return (
    <View className="varo-focus-checkin grid gap-3 rounded-2xl bg-[var(--varo-ui-bg)] p-3 text-sm text-[var(--varo-ui-text)] antialiased">
      <View className="grid grid-cols-3 gap-1 rounded-[10px] border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-seg-track,var(--varo-ui-surface-muted))] p-[3px] text-center text-xs font-medium">
        <View className={activeTab === 'focus' ? 'rounded-[7px] bg-[var(--varo-ui-seg-thumb,var(--varo-ui-surface))] py-1.5 text-[var(--varo-ui-text)] shadow-sm' : 'rounded-[7px] py-1.5 text-[var(--varo-ui-text-muted)]'} onTap={() => setActiveTab('focus')}>
          <Text>番茄专注</Text>
        </View>
        <View className={activeTab === 'sleep' ? 'rounded-[7px] bg-[var(--varo-ui-seg-thumb,var(--varo-ui-surface))] py-1.5 text-[var(--varo-ui-text)] shadow-sm' : 'rounded-[7px] py-1.5 text-[var(--varo-ui-text-muted)]'} onTap={() => setActiveTab('sleep')}>
          <Text>早睡搭子</Text>
        </View>
        <View className={activeTab === 'stats' ? 'rounded-[7px] bg-[var(--varo-ui-seg-thumb,var(--varo-ui-surface))] py-1.5 text-[var(--varo-ui-text)] shadow-sm' : 'rounded-[7px] py-1.5 text-[var(--varo-ui-text-muted)]'} onTap={() => setActiveTab('stats')}>
          <Text>统计</Text>
        </View>
      </View>

      <VCard variant="outline">
        <View className="grid justify-items-center gap-3">
          <VTag tone="primary" size="sm" round>{taskLabel}</VTag>

          <View className="relative grid h-[184px] w-[184px] place-items-center">
            <VProgress type="circle" percentage={progress} size={184} strokeWidth={8} status={running ? 'active' : 'default'} showText={false} />
            <View className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1">
              <Text className="text-4xl font-semibold tabular-nums tracking-tight">{countdown}</Text>
              <Text className="text-xs text-[var(--varo-ui-text-muted)]">{subtitle}</Text>
            </View>
          </View>

          <View className="flex w-full gap-2">
            <View className="flex-1">
              <VButton
                color="var(--varo-ui-primary-soft)"
                foregroundColor="var(--varo-ui-primary-text)"
                block
                disabled={!canTriggerFocusAction('reset', remainingSeconds, totalSeconds, disabled)}
                onClick={() => trigger('reset')}
              >
                重置
              </VButton>
            </View>
            <View className="flex-[1.5]">
              <VButton
                block
                disabled={!canTriggerFocusAction('toggle', remainingSeconds, totalSeconds, disabled)}
                onClick={() => trigger('toggle')}
              >
                {running ? '暂停专注' : '开始专注'}
              </VButton>
            </View>
          </View>
        </View>
      </VCard>

      {buddies.length > 0 && (
        <View className="grid gap-2">
          <View className="flex items-center justify-between px-1 text-xs text-[var(--varo-ui-text-muted)]">
            <Text>今日搭子班 · 23:00 早睡组</Text>
            <Text className="tabular-nums">{`${checkedIn} / ${buddies.length} 已打卡`}</Text>
          </View>
          <View className="grid grid-cols-3 gap-2">
            {buddies.map(buddy => (
              <VCard key={buddy.id} variant="outline">
                <View className="flex flex-col items-center gap-1.5 text-center">
                  <VAvatar fallback={buddy.name.slice(0, 1)} size={32} style={{ backgroundColor: 'var(--varo-ui-primary-soft)', color: 'var(--varo-ui-primary-text)' }} />
                  <Text className="w-full truncate text-xs font-medium">{buddy.name}</Text>
                  <VTag tone={buddy.checkedIn ? 'success' : 'primary'} size="sm">{buddy.statusLabel}</VTag>
                </View>
              </VCard>
            ))}
          </View>
        </View>
      )}

      <VCard variant="outline">
        <View className="flex items-center justify-between gap-3">
          <View>
            <Text className="block font-medium">专注结束自动静默提醒</Text>
            <Text className="mt-0.5 block text-xs text-[var(--varo-ui-text-muted)]">轻震动提示，不打断同组搭子</Text>
          </View>
          <VSwitch checked={reminderOn} size="sm" disabled={disabled} onChange={setReminderOn} />
        </View>
      </VCard>
    </View>
  )
}
