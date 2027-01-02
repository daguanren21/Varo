// Generated from registry/utils/variants/variants.ts; edit the Registry source.
import type { ClassValue } from './cn'
import { cn } from './cn'

const hasOwn = Object.prototype.hasOwnProperty

type SlotMap<S extends string> = Partial<Record<S, ClassValue>>
type Style<S extends string> = string | SlotMap<S>
type Axes<S extends string> = Record<string, Record<string, Style<S>>>
// Generic constraints alone allow extra keys beside valid slots in an inline map.
type CheckedStyle<S extends string, T> = T extends string ? T : T & Record<Exclude<keyof T, S>, never>
type CheckedAxes<S extends string, V> = {
  [K in keyof V]: { [P in keyof V[K]]: CheckedStyle<S, V[K][P]> }
}
type Choice<Key> = Key extends 'true' | 'false' ? boolean : Key
type Selection<V> = { -readonly [K in keyof V]?: Choice<keyof V[K] & (string | number)> }
type Conditions<V> = { [K in keyof V]?: Selection<V>[K] | readonly NonNullable<Selection<V>[K]>[] }

export interface Recipe<S extends string, Props> {
  (props?: Props, classNames?: SlotMap<S>, className?: ClassValue): Record<S, string>
}

export type VariantProps<R> = R extends Recipe<infer _Slots, infer Props> ? Props : never
export type SlotClasses<R> = R extends Recipe<infer Slots, infer _Props> ? SlotMap<Slots> : never

export interface RecipeConfig<S extends string, V extends Axes<S>> {
  slots: Record<S, ClassValue> & { root: ClassValue }
  variants: V & CheckedAxes<NoInfer<S>, NoInfer<V>>
  defaultVariants?: Selection<NoInfer<V>>
  compoundVariants?: readonly {
    when: Conditions<NoInfer<V>>
    classes: Style<NoInfer<S>>
  }[]
}

/** Strings target root. Slot maps only affect the named parts. */
export function createRecipe<const S extends string, const V extends Axes<NoInfer<S>>>(
  config: RecipeConfig<S, V>,
): Recipe<S, Selection<V>> {
  const { slots, variants, defaultVariants } = config
  const axes = Object.keys(variants)
  const base: Record<string, string> = Object.create(null)
  for (const name of Object.keys(slots) as S[]) { base[name] = cn(slots[name]) }
  const compounds = config.compoundVariants?.map(({ when, classes }) => ({ tests: Object.entries(when), classes }))

  function value(props: Selection<V> | undefined, axis: string) {
    const selected = props && hasOwn.call(props, axis) ? props[axis] : undefined
    return selected ?? (defaultVariants && hasOwn.call(defaultVariants, axis) ? defaultVariants[axis] : undefined)
  }

  function matches(props: Selection<V> | undefined, tests: [string, unknown][]) {
    for (const [axis, expected] of tests) {
      const actual = value(props, axis)
      if (Array.isArray(expected) ? !expected.includes(actual) : expected !== actual) { return false }
    }
    return true
  }

  function apply(result: Record<string, string>, style: Style<S>) {
    if (typeof style === 'string') {
      if (style) { result.root = cn(result.root, style) }
      return
    }
    for (const name in style) {
      if (hasOwn.call(style, name) && hasOwn.call(result, name)) { result[name] = cn(result[name], style[name]) }
    }
  }

  return (props, classNames, className) => {
    const result = { ...base }
    for (const axis of axes) {
      const selected = value(props, axis)
      if (selected == null) { continue }
      const choices = variants[axis]
      const key = String(selected)
      if (hasOwn.call(choices, key)) { apply(result, choices[key]) }
    }
    if (compounds) {
      for (const { tests, classes } of compounds) {
        if (matches(props, tests)) { apply(result, classes) }
      }
    }
    if (classNames) { apply(result, classNames) }
    if (className) { result.root = cn(result.root, className) }
    return result as Record<S, string>
  }
}
