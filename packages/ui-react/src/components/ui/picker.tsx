// Generated from registry/components/picker/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { PickerSelection } from './picker-selection'
import { Button, Text, View } from '@weapp-vite/react'
import { useLayoutEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useControllableValue } from '../../lib/varo-primitives'
import { mergeStyle } from '../../lib/varo-style'
import { pickerConfirmation, resolvePicker, sameValues } from './picker-selection'

type Scalar = string | number

export interface PickerOption {
  disabled?: boolean
  label: string
  value: Scalar
}

export type PickerColumn = readonly PickerOption[]
export type PickerValue = Scalar | readonly Scalar[]

export interface PickerDraftChange {
  columnIndex?: number
  option: PickerOption
  value: Scalar | (Scalar | undefined)[]
}

export interface PickerConfirmation {
  option: PickerOption | PickerOption[]
  value: Scalar | Scalar[]
}

export interface VPickerProps {
  cancelText?: string
  className?: ClassValue
  columns: PickerColumn | readonly PickerColumn[]
  confirmDisabled?: boolean
  confirmText?: string
  defaultValue?: PickerValue
  defaultVisible?: boolean
  disabled?: boolean
  id?: string
  onCancel?: () => void
  onChange?: (value: PickerValue) => void
  onConfirm?: (payload: PickerConfirmation) => void
  onDraftChange?: (payload: PickerDraftChange) => void
  onVisibleChange?: (visible: boolean) => void
  style?: MiniProgramHostProps['style']
  title?: string
  value?: PickerValue
  visible?: boolean
}

export interface VPickerViewProps extends Pick<VPickerProps, 'id' | 'style' | 'className' | 'columns' | 'defaultValue' | 'disabled' | 'onChange' | 'onDraftChange'> {
  value?: PickerSelection
}

interface PickerBodyProps {
  children?: ReactNode
  columns: readonly PickerColumn[]
  config: VPickerViewProps
  selected: (PickerOption | undefined)[]
  onChoose: (columnIndex: number, option: PickerOption) => void
}

function PickerBody({ children, columns, config, selected, onChoose }: PickerBodyProps) {
  return (
    <View
      id={config.id}
      className={cn('varo-picker', !children && 'varo-picker-view', config.className)}
      style={mergeStyle({ 'grid-template-columns': `repeat(${columns.length}, minmax(0, 1fr))` }, config.style)}
    >
      {children}
      {columns.map((column, index) => (
        <View key={index} className="varo-picker__column">
          {column.map(option => (
            <Button
              key={`${typeof option.value}:${option.value}`}
              className={cn('varo-picker__option', selected[index] === option && 'varo-active-true', (config.disabled || option.disabled) && 'varo-disabled-true')}
              disabled={config.disabled || option.disabled}
              onTap={() => {
                if (!config.disabled && !option.disabled && selected[index]?.value !== option.value) { onChoose(index, option) }
              }}
            >
              {option.label}
            </Button>
          ))}
        </View>
      ))}
    </View>
  )
}

function notifyDraft(props: VPickerViewProps, values: (Scalar | undefined)[], columnIndex: number, option: PickerOption) {
  props.onDraftChange?.(values.length === 1 ? { option, value: option.value } : { columnIndex, option, value: values.slice() })
}

export function VPickerView(props: VPickerViewProps) {
  const [local, setLocal] = useState<(Scalar | undefined)[]>()
  const { columns, selected } = resolvePicker(props.columns, props.value ?? local ?? props.defaultValue)
  useLayoutEffect(() => {
    if (props.value !== undefined || !local) { return }
    if (selected.length !== local.length || selected.some((item, index) => item?.value !== local[index])) {
      setLocal(selected.map(item => item?.value))
    }
  }, [local, props.value, selected])

  function choose(columnIndex: number, option: PickerOption) {
    const next = selected.slice()
    next[columnIndex] = option
    const values = next.map(item => item?.value)
    if (props.value === undefined) { setLocal(values) }
    notifyDraft(props, values, columnIndex, option)
    const result = pickerConfirmation(next)
    if (result) { props.onChange?.(result.value) }
  }

  return <PickerBody config={props} columns={columns} selected={selected} onChoose={choose} />
}

interface Draft {
  base: PickerValue | undefined
  values: (Scalar | undefined)[]
}

export function VPicker(props: VPickerProps) {
  const { messages } = useVaroConfig()
  const visibility = useControllableValue(props.visible, props.defaultVisible ?? false, props.onVisibleChange)
  const committed = useControllableValue<PickerValue | undefined>(props.value, props.defaultValue)
  const [draft, setDraft] = useState<Draft>()
  const visible = visibility.value.value
  const value = committed.value.value
  const editing = visible && draft && sameValues(value, draft.base)
  const { columns, selected } = visible ? resolvePicker(props.columns, editing ? draft.values : value) : { columns: [], selected: [] }

  // Replaced columns invalidate only missing choices. Do not resurrect a removed draft on a later refresh.
  useLayoutEffect(() => {
    if (!draft) { return }
    if (!editing) { setDraft(undefined) }
    else if (selected.length !== draft.values.length || selected.some((option, index) => option?.value !== draft.values[index])) {
      setDraft({ base: draft.base, values: selected.map(option => option?.value) })
    }
  }, [draft, editing, selected])

  if (!visible) { return null }
  const confirmDisabled = props.disabled || props.confirmDisabled || selected.includes(undefined)

  function choose(columnIndex: number, option: PickerOption) {
    const values = selected.map((current, index) => index === columnIndex ? option.value : current?.value)
    setDraft({ base: Array.isArray(value) ? value.slice() : value, values })
    notifyDraft(props, values, columnIndex, option)
  }

  function confirm() {
    if (confirmDisabled || !visibility.value.value) { return }
    const result = pickerConfirmation(selected)
    if (!result) { return }
    const next = result.value
    if (!sameValues(value, next)) {
      committed.onUpdate(Array.isArray(next) ? next.slice() : next)
      props.onChange?.(Array.isArray(next) ? next.slice() : next)
    }
    props.onConfirm?.(result)
    visibility.onUpdate(false)
  }

  function cancel() {
    setDraft(undefined)
    props.onCancel?.()
    visibility.onUpdate(false)
  }

  return (
    <PickerBody config={props} columns={columns} selected={selected} onChoose={choose}>
      <View className="varo-picker__toolbar">
        <Button className="varo-picker__cancel" onTap={cancel}>{props.cancelText ?? messages.cancel}</Button>
        <Text className="varo-picker__title">{props.title}</Text>
        <Button className={cn('varo-picker__confirm', confirmDisabled && 'varo-disabled-true')} disabled={confirmDisabled} onTap={confirm}>
          {props.confirmText ?? messages.confirm}
        </Button>
      </View>
    </PickerBody>
  )
}
