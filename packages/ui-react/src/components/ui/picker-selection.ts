// Generated from registry/components/picker/react-selection.ts; edit the Registry source.
import type { PickerColumn, PickerConfirmation, PickerOption, VPickerProps } from './picker'

export type PickerSelection = PickerOption['value'] | readonly (PickerOption['value'] | undefined)[]

export function sameValues(left?: PickerSelection, right?: PickerSelection) {
  return left === right || (Array.isArray(left) && Array.isArray(right)
    && left.length === right.length && left.every((value, index) => value === right[index]))
}

function isMultiColumn(columns: VPickerProps['columns']): columns is readonly PickerColumn[] {
  return Array.isArray(columns[0])
}

export function resolvePicker(source: VPickerProps['columns'], value?: PickerSelection) {
  const columns = isMultiColumn(source) ? source : [source]
  const requested = Array.isArray(value) ? value : [value]
  const selected = columns.map((column, index) =>
    column.find(option => !option.disabled && option.value === requested[index]) ?? column.find(option => !option.disabled),
  )
  return { columns, selected }
}

export function pickerConfirmation(selected: (PickerOption | undefined)[]): PickerConfirmation | undefined {
  if (!selected.every((option): option is PickerOption => option !== undefined)) { return }
  return selected.length === 1
    ? { option: selected[0], value: selected[0].value }
    : { option: selected.slice(), value: selected.map(option => option.value) }
}
