// Generated from registry/components/textarea/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import type { TextFieldOptions } from '../../lib/varo-primitives'
import type { KeyboardOptions, NativeFields } from '../../lib/varo-react-host'
import { Button, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useTextField } from '../../lib/varo-primitives'
import { keyboardFields, NativeTextarea } from '../../lib/varo-react-host'

export interface VTextareaProps extends TextFieldOptions, KeyboardOptions {
  ariaLabel?: string
  autoHeight?: boolean
  className?: ClassValue
  clearable?: boolean
  confirmType?: NativeFields['textarea']['confirmType']
  focus?: boolean
  id?: string
  label?: string
  onLineChange?: HostEventHandler
  placeholder?: string
  rows?: number | string
  showWordLimit?: boolean
  style?: MiniProgramHostProps['style']
}

export function VTextarea(props: VTextareaProps) {
  const { messages } = useVaroConfig()
  const { state, focused, length, maxLength, clear, input: binding } = useTextField(props, 'textarea')
  const rows = Math.trunc(Number(props.rows))
  const autoHeight = props.autoHeight ?? false
  const classes = cn(
    'varo-textarea',
    `varo-invalid-${state.invalid.value}`,
    `varo-disabled-${state.disabled.value}`,
    `varo-readonly-${state.readonly.value}`,
    `varo-focused-${focused}`,
    props.className,
  )

  return (
    <View className={classes} style={props.style}>
      {props.label && <Text className="varo-textarea__label">{props.label}</Text>}
      <View className="varo-textarea__body">
        <NativeTextarea
          key={binding.disabled ? 'locked' : 'editable'}
          id={props.id}
          className="varo-textarea__control"
          style={autoHeight ? undefined : { height: (Number.isFinite(rows) && rows > 0 ? rows : 3) * 22 }}
          value={{
            text: binding.value,
            ...keyboardFields(props),
            confirmType: props.confirmType ?? 'return',
            placeholder: props.placeholder ?? '',
            disabled: binding.disabled,
            maxLength,
            autoHeight,
            focus: !binding.disabled && Boolean(props.focus),
            ariaLabel: props.ariaLabel ?? props.label ?? props.placeholder ?? '',
          }}
          onInput={binding.onInput}
          onChange={binding.onChange}
          onFocus={binding.onFocus}
          onBlur={binding.onBlur}
          onConfirm={binding.onConfirm}
          onKeyboardHeightChange={binding.onKeyboardHeightChange}
          onLineChange={binding.disabled ? undefined : props.onLineChange}
        />
        {props.clearable && !binding.disabled && length > 0 && (
          <Button className="varo-textarea__clear" onTap={clear}>{messages.clear}</Button>
        )}
        {props.showWordLimit && (
          <Text className="varo-textarea__word-limit">{maxLength < 0 ? String(length) : `${length}/${maxLength}`}</Text>
        )}
      </View>
      {props.errorMessage && <Text className="varo-textarea__error">{props.errorMessage}</Text>}
    </View>
  )
}
