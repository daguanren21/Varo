// Generated from registry/utils/selection/react.ts; edit the Registry source.
import type { RadioValue } from '@varo-ui/headless'
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from './cn'
import { ref, useRadioGroup } from '@varo-ui/headless'
import { useMemo } from 'react'
import { useControllableValue } from './varo-primitives'

export interface ChoiceOption<T extends RadioValue = RadioValue> {
  className?: ClassValue
  disabled?: boolean
  label: ReactNode
  readOnly?: boolean
  value: T
}

export interface ChoiceOptions<T extends RadioValue> {
  defaultValue?: T
  disabled?: boolean
  options: readonly (T | ChoiceOption<T>)[]
  readOnly?: boolean
  value?: T | undefined
}

// Inferring a single T from a heterogeneous array can narrow to its first
// element. Infer the list first so callbacks receive the complete value union.
export type ChoiceList = ChoiceOptions<RadioValue>['options']
type ChoiceValue<Item> = Item extends ChoiceOption<infer T> ? T : Extract<Item, RadioValue>
export type ChoiceListValue<List extends ChoiceList> = ChoiceValue<List[number]>

// Native optional fields must be omitted rather than set to undefined.
export function choiceHostProps(id: string | undefined, style: MiniProgramHostProps['style']) {
  if (id === undefined) { return style === undefined ? undefined : { style } }
  return style === undefined ? { id } : { id, style }
}

function assertValue(value: RadioValue) {
  if (typeof value !== 'string' && typeof value !== 'boolean' && !Number.isFinite(value)) {
    throw new TypeError('Choice values must be strings, finite numbers or booleans')
  }
}

function normalize<T extends RadioValue>(options: ChoiceOptions<T>['options']) {
  const values = new Set<RadioValue>()
  let first: T | undefined
  const items = options.map((option): ChoiceOption<T> => {
    const item: ChoiceOption<T> = typeof option === 'object' && option !== null
      ? option
      : { value: option, label: String(option) }
    assertValue(item.value)
    if (values.has(item.value)) { throw new Error(`Duplicate choice value: ${item.value}`) }
    values.add(item.value)
    if (first === undefined && !item.disabled && !item.readOnly) { first = item.value }
    return item
  })
  return { items, values, first }
}

export function useChoiceGroup(
  props: Omit<ChoiceOptions<RadioValue>, 'options'>,
  onChange?: (value: RadioValue) => void,
  fallback?: { first: RadioValue | undefined, values: ReadonlySet<RadioValue> },
) {
  // Explicit undefined clears a controlled field. It must not reveal local state.
  const controlled = 'value' in props
  const local = useControllableValue<RadioValue | undefined>(undefined, props.defaultValue ?? fallback?.first)
  const value = controlled ? ref(props.value) : local.value
  if (value.value !== undefined) { assertValue(value.value) }
  if (!controlled && fallback?.first !== undefined && (value.value === undefined || !fallback.values.has(value.value))) {
    local.onUpdate(fallback.first)
  }
  return useRadioGroup({
    value,
    disabled: ref(props.disabled || props.readOnly),
    onValueChange(next) {
      if (!controlled) { local.onUpdate(next) }
      if (next !== undefined) { onChange?.(next) }
    },
  })
}

export function useChoiceOptions<T extends RadioValue>(props: ChoiceOptions<T>, selectFirst: boolean) {
  const options = useMemo(() => normalize(props.options), [props.options])
  const group = useChoiceGroup(props, undefined, selectFirst ? options : undefined)
  return { items: options.items, group }
}
