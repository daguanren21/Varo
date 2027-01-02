export type CheckboxValue = string | number | boolean

export interface CheckboxGroupItem<T extends CheckboxValue = CheckboxValue> {
  value: T
  disabled?: boolean
  readonly?: boolean
}

export interface CheckboxGroupSelectionOptions<T extends CheckboxValue = CheckboxValue> {
  items: readonly CheckboxGroupItem<T>[]
  value: readonly T[]
  disabled?: boolean
  readonly?: boolean
  min?: number
  max?: number
}

export interface CheckboxGroupSelection<T extends CheckboxValue = CheckboxValue> {
  readonly checked: boolean
  readonly indeterminate: boolean
  readonly canToggleAll: boolean
  readonly isChecked: (value: T) => boolean
  readonly canToggle: (value: T) => boolean
  readonly toggle: (value: T) => T[] | undefined
  readonly toggleAll: (checked?: boolean) => T[] | undefined
  readonly reverse: () => T[] | undefined
}

type BulkAction = boolean | 'reverse'

function validateValue(value: CheckboxValue) {
  if (typeof value !== 'string' && typeof value !== 'boolean' && !Number.isFinite(value)) {
    throw new TypeError('CheckboxGroup values must be strings, finite numbers or booleans.')
  }
}

export function createCheckboxGroupSelection<T extends CheckboxValue>(
  options: CheckboxGroupSelectionOptions<T>,
): CheckboxGroupSelection<T> {
  const { min = 0, max } = options
  if (!Number.isSafeInteger(min) || min < 0 || (max !== undefined && (!Number.isSafeInteger(max) || max < min))) {
    throw new RangeError('CheckboxGroup limits must be non-negative integers with min <= max.')
  }

  const interactive = !options.disabled && !options.readonly
  const selected = new Set<T>()
  for (const value of options.value) {
    validateValue(value)
    selected.add(value)
  }

  const eligible = new Map<T, boolean>()
  let eligibleCount = 0
  let checkedCount = 0
  for (const item of options.items) {
    const { value } = item
    validateValue(value)
    if (eligible.has(value)) {
      throw new Error(`Duplicate CheckboxGroup item value: ${value}`)
    }
    const enabled = !item.disabled && !item.readonly
    eligible.set(value, enabled)
    if (enabled) {
      eligibleCount++
      if (selected.has(value)) {
        checkedCount++
      }
    }
  }

  const checked = eligibleCount > 0 && checkedCount === eligibleCount

  function isChecked(value: T) {
    validateValue(value)
    return selected.has(value)
  }

  function canToggle(value: T) {
    const current = isChecked(value)
    if (!interactive || !eligible.get(value)) {
      return false
    }
    // A single step can bring an out-of-range controlled value closer to the allowed range.
    return current ? selected.size > min : max === undefined || selected.size < max
  }

  function toggle(value: T) {
    if (!canToggle(value)) {
      return undefined
    }
    if (!selected.has(value)) {
      return [...selected, value]
    }
    const next: T[] = []
    for (const key of selected) {
      if (key !== value) {
        next.push(key)
      }
    }
    return next
  }

  function canApplyBulk(action: BulkAction) {
    const added = action === false ? 0 : eligibleCount - checkedCount
    const removed = action === true ? 0 : checkedCount
    const size = selected.size + added - removed
    return interactive && (added > 0 || removed > 0) && size >= min && (max === undefined || size <= max)
  }

  function applyBulk(action: BulkAction) {
    if (!canApplyBulk(action)) {
      return undefined
    }
    const next: T[] = []
    for (const value of selected) {
      if (action === true || !eligible.get(value)) {
        next.push(value)
      }
    }
    if (action !== false) {
      for (const [value, enabled] of eligible) {
        if (enabled && !selected.has(value)) {
          next.push(value)
        }
      }
    }
    return next
  }

  return Object.freeze({
    checked,
    indeterminate: checkedCount > 0 && !checked,
    canToggleAll: canApplyBulk(!checked),
    isChecked,
    canToggle,
    toggle,
    toggleAll(target = !checked) {
      if (typeof target !== 'boolean') { throw new TypeError('CheckboxGroup toggleAll expects a boolean.') }
      return applyBulk(target)
    },
    reverse: () => applyBulk('reverse'),
  })
}
