// Generated from registry/components/number-keyboard/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Button, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'

export interface VNumberKeyboardProps {
  className?: ClassValue
  closeText?: string
  defaultVisible?: boolean
  deleteText?: string
  disabled?: boolean
  extraKey?: string
  id?: string
  onClose?: () => void
  onDelete?: () => void
  onInput?: (key: string) => void
  onVisibleChange?: (visible: boolean) => void
  style?: MiniProgramHostProps['style']
  visible?: boolean
}

const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9']

export function VNumberKeyboard(props: VNumberKeyboardProps) {
  const visibility = useControllableValue(props.visible, props.defaultVisible ?? false, props.onVisibleChange)
  if (!visibility.value.value) { return null }

  const label = props.extraKey?.trim()
  const extra = label && !/^\d$/.test(label) ? label : undefined
  const classes = cn('varo-number-keyboard varo-number-keyboard__keys', props.disabled && 'varo-disabled-true', props.className)

  function renderKey(key: string) {
    return (
      <Button
        key={key}
        className={cn('varo-number-keyboard__key', key === '0' && !extra && 'varo-number-keyboard__key--wide')}
        disabled={props.disabled}
        onTap={props.disabled ? undefined : () => props.onInput?.(key)}
      >
        {key}
      </Button>
    )
  }

  function close() {
    if (props.disabled || !visibility.value.value) { return }
    visibility.onUpdate(false)
    props.onClose?.()
  }

  return (
    <View id={props.id} className={classes} style={props.style}>
      {digits.map(renderKey)}
      {extra && renderKey(extra)}
      {renderKey('0')}
      <Button
        className="varo-number-keyboard__delete"
        disabled={props.disabled}
        onTap={props.disabled ? undefined : () => props.onDelete?.()}
      >
        {props.deleteText ?? 'Delete'}
      </Button>
      <Button className="varo-number-keyboard__close" disabled={props.disabled} onTap={close}>
        {props.closeText ?? 'Done'}
      </Button>
    </View>
  )
}
