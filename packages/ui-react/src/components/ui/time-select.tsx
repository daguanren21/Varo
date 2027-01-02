// Generated from registry/components/time-select/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { cn } from '../../lib/cn'

export interface TimeSelectDate {
  id: string
  label: string
  disabled?: boolean
}

export interface TimeSelectSlot {
  id: string
  dateId: string
  label: string
  detail?: string
  available: boolean
  busy?: boolean
}

export interface TimeSelectValue {
  dateId: string
  slotId: string
}

export interface VTimeSelectProps {
  dates: readonly TimeSelectDate[]
  slots: readonly TimeSelectSlot[]
  value?: TimeSelectValue | undefined
  defaultValue?: TimeSelectValue
  onChange?: (value: TimeSelectValue) => void
  disabled?: boolean
  readOnly?: boolean
  loading?: boolean
  id?: string
  className?: ClassValue
  style?: MiniProgramHostProps['style']
}

const empty: TimeSelectValue = { dateId: '', slotId: '' }

function nonblank(text: string) {
  return typeof text === 'string' && text.trim() !== ''
}

function choices(dates: readonly TimeSelectDate[], slots: readonly TimeSelectSlot[], dateId: string) {
  const dateIds = new Set<string>()
  let current: TimeSelectDate | undefined
  for (const date of dates) {
    if (!nonblank(date.id) || dateIds.has(date.id)) { throw new TypeError('VTimeSelect requires unique, non-empty date IDs') }
    if (!nonblank(date.label)) { throw new TypeError('VTimeSelect requires a non-empty date label') }
    dateIds.add(date.id)
    if (date.id === dateId) { current = date }
  }
  const slotIds = new Map<string, Set<string>>()
  const visible: TimeSelectSlot[] = []
  for (const slot of slots) {
    if (!nonblank(slot.dateId)) { throw new TypeError('VTimeSelect requires a non-empty slot dateId') }
    if (!nonblank(slot.label)) { throw new TypeError('VTimeSelect requires a non-empty slot label') }
    if (typeof slot.available !== 'boolean') { throw new TypeError('VTimeSelect requires boolean slot availability') }
    const ids = slotIds.get(slot.dateId)
    if (!nonblank(slot.id) || ids?.has(slot.id)) { throw new TypeError('VTimeSelect requires unique, non-empty slot IDs per date') }
    if (ids) { ids.add(slot.id) }
    else { slotIds.set(slot.dateId, new Set([slot.id])) }
    if (slot.dateId === current?.id) { visible.push(slot) }
  }
  return { current, visible }
}

export function VTimeSelect(props: VTimeSelectProps) {
  const { dates, slots, loading, onChange, id, className, style } = props
  const controlled = 'value' in props
  const [local, setLocal] = useState(() => props.defaultValue ? { ...props.defaultValue } : empty)
  const { dateId, slotId } = controlled ? props.value ?? empty : local
  const { current, visible } = choices(dates, slots, dateId)
  const blocked = Boolean(loading || props.disabled || props.readOnly || (controlled && !onChange))

  function select(dateId: string, slotId: string) {
    if (!controlled) { setLocal({ dateId, slotId }) }
    onChange?.({ dateId, slotId })
  }

  function guidance() {
    if (loading) { return '正在加载时段…' }
    if (!dates.length) { return '暂无可选日期' }
    if (!dateId) { return '请先选择日期' }
    if (!current) { return '所选日期已失效，请重新选择' }
    if (!visible.length) { return '该日期暂无时段' }
  }

  const message = guidance()
  // A changed selection context retires queued native taps. Keys never become host attributes.
  const context = JSON.stringify([controlled, !!onChange, blocked, dateId, slotId, current?.label, current?.disabled])
  return (
    <View key={context} id={id} className={cn('varo-time-select', className)} style={style} onTap={event => event.stopPropagation()}>
      {dates.map(({ id, label, disabled }, index) => {
        const selected = id === dateId
        const locked = blocked || !!disabled || selected
        return (
          <Button
            key={JSON.stringify([index, id, label, disabled])}
            className={cn('varo-time-select__date', selected && 'varo-active-true')}
            disabled={locked}
            onTap={locked ? undefined : () => select(id, '')}
          >
            <Text className="varo-time-select__label">{label}</Text>
            {selected && <Text className="varo-time-select__status">已选</Text>}
            {disabled && <Text className="varo-time-select__status">不可用</Text>}
          </Button>
        )
      })}
      {message && <Text className="varo-time-select__message">{message}</Text>}
      {visible.map(({ id, label, detail, available, busy }, index) => {
        const selected = id === slotId
        const unavailable = Boolean(current?.disabled || !available || busy)
        const locked = blocked || unavailable || selected
        let status = busy ? '处理中 · 不可用' : unavailable ? '不可用' : '可选'
        if (selected) { status = unavailable ? `已选 · ${status}` : '已选' }
        return (
          <Button
            key={JSON.stringify([index, id, label, detail, available, busy])}
            className={cn('varo-time-select__slot', selected && 'varo-active-true')}
            disabled={locked}
            onTap={locked ? undefined : () => select(dateId, id)}
          >
            <Text className="varo-time-select__label">{label}</Text>
            <Text className="varo-time-select__status">{status}</Text>
            {detail && <Text className="varo-time-select__detail">{detail}</Text>}
          </Button>
        )
      })}
    </View>
  )
}
