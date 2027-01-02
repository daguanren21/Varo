// Generated from registry/components/date-time-picker/react.tsx; edit the Registry source.
import type { VCalendarProps } from './calendar'
import type { PickerValue } from './picker'
import { Button, Text, View } from '@weapp-vite/react'
import { useMemo, useState } from 'react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useControllableValue } from '../../lib/varo-primitives'
import { VCalendarCard } from './calendar'
import { isCalendarDate, sameDates } from './calendar-selection'
import { VPickerView } from './picker'
import { buildTimeFieldColumns, parseTimeFieldValue, resolveTimeFieldDraft, timeFieldConstraints, timeFieldValue } from './time-field-utils'

export type DateTimeRange = readonly [start: string, end: string]

export type VDateTimePickerProps = Pick<VCalendarProps, 'cancelText' | 'className' | 'confirmText' | 'defaultVisible' | 'disabled' | 'id' | 'onCancel' | 'onVisibleChange' | 'readOnly' | 'style' | 'visible' | 'weekdays'> & {
  min?: string
  max?: string
  startText?: string
  endText?: string
} & (
  | { mode?: 'single', value?: string, defaultValue?: string, onChange?: (value: string) => void, onConfirm?: (value: string) => void }
  | {
    mode: 'range'
    value?: DateTimeRange | readonly []
    defaultValue?: DateTimeRange | readonly []
    onChange?: (value: DateTimeRange) => void
    onConfirm?: (value: DateTimeRange) => void
  }
)

function isDateTime(value: string) {
  return typeof value === 'string' && value.length === 16 && value[10] === ' ' && isCalendarDate(value.slice(0, 10))
    && parseTimeFieldValue(value.slice(11)) !== undefined
}

function constraintsFor(date: string, min?: string, max?: string) {
  return timeFieldConstraints(min?.startsWith(date) ? min.slice(11) : undefined, max?.startsWith(date) ? max.slice(11) : undefined)
}

interface EditorProps {
  config: VDateTimePickerProps
  base: DateTimeRange
  close: () => void
  commit: (value: DateTimeRange) => void
}

function DateTimeEditor({ config, base, close, commit }: EditorProps) {
  const { messages, locale } = useVaroConfig()
  const [draft, setDraft] = useState<DateTimeRange>(base)
  const [active, setActive] = useState(0)
  const range = config.mode === 'range'
  const inactive = config.disabled || config.readOnly
  const valid = (value: string) => isDateTime(value) && (!config.min || config.min <= value) && (!config.max || value <= config.max)
  const blocked = inactive || !valid(draft[0]) || (range && (!valid(draft[1]) || draft[0] > draft[1]))
  const other = draft[1 - active]
  const min = active === 1 && valid(other) ? other : config.min
  const max = range && active === 0 && valid(other) ? other : config.max
  const current = draft[active]
  const allowed = valid(current) && (!min || min <= current) && (!max || current <= max)
  const date = current.slice(0, 10)
  const time = current.slice(11)
  const columns = useMemo(() => allowed ? buildTimeFieldColumns(time, constraintsFor(date, min, max)) : [], [allowed, date, time, min, max])

  function update(day: string, clock?: string) {
    if (inactive) { return }
    const resolved = resolveTimeFieldDraft(clock, constraintsFor(day, min, max))
    const next = `${day} ${resolved}`
    if (resolved && next !== current && valid(next) && (!min || next >= min) && (!max || next <= max)) {
      setDraft(active === 0 ? [next, draft[1]] : [draft[0], next])
    }
  }

  function chooseTime(value: PickerValue) {
    const clock = timeFieldValue(value)
    if (allowed && clock) { update(date, clock) }
  }

  function reset() {
    setDraft(base)
    setActive(0)
  }

  const start = config.startText ?? (locale === 'en-US' ? 'Start' : '开始')
  const end = config.endText ?? (locale === 'en-US' ? 'End' : '结束')
  const hint = locale === 'en-US' ? 'Select a date' : '请选择日期'
  return (
    <View id={config.id} className={cn('varo-date-time-picker', config.className)} style={config.style} onTap={event => event.stopPropagation()}>
      {range
        ? (
            <View className="varo-date-time-picker__endpoints">
              {[start, end].map((label, index) => (
                <Button
                  key={index}
                  className={cn('varo-date-time-picker__endpoint', active === index && 'varo-active-true')}
                  disabled={inactive}
                  onTap={() => { if (!inactive && active !== index) { setActive(index) } }}
                >
                  <Text>{label}</Text>
                  <Text>{draft[index] || hint}</Text>
                </Button>
              ))}
            </View>
          )
        : <Text className="varo-date-time-picker__value">{current || hint}</Text>}
      <VCalendarCard
        key={active}
        value={allowed ? date : ''}
        defaultMonth={isCalendarDate(date) ? date.slice(0, 7) : undefined}
        minDate={min?.slice(0, 10)}
        maxDate={max?.slice(0, 10)}
        weekdays={config.weekdays}
        disabled={inactive}
        onChange={day => update(day, time)}
      />
      {allowed
        ? (
            <VPickerView key={`time-${active}`} columns={columns} value={parseTimeFieldValue(time)} disabled={inactive} onChange={chooseTime} />
          )
        : current ? <Text className="varo-date-time-picker__error">{locale === 'en-US' ? 'Choose a valid date within the interval' : '请重新选择范围内的有效日期'}</Text> : null}
      <View className="varo-calendar__actions">
        <Button className="varo-date-time-picker__cancel" onTap={() => { reset(); config.onCancel?.(); close() }}>{config.cancelText ?? messages.cancel}</Button>
        <Button
          className={cn('varo-date-time-picker__confirm', blocked && 'varo-disabled-true')}
          disabled={blocked}
          onTap={() => { if (!blocked) { reset(); commit(draft); close() } }}
        >
          {config.confirmText ?? messages.confirm}
        </Button>
      </View>
    </View>
  )
}

export function VDateTimePicker(props: VDateTimePickerProps) {
  const { min, max } = props
  if ((min !== undefined && !isDateTime(min)) || (max !== undefined && !isDateTime(max)) || (min && max && min > max)) {
    throw new RangeError('VDateTimePicker requires YYYY-MM-DD HH:mm bounds with min <= max')
  }
  const visibility = useControllableValue(props.visible, props.defaultVisible ?? false, props.onVisibleChange)
  const committed = useControllableValue<string | readonly [] | DateTimeRange>(props.value, props.defaultValue ?? '')
  if (!visibility.value.value) { return null }
  const current = committed.value.value
  const base: DateTimeRange = typeof current === 'string' ? [current, ''] : [current[0] ?? '', current[1] ?? '']

  function commit([start, end]: DateTimeRange) {
    if (props.mode === 'range') {
      if (!sameDates(current, [start, end])) {
        committed.onUpdate([start, end])
        props.onChange?.([start, end])
      }
      props.onConfirm?.([start, end])
    }
    else {
      if (current !== start) {
        committed.onUpdate(start)
        props.onChange?.(start)
      }
      props.onConfirm?.(start)
    }
  }

  return <DateTimeEditor key={`${props.mode}:${base[0]}:${base[1]}`} config={props} base={base} close={() => visibility.onUpdate(false)} commit={commit} />
}
