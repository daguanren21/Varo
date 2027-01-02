// Generated from registry/components/picker/react-field.ts; edit the Registry source.
import type { PickerConfirmation, PickerDraftChange, VPickerProps } from './picker'
import { useLayoutEffect, useState } from 'react'
import { useControllableValue } from '../../lib/varo-primitives'

export interface PickerFieldProps extends Pick<VPickerProps, 'cancelText' | 'className' | 'confirmText' | 'defaultVisible' | 'disabled' | 'id' | 'onCancel' | 'onVisibleChange' | 'style' | 'title' | 'visible'> {
  defaultValue?: string
  onChange?: (value: string) => void
  onConfirm?: (value: string) => void
  onDraftChange?: (value: string) => void
  placeholder?: string
  readOnly?: boolean
  value?: string
}

export function usePickerField(
  props: PickerFieldProps,
  resolve: (value: string) => string | undefined,
  format: (value: PickerDraftChange['value']) => string | undefined,
) {
  const committed = useControllableValue(props.value, props.defaultValue ?? '', props.onChange)
  const visibility = useControllableValue(props.visible, props.defaultVisible ?? false, props.onVisibleChange)
  const [edit, setEdit] = useState<{ base: string, value: string }>()
  const value = committed.value.value
  const visible = visibility.value.value
  const inactive = Boolean(props.disabled || props.readOnly)
  const editing = visible && edit && edit.base === value
  const draft = visible ? resolve(editing ? edit.value : value) : undefined

  // A replaced value or closed panel discards the edit. Changed bounds may narrow it.
  useLayoutEffect(() => {
    if (!edit || (editing && edit.value === draft)) { return }
    setEdit(editing && draft !== undefined ? { base: value, value: draft } : undefined)
  }, [draft, edit, editing, value])

  function open() {
    if (!inactive && !visibility.value.value) { visibility.onUpdate(true) }
  }

  function close() {
    if (!visibility.value.value) { return }
    setEdit(undefined)
    visibility.onUpdate(false)
  }

  function changeDraft(payload: PickerDraftChange) {
    if (inactive || !visibility.value.value) { return }
    const selection = format(payload.value)
    if (selection === undefined) { return }
    const next = resolve(selection)
    if (next === undefined || next === draft) { return }
    setEdit({ base: value, value: next })
    props.onDraftChange?.(next)
  }

  function confirm(payload: PickerConfirmation) {
    if (inactive || !visibility.value.value || draft === undefined) { return }
    // Only the complete, currently allowed candidate can be committed.
    if (format(payload.value) !== draft) { return }
    if (draft !== committed.value.value) { committed.onUpdate(draft) }
    props.onConfirm?.(draft)
  }

  function clear(onClear?: () => void) {
    if (inactive || !committed.value.value) { return }
    committed.onUpdate('')
    props.onDraftChange?.('')
    onClear?.()
    close()
  }

  const picker = {
    cancelText: props.cancelText ?? 'Cancel',
    confirmDisabled: draft === undefined,
    confirmText: props.confirmText ?? 'Confirm',
    disabled: inactive,
    onCancel: props.onCancel,
    onConfirm: confirm,
    onDraftChange: changeDraft,
    onVisibleChange: close,
    title: props.title,
    visible,
  }
  return { clear, draft, inactive, open, picker, value, visible }
}
