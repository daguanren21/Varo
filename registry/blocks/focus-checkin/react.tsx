import type { FocusBuddy, FocusCheckinIntent } from './focus-checkin-actions'
import { Text, View } from '@weapp-vite/react'
import { VAvatar } from '../ui/avatar'
import { VButton } from '../ui/button'
import { VCard } from '../ui/card'
import { VProgress } from '../ui/progress'
import { VTag } from '../ui/tag'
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
    <View className="varo-focus-checkin grid gap-3 text-sm text-[var(--varo-ui-text)]">
      <VCard>
        <View className="grid justify-items-center gap-4">
          <View className="flex w-full items-center justify-between gap-2">
            <Text className="text-base font-semibold">{title}</Text>
            <VTag tone="primary" size="sm" round>{taskLabel}</VTag>
          </View>

          <View className="relative grid h-[176px] w-[176px] place-items-center">
            <VProgress type="circle" percentage={progress} size={176} strokeWidth={8} status={running ? 'active' : 'default'} showText={false} />
            <View className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1">
              <Text className="font-mono text-4xl font-semibold tabular-nums">{countdown}</Text>
              <Text className="text-xs text-[var(--varo-ui-text-muted)]">{`${progress}% 已完成`}</Text>
            </View>
          </View>

          <View className="flex w-full gap-2">
            <View className="flex-1">
              <VButton
                variant="outline"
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
        <View className="grid gap-2.5">
          <View className="flex items-center justify-between px-1 text-xs text-[var(--varo-ui-text-muted)]">
            <Text>今日搭子组</Text>
            <Text className="font-mono tabular-nums">{`${checkedIn} / ${buddies.length} 已打卡`}</Text>
          </View>
          <View className="grid grid-cols-3 gap-2">
            {buddies.map(buddy => (
              <VCard key={buddy.id}>
                <View className="flex flex-col items-center gap-1.5 text-center">
                  <VAvatar fallback={buddy.name.slice(0, 1)} size={32} />
                  <Text className="w-full truncate text-xs font-medium">{buddy.name}</Text>
                  <VTag tone={buddy.checkedIn ? 'success' : 'default'} size="sm">{buddy.statusLabel}</VTag>
                </View>
              </VCard>
            ))}
          </View>
          <VButton
            variant="outline"
            block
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
