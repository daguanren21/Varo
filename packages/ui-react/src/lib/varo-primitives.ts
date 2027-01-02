// Generated from registry/utils/primitives/react.ts; edit the Registry source.
import type { FieldRootState, NumberFieldRootState, Ref } from '@varo-ui/headless'
import type { HostEventHandler } from '@weapp-vite/react'
import type { Ref as ReactRef } from 'react'
import { ref, useFieldRoot } from '@varo-ui/headless'
import { useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'

export interface ControllableValue<T> {
  value: Ref<T>
  onUpdate: (next: T) => void
}

export function useControllableValue<T>(
  value: T | undefined,
  defaultValue: T,
  onChange?: (next: T) => void,
): ControllableValue<T> {
  const [local, setLocal] = useState(() => defaultValue)
  const current = ref(value ?? local)

  function onUpdate(next: T) {
    if (value == null) {
      // Consecutive events in the same render must see the last accepted update.
      current.value = next
      setLocal(() => next)
    }
    onChange?.(next)
  }

  return { value: current, onUpdate }
}

export interface ChangeGuardOptions<T> {
  beforeChange?: (next: T, current: T) => boolean | Promise<boolean>
  onReject?: (next: T, error?: unknown) => void
}

export function useChangeGuard<T>(
  current: () => T,
  onChange: (next: T) => void,
  options?: ChangeGuardOptions<T>,
  locked = false,
) {
  const context = { current, onChange, beforeChange: options?.beforeChange, onReject: options?.onReject }
  const live = useRef<typeof context | null>(null)
  const pending = useRef<{ next: T, from: T } | null>(null)

  useLayoutEffect(() => {
    live.current = locked ? null : context
    if (pending.current && (locked || !context.beforeChange || !Object.is(pending.current.from, current()))) {
      pending.current = null
    }
  })
  useLayoutEffect(() => () => {
    live.current = null
    pending.current = null
  }, [])

  return useMemo(() => {
    function cancel() {
      pending.current = null
    }

    function request(next: T) {
      const active = live.current
      if (!active) { return }
      const from = active.current()
      // An explicit return to the accepted value withdraws any older proposal.
      if (Object.is(next, from)) { cancel(); return }
      if (!active.beforeChange) { active.onChange(next); return }
      if (pending.current && Object.is(next, pending.current.next) && Object.is(from, pending.current.from)) { return }

      const proposal = { next, from }
      pending.current = proposal
      function settle(approved: boolean, error?: unknown) {
        if (pending.current !== proposal) { return }
        pending.current = null
        const latest = live.current
        if (!latest || !Object.is(from, latest.current())) { return }
        if (approved) { latest.onChange(next) }
        else { latest.onReject?.(next, error) }
      }

      let result: boolean | Promise<boolean>
      try { result = active.beforeChange(next, from) }
      catch (error) { settle(false, error); return }
      if (typeof result === 'boolean') { settle(result) }
      else { void result.then(approved => settle(approved), error => settle(false, error)) }
    }

    return { request, cancel }
  }, [])
}

interface CheckedControlProps extends ChangeGuardOptions<boolean> {
  checked?: boolean
  defaultChecked?: boolean
  disabled?: boolean
  loading?: boolean
  onChange?: (checked: boolean) => void
  readOnly?: boolean
  ref?: ReactRef<{ toggle: (checked?: boolean) => void }>
}

export function useCheckedControl(props: CheckedControlProps): ControllableValue<boolean> {
  const control = useControllableValue(props.checked, props.defaultChecked ?? false, props.onChange)
  const locked = props.disabled || props.readOnly || props.loading
  const { request, cancel } = useChangeGuard(() => control.value.value, control.onUpdate, props, locked)
  const latest = useRef(control.value)
  useLayoutEffect(() => { latest.current = control.value })
  // The same boolean can belong to a different owner after a controlled handoff.
  useLayoutEffect(() => cancel, [cancel, props.checked === undefined])
  useImperativeHandle(props.ref, () => ({
    toggle(checked?: boolean) { request(checked ?? !latest.current.value) },
  }), [request])
  return { value: control.value, onUpdate: request }
}

export interface NativeInputBinding {
  disabled: boolean
  onChange: HostEventHandler
  onInput: HostEventHandler
  value: string
}

export function useNativeInput(
  state: FieldRootState | NumberFieldRootState,
  input: (text: string) => void,
  normalize?: (text: string) => string,
): NativeInputBinding {
  const [draft, setDraft] = useState<string>()
  const lastInput = useRef<{ raw?: string | undefined, normalized?: string | undefined, sid?: unknown }>({})

  // WeChat edits first. If the root normalizes or rejects an edit, publish the
  // native text once so the renderer sends the canonical value back even when
  // it hasn't changed since the previous render.
  useLayoutEffect(() => {
    if (draft !== undefined) { setDraft(undefined) }
  }, [draft])

  const onInput: HostEventHandler = ({ detail, nativeEvent, type }) => {
    const raw = detail.value
    if (!state.interactive.value || (typeof raw !== 'string' && typeof raw !== 'number')) { return }
    const text = String(raw)
    const sid = nativeEvent.currentTarget?.dataset?.sid
    const previous = lastInput.current
    // Native change may echo the raw draft or the normalized write-back.
    // A replacement host with a new SID starts an independent editing session.
    const echo = type === 'change' && previous.sid === sid
      && (previous.raw === text || previous.normalized === text)
    if (type === 'change') {
      previous.raw = undefined
      previous.normalized = undefined
    }
    if (!echo) {
      const normalized = normalize ? normalize(text) : text
      if (type === 'input') {
        previous.raw = text
        previous.normalized = normalized
        previous.sid = sid
      }
      input(normalized)
    }
    const value = state.value.value
    if (text === String(value)) { return }
    // Keep an equivalent decimal draft (e.g. 1.0 while entering 1.05) until change.
    if (type === 'input' && typeof value === 'number' && text.includes('.') && Number(text) === value) { return }
    setDraft(text)
  }

  return {
    disabled: !state.interactive.value,
    onChange: onInput,
    onInput,
    value: draft ?? String(state.value.value),
  }
}

export interface TextFieldOptions {
  defaultValue?: string
  disabled?: boolean
  invalid?: boolean
  errorMessage?: string
  maxLength?: number | string
  onBlur?: HostEventHandler
  onChange?: (value: string) => void
  onClear?: HostEventHandler
  onConfirm?: HostEventHandler
  onFocus?: HostEventHandler
  onInput?: HostEventHandler
  onKeyboardHeightChange?: HostEventHandler
  readOnly?: boolean
  value?: string
}

export interface TextFieldBinding {
  state: FieldRootState
  focused: boolean
  maxLength: number
  length: number
  clear: HostEventHandler
  input: NativeInputBinding & {
    onBlur: HostEventHandler
    onConfirm?: HostEventHandler | undefined
    onFocus: HostEventHandler
    onKeyboardHeightChange?: HostEventHandler | undefined
  }
}

function limitText(text: string, maxLength: number) {
  if (maxLength < 0 || text.length < maxLength) { return text }
  // Match the native UTF-16 count without keeping half a surrogate pair.
  const last = text.charCodeAt(maxLength - 1)
  return text.slice(0, last >= 0xD800 && last <= 0xDBFF ? maxLength - 1 : maxLength)
}

export function useTextField(props: TextFieldOptions, host = 'input'): TextFieldBinding {
  const control = useControllableValue(props.value, props.defaultValue ?? '', props.onChange)
  const { state, events } = useFieldRoot({
    value: control.value,
    onValueChange: control.onUpdate,
    disabled: ref(props.disabled),
    invalid: ref(props.invalid ?? Boolean(props.errorMessage)),
    readonly: ref(props.readOnly),
  })
  const limit = Number(props.maxLength)
  const maxLength = props.maxLength !== '' && Number.isFinite(limit) && limit >= 0 ? Math.trunc(limit) : -1
  const [focusOwner, setFocusOwner] = useState<string>()
  let accepted = false
  const binding = useNativeInput(state, (text) => {
    accepted = events.input(text)
  }, maxLength < 0 ? undefined : text => limitText(text, maxLength))
  const focused = !binding.disabled && focusOwner === host
  if (focusOwner !== undefined && !focused) { setFocusOwner(undefined) }
  return {
    state,
    focused,
    maxLength,
    length: state.value.value.length,
    clear(event) {
      event.stopPropagation()
      if (events.clear()) { props.onClear?.(event) }
    },
    input: {
      ...binding,
      onInput(event) {
        accepted = false
        binding.onInput(event)
        if (accepted) { props.onInput?.(event) }
      },
      onFocus(event) {
        if (binding.disabled) { return }
        setFocusOwner(host)
        props.onFocus?.(event)
      },
      onBlur(event) {
        if (binding.disabled) { return }
        setFocusOwner(undefined)
        props.onBlur?.(event)
      },
      onConfirm: binding.disabled ? undefined : props.onConfirm,
      onKeyboardHeightChange: binding.disabled ? undefined : props.onKeyboardHeightChange,
    },
  }
}
