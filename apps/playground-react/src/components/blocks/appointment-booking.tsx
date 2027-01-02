// Generated from registry/blocks/appointment-booking/react.tsx; edit the Registry source.
import type { TimeSelectValue } from '@varo-ui/react'
import type { BookingDate, BookingIntent, BookingSlot } from './appointment-booking-actions'
import { Text, View } from '@weapp-vite/react'
import { VButton } from '@varo-ui/react'
import { VTimeSelect } from '@varo-ui/react'
import { canSelectBookingSlot } from './appointment-booking-actions'

export interface AppointmentBookingProps {
  dates: BookingDate[]
  slots: BookingSlot[]
  dateId: string
  slotId: string
  statusLabel: string
  canSubmit: boolean
  canCancel?: boolean
  title?: string
  submitText?: string
  cancelText?: string
  loading?: boolean
  busy?: boolean
  disabled?: boolean
  error?: string
  onIntent?: (intent: BookingIntent) => void
}

const layout = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '12px', lineHeight: 1.5, overflowWrap: 'anywhere' }
const action = { minWidth: 0, maxWidth: '100%', minHeight: '44px', flex: '1 1 120px', padding: '8px', whiteSpace: 'normal' }

export function AppointmentBooking({
  dates,
  slots,
  dateId,
  slotId,
  statusLabel,
  canSubmit,
  canCancel,
  disabled,
  loading,
  busy,
  error,
  onIntent,
  title = '预约时段',
  submitText = '提交预约',
  cancelText = '取消预约',
}: AppointmentBookingProps) {
  const blocked = Boolean(disabled || loading || busy || !onIntent)
  const ready = canSubmit === true && canSelectBookingSlot(dates, slots, dateId, slotId, blocked)
  const date = dates.find(item => item.id === dateId)
  const slot = slots.find(item => item.dateId === dateId && item.id === slotId)
  // A revised time under the same IDs must not accept a queued confirmation for the old offer.
  const revision = JSON.stringify([
    dateId,
    slotId,
    date?.label,
    slot?.label,
    slot?.detail,
    title,
    statusLabel,
    ready,
    canCancel,
    submitText,
    cancelText,
  ])

  function choose(next: TimeSelectValue) {
    if (blocked) { return }
    if (next.dateId !== dateId) {
      onIntent?.({ action: 'date', dateId: next.dateId })
    }
    else if (next.slotId !== slotId && canSelectBookingSlot(dates, slots, dateId, next.slotId)) {
      onIntent?.({ action: 'slot', dateId, slotId: next.slotId })
    }
  }

  return (
    <View className="varo-appointment-booking" style={layout} onTap={event => event.stopPropagation()}>
      {title && <Text style={{ fontWeight: 600, fontSize: '20px' }}>{title}</Text>}
      {statusLabel && <Text className="varo-appointment-booking__status" style={{ color: 'var(--varo-ui-text-regular)' }}>{statusLabel}</Text>}
      {error && <Text className="varo-appointment-booking__error" style={{ color: 'var(--varo-ui-danger-text)' }}>{error}</Text>}
      <VTimeSelect dates={dates} slots={slots} value={{ dateId, slotId }} disabled={blocked} loading={loading} onChange={choose} />
      {busy && <Text>等待预约结果…</Text>}
      <View key={revision} style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {canCancel === true && onIntent && (
          <VButton className="varo-appointment-booking__cancel" style={action} variant="outline" onClick={() => onIntent({ action: 'cancel' })}>
            {cancelText}
          </VButton>
        )}
        <VButton
          className="varo-appointment-booking__submit"
          style={action}
          disabled={!ready}
          onClick={ready ? () => onIntent?.({ action: 'submit', dateId, slotId }) : undefined}
        >
          {submitText}
        </VButton>
      </View>
    </View>
  )
}
