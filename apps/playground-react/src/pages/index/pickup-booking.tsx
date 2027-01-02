import type { TimeSelectValue } from '@varo-ui/react'
import type { BookingDate, BookingIntent, BookingSlot } from '../../components/blocks/appointment-booking-actions'
import { VDrawer } from '@varo-ui/react'
import { useState } from 'react'
import { AppointmentBooking } from '../../components/blocks/appointment-booking'
import { canSelectBookingSlot } from '../../components/blocks/appointment-booking-actions'

const dates: BookingDate[] = [
  { id: 'sat', label: '周六' },
  { id: 'sun', label: '周日' },
  { id: 'mon', label: '周一', disabled: true },
  { id: 'tue', label: '周二' },
]
const slots: BookingSlot[] = [
  { dateId: 'sat', id: 'morning', label: '09:00–10:00', detail: '南门服务台', available: true },
  { dateId: 'sat', id: 'noon', label: '12:00–13:00', detail: '午间休息', available: false },
  { dateId: 'sat', id: 'afternoon', label: '14:00–15:00', detail: '南门服务台', available: true },
  { dateId: 'sat', id: 'evening', label: '17:00–18:00', detail: '等待放号', available: true, busy: true },
  { dateId: 'sun', id: 'morning', label: '09:00–10:00', detail: '北门服务台', available: true },
  { dateId: 'sun', id: 'afternoon', label: '15:00–16:00', detail: '北门服务台', available: true },
]

export function pickupLabel({ dateId, slotId }: TimeSelectValue) {
  const day = dates.find(item => item.id === dateId)!
  const slot = slots.find(item => item.dateId === dateId && item.id === slotId)!
  return `${day.label} ${slot.label} · ${slot.detail}`
}

interface PickupBookingProps {
  current?: TimeSelectValue
  onApply: (next: TimeSelectValue | undefined) => void
  onClose: () => void
}

export function PickupBooking({ current, onApply, onClose }: PickupBookingProps) {
  const [draft, setDraft] = useState(current ?? { dateId: '', slotId: '' })
  const changed = current?.dateId !== draft.dateId || current.slotId !== draft.slotId

  function decide(intent: BookingIntent) {
    if (intent.action === 'cancel') {
      if (current) { onApply(undefined) }
      return
    }
    if (intent.action === 'date') {
      setDraft({ dateId: intent.dateId, slotId: '' })
      return
    }
    if (intent.dateId !== draft.dateId || !canSelectBookingSlot(dates, slots, intent.dateId, intent.slotId)) { return }
    if (intent.action === 'slot') { setDraft({ dateId: intent.dateId, slotId: intent.slotId }) }
    else if (changed && intent.slotId === draft.slotId) { onApply(draft) }
  }

  return (
    <VDrawer open round closeable safeAreaInsetBottom placement="bottom" onClose={onClose}>
      <AppointmentBooking
        title={current ? '修改取件预约' : '预约取件'}
        statusLabel={current ? `原预约：${pickupLabel(current)}。关闭将保留原预约。` : '仅在本页演练，不占用真实名额。'}
        dates={dates}
        slots={slots}
        dateId={draft.dateId}
        slotId={draft.slotId}
        canSubmit={changed}
        submitText={current ? '确认改约' : '确认预约'}
        canCancel={!!current}
        onIntent={decide}
      />
    </VDrawer>
  )
}
