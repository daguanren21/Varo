// Generated from registry/components/calendar/react-selection.ts; edit the Registry source.
import type { CalendarRange, VCalendarCardProps, VCalendarProps } from './calendar'
import { useLayoutEffect, useState } from 'react'
import { useControllableValue } from '../../lib/varo-primitives'
import { daysInMonth } from './date-utils'

export const monthPattern = /^[1-9]\d{3}-(?:0[1-9]|1[0-2])$/

export function isCalendarDate(value: string) {
  if (typeof value !== 'string' || value.length !== 10 || !monthPattern.test(value.slice(0, 7)) || !/^-\d{2}$/.test(value.slice(7))) { return false }
  const day = Number(value.slice(8))
  return day > 0 && day <= daysInMonth(Number(value.slice(0, 4)), Number(value.slice(5, 7)))
}

export function allowedDate({ minDate, maxDate }: Pick<VCalendarCardProps, 'minDate' | 'maxDate'>, date: string) {
  return (minDate === undefined || date >= minDate) && (maxDate === undefined || date <= maxDate)
}

type Selection = string | readonly string[]

export function sameDates(left: Selection, right: Selection) {
  return left === right || (typeof left !== 'string' && typeof right !== 'string'
    && left.length === right.length && left.every((date, index) => date === right[index]))
}

function completeRange(value: Selection): value is CalendarRange {
  return typeof value !== 'string' && value.length === 2 && value[0] <= value[1]
}

export function useCalendarPanel(props: VCalendarProps, immediate = false) {
  const visibility = useControllableValue(props.visible, props.defaultVisible ?? false, props.onVisibleChange)
  const committed = useControllableValue<Selection>(props.value, props.defaultValue ?? (props.mode === 'range' || props.mode === 'multiple' ? [] : ''))
  const visible = visibility.value.value
  const base = committed.value.value
  const [draft, setDraft] = useState<{ base: Selection, value: Selection, mode: VCalendarProps['mode'] }>()
  const editing = visible && draft && props.mode === draft.mode && sameDates(base, draft.base)
  const selected = editing ? draft.value : base
  useLayoutEffect(() => {
    if (draft && !editing) { setDraft(undefined) }
  }, [draft, editing])

  const valid = (date: string) => isCalendarDate(date) && allowedDate(props, date)
  const blocked = props.disabled || props.readOnly || (props.mode === 'range'
    ? !completeRange(selected) || !valid(selected[0]) || !valid(selected[1])
    : props.mode === 'multiple'
      ? typeof selected === 'string' || !selected.length || !selected.every(valid) || new Set(selected).size !== selected.length
      : typeof selected !== 'string' || !valid(selected))

  function stage(value: Selection) {
    if (immediate && props.mode !== 'range' && props.mode !== 'multiple' && typeof value === 'string') {
      committed.onUpdate(value)
      props.onChange?.(value)
    }
    else { setDraft({ base, value, mode: props.mode }) }
  }

  const { defaultMonth, disabled, maxDate, minDate, month, onMonthChange, onSelect, readOnly, weekdays } = props
  const common = { defaultMonth, disabled, maxDate, minDate, month, onMonthChange, onSelect, readOnly, weekdays, onChange: stage }
  const dates = typeof selected === 'string' ? [] : selected
  const card: VCalendarCardProps = props.mode === 'range'
    ? { ...common, mode: 'range', value: dates.length === 2 ? [dates[0], dates[1]] : dates.length === 1 ? [dates[0]] : [] }
    : props.mode === 'multiple'
      ? { ...common, mode: 'multiple', value: dates }
      : { ...common, value: typeof selected === 'string' ? selected : '' }

  function cancel() {
    setDraft(undefined)
    props.onCancel?.()
    visibility.onUpdate(false)
  }

  function confirm() {
    if (blocked || !visibility.value.value) { return }
    setDraft(undefined)
    const changed = !sameDates(selected, committed.value.value)
    if (changed) { committed.onUpdate(selected) }
    if (props.mode === 'range' && completeRange(selected)) {
      if (changed) { props.onChange?.([selected[0], selected[1]]) }
      props.onConfirm?.([selected[0], selected[1]])
    }
    else if (props.mode === 'multiple' && typeof selected !== 'string') {
      if (changed) { props.onChange?.(selected.slice()) }
      props.onConfirm?.(selected.slice())
    }
    else if (props.mode !== 'range' && props.mode !== 'multiple' && typeof selected === 'string') {
      if (changed) { props.onChange?.(selected) }
      props.onConfirm?.(selected)
    }
    visibility.onUpdate(false)
  }

  return { blocked, cancel, card, confirm, visible }
}
