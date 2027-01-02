import type { CheckboxValue } from '../src/checkbox'
import { describe, expect, it } from 'vitest'
import { createCheckboxGroupSelection } from '../src/checkbox'

const items = [{ value: 'a' }, { value: 'b' }, { value: 'c' }]

describe('checkbox group selection', () => {
  it('keeps falsy keys distinct and counts repeated selections once', () => {
    const group = createCheckboxGroupSelection<CheckboxValue>({
      items: [{ value: 0 }, { value: '0' }, { value: false }, { value: '' }],
      value: [false, 0, false, 0],
      max: 4,
    })

    expect(group.isChecked(0)).toBe(true)
    expect(group.isChecked('0')).toBe(false)
    expect(group.isChecked(false)).toBe(true)
    expect(group.isChecked('')).toBe(false)
    expect(group.checked).toBe(false)
    expect(group.indeterminate).toBe(true)
    expect(group.toggle(0)).toEqual([false])
    expect(group.toggle('')).toEqual([false, 0, ''])
    expect(group.canToggleAll).toBe(true)
    expect(group.toggleAll()).toEqual([false, 0, '0', ''])
    expect(group.reverse()).toEqual(['0', ''])
  })

  it('retains locked and off-screen selections in owner order and appends in item order', () => {
    const group = createCheckboxGroupSelection({
      items: [
        ...items,
        { value: 'disabled', disabled: true },
        { value: 'readonly', readonly: true },
        { value: 'locked', disabled: true },
      ],
      value: ['readonly', 'b', 'hidden', 'disabled', 'b'],
    })

    expect(group.isChecked('hidden')).toBe(true)
    expect(group.isChecked('locked')).toBe(false)
    for (const key of ['disabled', 'readonly', 'hidden', 'locked']) {
      expect(group.canToggle(key)).toBe(false)
      expect(group.toggle(key)).toBeUndefined()
    }
    expect(group.toggle('c')).toEqual(['readonly', 'b', 'hidden', 'disabled', 'c'])
    expect(group.toggleAll(true)).toEqual(['readonly', 'b', 'hidden', 'disabled', 'a', 'c'])
    expect(group.toggleAll(false)).toEqual(['readonly', 'hidden', 'disabled'])
    expect(group.reverse()).toEqual(['readonly', 'hidden', 'disabled', 'a', 'c'])
  })

  it('derives the default bulk action from eligible items and refuses no-ops', () => {
    const options = { items: [...items, { value: 'locked', readonly: true }] }
    const all = createCheckboxGroupSelection({ ...options, value: ['a', 'c', 'b'] })
    expect(all.checked).toBe(true)
    expect(all.indeterminate).toBe(false)
    expect(all.canToggleAll).toBe(true)
    expect(all.toggleAll()).toEqual([])
    expect(all.toggleAll(true)).toBeUndefined()

    const none = createCheckboxGroupSelection({ ...options, value: ['locked', 'locked'] })
    expect(none.checked).toBe(false)
    expect(none.indeterminate).toBe(false)
    expect(none.toggleAll(false)).toBeUndefined()
    expect(none.toggleAll()).toEqual(['locked', 'a', 'b', 'c'])
  })

  it('has no bulk action without eligible items', () => {
    for (const options of [[], [{ value: 'a', disabled: true }, { value: 'b', readonly: true }]]) {
      const group = createCheckboxGroupSelection({ items: options, value: ['a', 'b'] })
      expect(group.checked).toBe(false)
      expect(group.indeterminate).toBe(false)
      expect(group.canToggleAll).toBe(false)
      expect(group.toggleAll()).toBeUndefined()
      expect(group.reverse()).toBeUndefined()
    }
  })

  it.each([{ disabled: true }, { readonly: true }])('blocks every edit under a group lock %o', (lock) => {
    const group = createCheckboxGroupSelection({ ...lock, items, value: ['a'] })
    expect(group.indeterminate).toBe(true)
    expect(group.canToggleAll).toBe(false)
    expect(group.canToggle('a')).toBe(false)
    expect(group.toggle('a')).toBeUndefined()
    expect(group.toggle('b')).toBeUndefined()
    expect(group.toggleAll(true)).toBeUndefined()
    expect(group.toggleAll(false)).toBeUndefined()
    expect(group.reverse()).toBeUndefined()
  })

  it('counts hidden and disabled selections toward both limits and rejects partial bulk actions', () => {
    const group = createCheckboxGroupSelection({
      items: [...items, { value: 'locked', disabled: true }],
      value: ['hidden', 'a', 'locked'],
      min: 3,
      max: 4,
    })
    expect(group.canToggle('a')).toBe(false)
    expect(group.toggle('a')).toBeUndefined()
    expect(group.canToggle('b')).toBe(true)
    expect(group.toggle('b')).toEqual(['hidden', 'a', 'locked', 'b'])
    expect(group.canToggleAll).toBe(false)
    expect(group.toggleAll()).toBeUndefined()
    expect(group.toggleAll(false)).toBeUndefined()
    expect(group.reverse()).toEqual(['hidden', 'locked', 'b', 'c'])
  })

  it('allows a same-size reverse at both limits but not a reverse beyond either limit', () => {
    const fixed = createCheckboxGroupSelection({ items: items.slice(0, 2), value: ['a'], min: 1, max: 1 })
    expect(fixed.canToggle('b')).toBe(false)
    expect(fixed.toggle('b')).toBeUndefined()
    expect(fixed.reverse()).toEqual(['b'])
    expect(createCheckboxGroupSelection({ items, value: ['a'], max: 1 }).reverse()).toBeUndefined()
    expect(createCheckboxGroupSelection({ items, value: ['a', 'b'], min: 2 }).reverse()).toBeUndefined()
  })

  it('permits single steps toward the allowed range without relaxing bulk limits', () => {
    const below = createCheckboxGroupSelection({ items, value: ['a'], min: 3 })
    expect(below.toggle('a')).toBeUndefined()
    expect(below.canToggle('b')).toBe(true)
    expect(below.toggle('b')).toEqual(['a', 'b'])
    expect(below.reverse()).toBeUndefined()
    expect(below.toggleAll()).toEqual(['a', 'b', 'c'])

    const above = createCheckboxGroupSelection({ items, value: ['a', 'b'], max: 0 })
    expect(above.toggle('c')).toBeUndefined()
    expect(above.canToggle('a')).toBe(true)
    expect(above.toggle('a')).toEqual(['b'])
    expect(above.reverse()).toBeUndefined()
    expect(above.toggleAll(false)).toEqual([])

    const empty = createCheckboxGroupSelection({ items, value: [], max: 0 })
    expect(empty.toggle('a')).toBeUndefined()
    expect(empty.canToggleAll).toBe(false)
    expect(empty.toggleAll()).toBeUndefined()
  })

  it('isolates the snapshot from later input and result mutations', () => {
    const item = { value: 'b', disabled: false }
    const value = ['a', 'a']
    const group = createCheckboxGroupSelection({ items: [{ value: 'a' }, item], value })
    group.toggle('b')?.pop()
    group.toggleAll()?.push('hidden')
    group.reverse()?.splice(0)
    expect(value).toEqual(['a', 'a'])

    value.push('b')
    item.disabled = true
    expect(group.isChecked('b')).toBe(false)
    expect(group.toggle('b')).toEqual(['a', 'b'])
    expect(group.toggleAll()).toEqual(['a', 'b'])
    expect(group.reverse()).toEqual(['b'])
  })

  it('does not turn an accidental event argument into an inversion', () => {
    const group = createCheckboxGroupSelection({ items, value: ['a'] })
    // @ts-expect-error Runtime consumers can pass a tap event instead of a boolean.
    expect(() => group.toggleAll({ type: 'tap' })).toThrow(TypeError)
    expect(group.toggleAll()).toEqual(['a', 'b', 'c'])
  })

  it('rejects duplicate item keys even when locked', () => {
    expect(() => createCheckboxGroupSelection({
      items: [{ value: 0, disabled: true }, { value: 0 }],
      value: [],
    })).toThrow(/duplicate/i)
  })

  it.each([Number.NaN, Infinity, -Infinity])('rejects non-finite keys (%s)', (value) => {
    expect(() => createCheckboxGroupSelection({ items: [{ value }], value: [] })).toThrow(TypeError)
    expect(() => createCheckboxGroupSelection({ items: [], value: [value] })).toThrow(TypeError)
    const group = createCheckboxGroupSelection<number>({ items: [], value: [] })
    expect(() => group.toggle(value)).toThrow(TypeError)
  })

  it('rejects non-primitive values from untyped callers', () => {
    // @ts-expect-error Invalid item key at runtime.
    expect(() => createCheckboxGroupSelection({ items: [{ value: {} }], value: [] })).toThrow(TypeError)
    // @ts-expect-error Invalid selected key at runtime.
    expect(() => createCheckboxGroupSelection({ items: [], value: [null] })).toThrow(TypeError)
  })

  it.each([
    { min: -1 },
    { max: -1 },
    { min: 0.5 },
    { max: 1.5 },
    { min: Number.NaN },
    { max: Infinity },
    { min: Number.MAX_SAFE_INTEGER + 1 },
    { max: Number.MAX_SAFE_INTEGER + 1 },
    { min: 2, max: 1 },
  ])('rejects invalid limits %o', (limits) => {
    expect(() => createCheckboxGroupSelection({ items, value: [], ...limits })).toThrow(RangeError)
  })
})
