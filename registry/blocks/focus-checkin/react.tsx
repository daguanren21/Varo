import type { FocusBuddy, FocusCheckinIntent } from './focus-checkin-actions'
import { Text, View } from '@weapp-vite/react'
import { VButton } from '../ui/button'
import { calculateFocusProgress, canTriggerFocusAction, countCheckedInBuddies, formatCountdown } from './focus-checkin-actions'

export interface FocusCheckinProps {
  title?: string
  taskLabel?: string
  remainingSeconds?: number
  totalSeconds?: number
  running?: boolean
  buddies?: readonly FocusBuddy[]
  disabled?: boolean
  onIntent?: (intent: FocusCheckinIntent) => void
}

export function FocusCheckin({
  title = '专注与打卡',
  taskLabel = '番茄专注',
  remainingSeconds = 1500,
  totalSeconds = 1500,
  running = false,
  buddies = [],
  disabled = false,
  onIntent,
}: FocusCheckinProps) {
  const countdown = formatCountdown(remainingSeconds)
  const progress = calculateFocusProgress(remainingSeconds, totalSeconds)
  const checkedIn = countCheckedInBuddies(buddies)

  function trigger(action: FocusCheckinIntent['action']) {
    if (canTriggerFocusAction(action, remainingSeconds, totalSeconds, disabled)) {
      onIntent?.({ action })
    }
  }

  return (
    <View className="varo-focus-checkin grid gap-4 rounded-2xl border border-[var(--varo-ui-border)] bg-[var(--varo-ui-surface)] p-4 text-sm text-[var(--varo-ui-text)]">
      <View className="flex items-center justify-between gap-2">
        <Text className="text-base font-semibold">{title}</Text>
        <Text className="text-xs text-[var(--varo-ui-text-muted)]">{taskLabel}</Text>
      </View>

      <View className="grid justify-items-center gap-2 rounded-xl bg-[var(--varo-ui-surface-muted)] px-4 py-5">
        <Text className="font-mono text-4xl font-semibold tabular-nums">{countdown}</Text>
        <Text className="text-xs tabular-nums text-[var(--varo-ui-text-regular)]">{`已完成 ${progress}%`}</Text>
      </View>

      <View className="flex gap-2">
        <VButton
          variant="outline"
          disabled={!canTriggerFocusAction('reset', remainingSeconds, totalSeconds, disabled)}
          onClick={() => trigger('reset')}
        >
          重置
        </VButton>
        <VButton
          className="flex-1"
          disabled={!canTriggerFocusAction('toggle', remainingSeconds, totalSeconds, disabled)}
          onClick={() => trigger('toggle')}
        >
          {running ? '暂停专注' : '开始专注'}
        </VButton>
      </View>

      {buddies.length > 0 && (
        <View className="grid gap-2 border-t border-[var(--varo-ui-border-lighter)] pt-3">
          <View className="flex items-center justify-between text-xs text-[var(--varo-ui-text-muted)]">
            <Text>今日搭子组</Text>
            <Text className="tabular-nums">{`${checkedIn} / ${buddies.length} 已打卡`}</Text>
          </View>
          <View className="grid grid-cols-3 gap-2">
            {buddies.map(buddy => (
              <View key={buddy.id} className="grid gap-1 rounded-xl border border-[var(--varo-ui-border-lighter)] p-2 text-center">
                <Text className="truncate text-xs font-medium">{buddy.name}</Text>
                <Text className="truncate text-xs text-[var(--varo-ui-text-regular)]">{buddy.statusLabel}</Text>
              </View>
            ))}
          </View>
          <VButton
            variant="text"
            disabled={!canTriggerFocusAction('checkin', remainingSeconds, totalSeconds, disabled)}
            onClick={() => trigger('checkin')}
          >
            立即打卡
          </VButton>
        </View>
      )}
    </View>
  )
}
