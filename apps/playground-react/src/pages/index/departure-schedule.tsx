import type { ScheduleCalendarProps, ScheduleEvent, ScheduleIntent } from '../../components/blocks/schedule-calendar-actions'
import { VNavbar } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { ScheduleCalendar } from '../../components/blocks/schedule-calendar'
import { canChooseEvent, canSelectDate, scheduleConfigurationError, scheduleDates } from '../../components/blocks/schedule-calendar-actions'

interface DepartureScheduleProps {
  year: number
  date: string
  time: string
  onChoose: (date: string, time: string) => void
  onBack: () => void
}

function departures(year: number, date: string, time: string): ScheduleCalendarProps {
  const minDate = `${year}-01-30`
  const maxDate = `${year}-02-08`
  const events: ScheduleEvent[] = [
    { id: 'morning', date: minDate, label: '08:00', detail: '东站 · 直达班次', available: true },
    { id: 'full', date: minDate, label: '10:00', detail: '东站 · 已满', available: false },
    { id: 'closed', date: `${year}-01-31`, label: '09:00', detail: '北站 · 当天停运', available: true },
    { id: 'restricted', date: `${year}-02-01`, label: '09:00', detail: '南站 · 暂停开放', available: true, disabled: true },
    { id: 'pending', date: `${year}-02-01`, label: '12:00', detail: '南站 · 余位核对中', available: true, busy: true },
    { id: 'afternoon', date: `${year}-02-06`, label: '14:00', detail: '北站 · 直达班次', available: true },
    { id: 'evening', date: maxDate, label: '18:30', detail: '东站 · 晚班', available: true },
  ]
  return {
    minDate,
    maxDate,
    events,
    mode: 'day',
    disabledDates: [`${year}-01-31`],
    viewDate: date >= minDate && date <= maxDate ? date : minDate,
    selectedDate: date || minDate,
    selectedEventId: events.find(event => event.date === date && event.label === time)?.id,
  }
}

export function DepartureSchedule({ year, date, time, onChoose, onBack }: DepartureScheduleProps) {
  const [schedule, setSchedule] = useState(() => departures(year, date, time))

  function decide(intent: ScheduleIntent) {
    if (intent.action === 'view') {
      const next = { ...schedule, viewDate: intent.date, mode: intent.mode }
      if (!scheduleConfigurationError(next)) { setSchedule(next) }
      return
    }
    if (intent.action === 'date') {
      if (canSelectDate(schedule, intent.date) && scheduleDates(schedule).includes(intent.date)) {
        setSchedule({ ...schedule, selectedDate: intent.date, selectedEventId: '' })
      }
      return
    }
    const slot = schedule.events.find(event => event.id === intent.id && event.date === intent.date)
    if (slot && canChooseEvent(schedule, slot.id)) { onChoose(slot.date, slot.label) }
  }

  return (
    <>
      <VNavbar title="出发班次" leftArrow leftText="返回" onClickLeft={onBack} />
      <Text className="trip-schedule-note">选择示例班次后，日期和时间会填入行程草稿。不会订票。</Text>
      <ScheduleCalendar {...schedule} title="" onIntent={decide} />
    </>
  )
}
