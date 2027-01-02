import type { SlotClasses, VariantProps } from '../src/lib/variants'
import { describe, expect, expectTypeOf, it } from 'vitest'
import { createRecipe } from '../src/lib/variants'

const action = createRecipe({
  slots: { root: 'flex px-2', label: 'text-sm', icon: 'size-4' },
  variants: {
    tone: { primary: 'bg-blue-800', quiet: 'bg-blue-100', danger: 'bg-red-800' },
    size: { sm: 'px-1', md: 'px-3', lg: { root: 'px-5', label: 'text-lg' } },
    disabled: { true: { root: 'opacity-50', icon: 'hidden' }, false: 'active' },
    level: { 0: 'shadow-none', 1: 'shadow-sm' },
  },
  defaultVariants: { tone: 'primary', size: 'md', disabled: true, level: 1 },
  compoundVariants: [
    { when: { tone: ['primary', 'danger'], disabled: false }, classes: { icon: 'text-white', label: 'font-semibold' } },
    { when: { tone: 'primary', size: 'lg', level: 0 }, classes: { root: 'px-6', label: 'font-bold' } },
  ],
})

describe('editable slot recipes', () => {
  it('infers only declared choices and slot names, including boolean and numeric choices', () => {
    expectTypeOf<VariantProps<typeof action>>().toEqualTypeOf<{
      tone?: 'primary' | 'quiet' | 'danger'
      size?: 'sm' | 'md' | 'lg'
      disabled?: boolean
      level?: 0 | 1
    }>()
    expectTypeOf<keyof SlotClasses<typeof action>>().toEqualTypeOf<'root' | 'label' | 'icon'>()
    expectTypeOf(action()).toEqualTypeOf<Record<'root' | 'label' | 'icon', string>>()
    // @ts-expect-error A valid root does not allow a misspelled sibling slot.
    createRecipe({ slots: { root: '', label: '' }, variants: { tone: { primary: { root: 'btn', lable: 'ink' } } } })
  })

  it('matches resolved defaults, not truthiness, and applies all matching compounds in order', () => {
    const result = action({ disabled: false, level: 0, size: 'lg', tone: undefined })
    expect(result).toEqual({ root: 'flex bg-blue-800 active shadow-none px-6', label: 'text-lg font-bold', icon: 'size-4 text-white' })
    expect(action({ tone: 'quiet', disabled: false }).icon).toBe('size-4')
    expect(action({ tone: 'danger', disabled: false }).label).toBe('text-sm font-semibold')
    expect(action({ disabled: undefined }).icon).toBe('size-4 hidden')
  })

  it('merges nested ClassValue overrides per slot, leaves the root caller last and never retains old overrides', () => {
    const result = action({ disabled: false, size: 'lg', level: 0 }, {
      root: ['px-8', { 'border-2': true }],
      label: ['text-base', { 'font-normal': true, 'italic': false }],
    }, 'px-10')
    expect(result.root).toContain('border-2 px-10')
    expect(result.root).not.toMatch(/px-[2568]\b/)
    expect(result.label).toBe('text-base font-normal')
    expect(result.icon).toBe('size-4 text-white')
    result.icon = 'edited'
    expect(action()).toEqual({ root: 'flex bg-blue-800 px-3 opacity-50 shadow-sm', label: 'text-sm', icon: 'size-4 hidden' })
  })

  it('does not turn inherited keys into classes or mutate the available parts', () => {
    const inherited = Object.create({ label: 'hidden' })
    inherited.root = 'custom'
    const fields = createRecipe({ slots: { root: 'field', label: 'hint' }, variants: { tone: { gray: 'muted' } } })
    expect(fields(JSON.parse('{"tone":"constructor"}'), inherited)).toEqual({ root: 'field custom', label: 'hint' })
    expect(fields(Object.create({ tone: 'gray' }))).toEqual({ root: 'field', label: 'hint' })
  })
})
