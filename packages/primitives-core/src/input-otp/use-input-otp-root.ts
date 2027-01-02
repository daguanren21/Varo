import type { Ref } from '@varo/shared'
import type { InputOtpPattern, InputOtpRootOptions, UseInputOtpRootResult } from './types'
import { resolveReactiveRuntime } from '@varo/shared'
import { useControllableState } from '../use-controllable-state'

function normalizeLength(value: number | undefined) {
  if (value == null || !Number.isFinite(value)) {
    return 6
  }

  return Math.max(1, Math.trunc(value))
}

function normalizeValue(value: string, length: number, pattern: InputOtpPattern | undefined) {
  // Only stateful expressions need a private cursor for per-character tests.
  const expression = pattern instanceof RegExp && !pattern.global && !pattern.sticky
    ? pattern
    : pattern && new RegExp(pattern)
  let text = ''
  let count = 0
  for (const character of value) {
    if (expression) {
      if (expression.global || expression.sticky) { expression.lastIndex = 0 }
      if (!expression.test(character)) { continue }
    }
    text += character
    count++
    if (count === length) { break }
  }
  return { text, count }
}

export function useInputOtpRoot(options: InputOtpRootOptions = {}): UseInputOtpRootResult {
  const runtime = resolveReactiveRuntime(options.runtime)
  const length = runtime.computed(() => normalizeLength(options.length?.value)) as Ref<number>
  const inputMode = runtime.computed(() => options.inputMode?.value ?? 'numeric')
  const disabled = runtime.computed(() => options.disabled?.value ?? false) as Ref<boolean>
  const invalid = runtime.computed(() => options.invalid?.value ?? false) as Ref<boolean>
  const readonly = runtime.computed(() => options.readonly?.value ?? false) as Ref<boolean>
  const interactive = runtime.computed(() => !disabled.value && !readonly.value) as Ref<boolean>
  const valueState = useControllableState({
    controlled: options.valueControlled,
    runtime,
    defaultValue: options.defaultValue ?? '',
    value: options.value,
    onUpdate: options.onValueChange,
  })
  const focused = runtime.ref(false)
  // A controlled snapshot or a new length/pattern can change the visible code
  // without an input event. Project it without writing back to the caller.
  const current = runtime.computed(() => normalizeValue(valueState.current.value ?? '', length.value, options.pattern?.value))
  const activeIndex = runtime.computed(() => current.value.count)
  const complete = runtime.computed(() => activeIndex.value === length.value)

  function setValue(value: string) {
    if (!interactive.value) {
      return false
    }

    const limit = length.value
    const next = normalizeValue(value, limit, options.pattern?.value)
    if (next.text === current.value.text) {
      return false
    }

    valueState.current.value = next.text
    if (next.count === limit) {
      options.onComplete?.(next.text)
    }
    return true
  }

  return {
    state: {
      value: runtime.computed({ get: () => current.value.text, set: setValue }),
      length,
      activeIndex,
      complete,
      disabled,
      invalid,
      interactive,
      readonly,
      focused,
    },
    attrs: {
      root: {
        'role': 'group',
        get 'aria-disabled'() {
          return disabled.value || undefined
        },
        get 'aria-invalid'() {
          return invalid.value || undefined
        },
        get 'aria-readonly'() {
          return readonly.value || undefined
        },
        get 'data-complete'() {
          return String(complete.value)
        },
        get 'data-disabled'() {
          return String(disabled.value)
        },
        get 'data-focused'() {
          return String(focused.value)
        },
        get 'data-invalid'() {
          return String(invalid.value)
        },
        get 'data-length'() {
          return String(length.value)
        },
        get 'data-readonly'() {
          return String(readonly.value)
        },
        get 'data-state'() {
          if (disabled.value) {
            return 'disabled'
          }
          if (invalid.value) {
            return 'invalid'
          }
          if (complete.value) {
            return 'complete'
          }
          return 'incomplete'
        },
      },
      input: {
        'autocomplete': 'one-time-code',
        get 'aria-label'() {
          return options.accessibleLabel?.value ?? 'One-time password'
        },
        get 'disabled'() {
          return disabled.value || undefined
        },
        get 'inputmode'() {
          return inputMode.value
        },
        get 'readonly'() {
          return readonly.value || undefined
        },
        get 'spellcheck'() {
          return false
        },
      },
    },
    events: {
      input: setValue,
      clear: () => setValue(''),
      focus: () => {
        focused.value = true
      },
      blur: () => {
        focused.value = false
      },
    },
    api: {
      setValue,
    },
  }
}
