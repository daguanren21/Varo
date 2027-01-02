// Generated from registry/components/selector/react.tsx; edit the Registry source.
import type { RadioValue } from '@varo-ui/headless'
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactElement } from 'react'
import type { ClassValue } from '../../lib/cn'
import { createCheckboxGroupSelection } from '@varo-ui/headless'
import { Button, Text, View } from '@weapp-vite/react'
import { useMemo } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'
import { choiceHostProps, useChoiceOptions } from '../../lib/varo-selection'

export interface VSelectorOption<T extends RadioValue = RadioValue> {
  value: T
  label: string
  description?: string
  disabled?: boolean
  readOnly?: boolean
  className?: ClassValue
}

interface Layout {
  columns?: 1 | 2 | 3 | 4
  id?: string
  className?: ClassValue
  style?: MiniProgramHostProps['style']
  disabled?: boolean
  readOnly?: boolean
}

interface Single<T> {
  multiple?: false
  value?: T | undefined
  defaultValue?: T
  onChange?: (value: T) => void
  min?: never
  max?: never
}

interface Multiple<T> {
  multiple: true
  value?: readonly T[] | undefined
  defaultValue?: readonly T[]
  onChange?: (values: T[]) => void
  min?: number
  max?: number
}

type Base<T extends RadioValue> = Layout & { options: readonly VSelectorOption<T>[] }
export type VSelectorProps<T extends RadioValue = RadioValue> = Base<T> & (Single<T> | Multiple<T>)

export function VSelector<const List extends readonly VSelectorOption[]>(
  props: Layout & { options: List } & (Single<List[number]['value']> | Multiple<List[number]['value']>),
): ReactElement | null
export function VSelector<T extends RadioValue>(props: VSelectorProps<T>): ReactElement | null
export function VSelector<T extends RadioValue>(props: VSelectorProps<T>) {
  return props.multiple ? <MultipleSelector {...props} /> : <SingleSelector {...props} />
}

function SingleSelector<T extends RadioValue>(props: Base<T> & Single<T>) {
  const { group } = useChoiceOptions(props, false)
  const current = group.state.value.value
  return renderSelector(props, {
    current,
    isChecked: value => current === value,
    canToggle: item => !group.state.disabled.value && !item.disabled && !item.readOnly && item.value !== current,
    toggle(value) {
      if (group.state.value.value === current && group.events.select(value)) { props.onChange?.(value) }
    },
  })
}

const empty: readonly never[] = []

function MultipleSelector<T extends RadioValue>(props: Base<T> & Multiple<T>) {
  const controlled = 'value' in props
  const initial = useMemo(() => props.defaultValue?.slice() ?? empty, [])
  const control = useControllableValue<readonly T[]>(controlled ? props.value ?? empty : undefined, initial)
  const current = control.value.value
  const items = useMemo(() => props.options.map(({ value, disabled, readOnly }) => ({
    value,
    disabled,
    readonly: readOnly,
  })), [props.options])
  const selection = createCheckboxGroupSelection({
    items,
    value: current,
    min: props.min,
    max: props.max,
    disabled: props.disabled,
    readonly: props.readOnly,
  })
  return renderSelector(props, {
    current,
    isChecked: selection.isChecked,
    canToggle: item => selection.canToggle(item.value),
    toggle(value) {
      if (control.value.value !== current) { return }
      const next = selection.toggle(value)
      if (!next) { return }
      control.onUpdate(next)
      props.onChange?.(controlled ? next : next.slice())
    },
  })
}

function renderSelector<T extends RadioValue>(props: VSelectorProps<T>, selection: {
  current: RadioValue | readonly T[] | undefined
  isChecked: (value: T) => boolean
  canToggle: (item: VSelectorOption<T>) => boolean
  toggle: (value: T) => void
}) {
  const { options, columns = 2, id, style, className } = props
  if (!Number.isInteger(columns) || columns < 1 || columns > 4) { throw new RangeError('VSelector columns must be 1, 2, 3 or 4') }
  if (!options.length) { return null }
  const controlled = 'value' in props
  const displayOnly = controlled && !props.onChange
  // Retire stale host taps using only rendered data, never a caller's toJSON projection.
  const context = JSON.stringify([
    id,
    columns,
    controlled,
    !!props.onChange,
    props.disabled,
    props.readOnly,
    props.min,
    props.max,
    Array.isArray(selection.current) ? [...selection.current] : selection.current,
    Array.from(options, ({ value, label, description, disabled, readOnly }) => [value, label, description, disabled, readOnly]),
  ])
  return (
    <View
      key={context}
      {...choiceHostProps(id, style)}
      className={cn('varo-selector', `varo-columns-${columns}`, className)}
      onTap={event => event.stopPropagation()}
    >
      {options.map((item) => {
        const { value, label, description } = item
        if (typeof label !== 'string' || !label.trim()) { throw new TypeError('VSelector requires a non-empty option label') }
        const active = selection.isChecked(value)
        const disabled = displayOnly || !selection.canToggle(item)
        return (
          <Button
            key={`${typeof value}:${value}`}
            className={cn('varo-selector__option', `varo-active-${active}`, disabled && 'varo-disabled-true', item.className)}
            disabled={disabled}
            onTap={disabled ? undefined : () => selection.toggle(value)}
          >
            <Text className="varo-selector__label">{label}</Text>
            {active && <Text className="varo-selector__status">已选</Text>}
            {description && <Text className="varo-selector__description">{description}</Text>}
          </Button>
        )
      })}
    </View>
  )
}
