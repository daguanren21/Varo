// Generated from registry/components/calendar/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { useMemo } from 'react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useControllableValue } from '../../lib/varo-primitives'
import { allowedDate, isCalendarDate, monthPattern, useCalendarPanel } from './calendar-selection'
import { buildMonthDays, normalizeMonth, shiftMonth } from './date-utils'

export type CalendarRange = readonly [string, string]
export type CalendarRangeDraft = readonly [] | readonly [string] | CalendarRange

interface CalendarOptions {
  className?: ClassValue
  defaultMonth?: string
  disabled?: boolean
  id?: string
  maxDate?: string
  minDate?: string
  month?: string
  onMonthChange?: (month: string) => void
  onSelect?: (date: string) => void
  readOnly?: boolean
  style?: MiniProgramHostProps['style']
  weekdays?: readonly string[]
}

interface Selection<T, Change = T> {
  defaultValue?: T
  onChange?: (date: Change) => void
  value?: T
}

type Single = { mode?: 'single' } & Selection<string>
type Multiple = { mode: 'multiple' } & Selection<readonly string[]>

export type VCalendarCardProps = CalendarOptions & (Single | Multiple | (
  { mode: 'range' } & Selection<CalendarRangeDraft>
))

export type VCalendarProps = CalendarOptions & {
  cancelText?: string
  confirmText?: string
  defaultVisible?: boolean
  onCancel?: () => void
  onVisibleChange?: (visible: boolean) => void
  visible?: boolean
} & (
  | (Single & { onConfirm?: (date: string) => void })
  | (Multiple & { onConfirm?: (dates: readonly string[]) => void })
  | ({ mode: 'range', onConfirm?: (range: CalendarRange) => void } & Selection<readonly [] | CalendarRange, CalendarRange>)
)

function validateCalendar({ minDate, maxDate, month, defaultMonth, weekdays }: CalendarOptions) {
  if ((minDate !== undefined && !isCalendarDate(minDate)) || (maxDate !== undefined && !isCalendarDate(maxDate))
    || (minDate !== undefined && maxDate !== undefined && minDate > maxDate)) {
    throw new RangeError('Calendar requires valid YYYY-MM-DD bounds with minDate <= maxDate')
  }
  if ((month !== undefined && !monthPattern.test(month)) || (defaultMonth !== undefined && !monthPattern.test(defaultMonth))) {
    throw new RangeError('Calendar requires YYYY-MM months with years from 1000 to 9999')
  }
  if (weekdays !== undefined && weekdays.length !== 7) {
    throw new RangeError('Calendar requires seven weekday labels starting with Sunday')
  }
}

function CalendarGrid(config: VCalendarCardProps) {
  const { messages, locale } = useVaroConfig()
  const { weekdays = messages.weekdays, minDate, maxDate, mode = 'single' } = config
  const selection = useControllableValue<string | readonly string[]>(config.value, config.defaultValue ?? (mode === 'single' ? '' : []))
  const selected = selection.value.value
  const dates = typeof selected === 'string' ? [] : selected
  const initial = config.defaultMonth ?? (typeof selected === 'string' ? selected : dates[0] ?? '').slice(0, 7)
  const month = useControllableValue(config.month, monthPattern.test(initial) ? initial : normalizeMonth(), config.onMonthChange)
  const first = minDate?.slice(0, 7) ?? '1000-01'
  const last = maxDate?.slice(0, 7) ?? '9999-12'
  const current = month.value.value
  const title = current < first ? first : current > last ? last : current
  const grid = useMemo(() => ({
    'days': buildMonthDays(title),
    'offset': new Date(`${title}-01T00:00:00Z`).getUTCDay(),
    'prev-year': shiftMonth(title, -12),
    'prev-month': shiftMonth(title, -1),
    'next-month': shiftMonth(title, 1),
    'next-year': shiftMonth(title, 12),
  }), [title])

  function nav(action: 'prev-year' | 'prev-month' | 'next-month' | 'next-year') {
    const target = grid[action]
    const blocked = config.disabled || config.readOnly || !monthPattern.test(target) || target < first || target > last
    const label = action === 'prev-month'
      ? messages.previousMonth
      : action === 'next-month'
        ? messages.nextMonth
        : action === 'prev-year' ? (locale === 'en-US' ? 'Previous year' : '上一年') : (locale === 'en-US' ? 'Next year' : '下一年')
    return (
      <Button
        className={cn('varo-calendar-card__nav', `varo-calendar-card__${action}`, blocked && 'varo-disabled-true')}
        disabled={blocked}
        onTap={() => {
          if (!blocked && target !== month.value.value) { month.onUpdate(target) }
        }}
      >
        {label}
      </Button>
    )
  }

  function choose(date: string) {
    const previous = selection.value.value
    if (config.mode === 'range') {
      const anchor = typeof previous !== 'string' && previous.length === 1 ? previous[0] : undefined
      const next: CalendarRangeDraft = anchor && isCalendarDate(anchor) && allowedDate(config, anchor)
        ? date < anchor ? [date, anchor] : [anchor, date]
        : [date]
      selection.onUpdate(next)
      config.onChange?.(next)
    }
    else if (config.mode === 'multiple') {
      const kept = new Set(typeof previous === 'string' ? [] : previous.filter(item => isCalendarDate(item) && allowedDate(config, item)))
      if (!kept.delete(date)) { kept.add(date) }
      const next = [...kept].sort()
      selection.onUpdate(next)
      config.onChange?.(next)
    }
    else {
      if (previous === date) { return }
      selection.onUpdate(date)
      config.onChange?.(date)
    }
    config.onSelect?.(date)
  }

  return (
    <>
      <View className="varo-calendar-card__toolbar">
        {nav('prev-year')}
        {nav('prev-month')}
        <Text className="varo-calendar-card__title">{title}</Text>
        {nav('next-month')}
        {nav('next-year')}
      </View>
      <View className="varo-calendar-card__days">
        {weekdays.map((label, index) => <Text className="varo-calendar-card__weekday" key={index}>{label}</Text>)}
        {Array.from({ length: grid.offset }, (_, index) => <View className="varo-calendar-card__blank" key={index} />)}
        {grid.days.map(({ date, day }) => {
          const blocked = config.disabled || config.readOnly || !allowedDate(config, date)
          const active = typeof selected === 'string' ? selected === date : dates.includes(date)
          const between = mode === 'range' && dates[0] < date && date < dates[1]
          return (
            <Button
              key={date}
              className={cn('varo-calendar-card__day', active && 'varo-active-true', between && 'varo-in-range', blocked && 'varo-disabled-true')}
              disabled={blocked}
              onTap={() => { if (!blocked) { choose(date) } }}
            >
              {String(day)}
            </Button>
          )
        })}
      </View>
      {mode !== 'single' && (
        <Text className="varo-calendar-card__selection">
          {mode === 'range'
            ? `${dates[0] || (locale === 'en-US' ? 'Start' : '开始日期')} – ${dates[1] || (locale === 'en-US' ? 'End' : '结束日期')}`
            : locale === 'en-US' ? `${dates.length} selected` : `已选 ${dates.length} 天`}
        </Text>
      )}
    </>
  )
}

// Controlled single-date replacements reveal the new date. Multi-day edits keep the browsed month.
function gridKey(props: Pick<VCalendarCardProps, 'month' | 'defaultMonth' | 'value' | 'mode'>) {
  return props.month == null && props.defaultMonth == null && typeof props.value === 'string' ? props.value : props.mode
}

export function VCalendarCard(props: VCalendarCardProps) {
  validateCalendar(props)
  return (
    <View id={props.id} className={cn('varo-calendar-card', props.className)} style={props.style}>
      <CalendarGrid key={gridKey(props)} {...props} />
    </View>
  )
}

export function VCalendar(props: VCalendarProps) {
  validateCalendar(props)
  const { messages } = useVaroConfig()
  const { blocked, cancel, card, confirm, visible } = useCalendarPanel(props)
  if (!visible) { return null }
  return (
    <View id={props.id} className={cn('varo-calendar varo-calendar-card', props.className)} style={props.style}>
      <CalendarGrid key={gridKey(props)} {...card} />
      <View className="varo-calendar__actions">
        <Button className="varo-calendar__cancel" onTap={cancel}>{props.cancelText ?? messages.cancel}</Button>
        <Button className={cn('varo-calendar__confirm', blocked && 'varo-disabled-true')} disabled={blocked} onTap={confirm}>
          {props.confirmText ?? messages.confirm}
        </Button>
      </View>
    </View>
  )
}
