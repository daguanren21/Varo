// Generated from registry/components/date-picker/react.tsx; edit the Registry source.
import type { VCalendarProps } from './calendar'
import { Button, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { VCalendarCard } from './calendar'
import { useCalendarPanel } from './calendar-selection'

export type VDatePickerProps = VCalendarProps & {
  closeText?: string
  onClose?: () => void
}

export function VDatePicker(props: VDatePickerProps) {
  const { messages } = useVaroConfig()
  const single = props.mode === undefined || props.mode === 'single'
  const { blocked, cancel, card, confirm, visible } = useCalendarPanel(props, single)
  if (!visible) { return null }

  return (
    <View id={props.id} className={cn('varo-date-picker', props.className)} style={props.style} onTap={event => event.stopPropagation()}>
      <VCalendarCard {...card} />
      <View className="varo-date-picker__actions">
        <Button className="varo-date-picker__close" onTap={() => { cancel(); props.onClose?.() }}>
          {props.closeText ?? props.cancelText ?? (single ? messages.close : messages.cancel)}
        </Button>
        <Button
          className={cn('varo-date-picker__confirm', blocked && 'varo-disabled-true')}
          disabled={blocked}
          onTap={() => { if (!blocked) { confirm(); props.onClose?.() } }}
        >
          {props.confirmText ?? messages.confirm}
        </Button>
      </View>
    </View>
  )
}
