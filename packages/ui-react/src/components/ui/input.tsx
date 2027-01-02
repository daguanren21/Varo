// Generated from registry/components/input/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import type { TextFieldOptions } from '../../lib/varo-primitives'
import type { KeyboardOptions, NativeFields } from '../../lib/varo-react-host'
import { Button, Input, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useTextField } from '../../lib/varo-primitives'
import { keyboardFields, NativeTextInput } from '../../lib/varo-react-host'

export interface VInputProps extends TextFieldOptions, KeyboardOptions {
  align?: 'left' | 'center' | 'right'
  ariaLabel?: string
  autoFocus?: boolean
  className?: ClassValue
  clearable?: boolean
  confirmType?: NativeFields['text-input']['confirmType']
  focus?: boolean
  id?: string
  label?: string
  password?: boolean
  placeholder?: string
  showWordLimit?: boolean
  size?: 'sm' | 'md' | 'lg'
  style?: MiniProgramHostProps['style']
  type?: MiniProgramHostProps['type']
}

export function VInput(props: VInputProps) {
  // Keep the stock dynamic input for basic editing. A masked field must
  // never degrade to plain text when the native extension isn't installed.
  const extended = props.type === 'password' || props.password != null || props.maxLength != null
    || props.confirmType != null || props.ariaLabel != null || props.autoFocus != null || props.focus != null
    || props.adjustPosition != null || props.confirmHold != null || props.cursorSpacing != null || props.holdKeyboard != null
  const { input, state, focused, clear, length, maxLength } = useTextField(props, extended ? 'text-input' : 'input')
  const { messages, size, defaults } = useVaroConfig()
  const canClear = (props.clearable ?? defaults.input?.clearable) && !input.disabled && length > 0
  const classes = cn(
    'varo-input',
    `varo-size-${props.size ?? defaults.input?.size ?? size ?? 'md'}`,
    `varo-invalid-${state.invalid.value}`,
    `varo-disabled-${state.disabled.value}`,
    `varo-readonly-${state.readonly.value}`,
    `varo-focused-${focused}`,
    canClear && 'varo-clearable-true',
    props.label && 'varo-has-label',
    props.className,
  )
  const control = cn('varo-input__control', props.align && `varo-align-${props.align}`)
  return (
    <View className={classes} style={props.style}>
      {props.label && <Text className="varo-input__label">{props.label}</Text>}
      <View className="varo-input__body" key={input.disabled ? 'locked' : 'editable'}>
        {extended
          ? (
              <NativeTextInput
                id={props.id}
                className={control}
                value={{
                  text: input.value,
                  type: props.type === 'password' ? 'text' : props.type ?? 'text',
                  password: props.type === 'password' || props.password === true,
                  disabled: input.disabled,
                  focus: !input.disabled && Boolean(props.focus),
                  autoFocus: !input.disabled && Boolean(props.autoFocus),
                  ariaLabel: props.ariaLabel ?? props.label ?? props.placeholder ?? '',
                  placeholder: props.placeholder ?? '',
                  ...keyboardFields(props),
                  confirmType: props.confirmType ?? 'done',
                  maxLength,
                }}
                onInput={input.onInput}
                onChange={input.onChange}
                onFocus={input.onFocus}
                onBlur={input.onBlur}
                onConfirm={input.onConfirm}
                onKeyboardHeightChange={input.onKeyboardHeightChange}
              />
            )
          : (
              <Input {...input} id={props.id} className={control} type={props.type ?? 'text'} placeholder={props.placeholder} />
            )}
      </View>
      {canClear && <Button className="varo-input__clear" onTap={clear}>{messages.clear}</Button>}
      {props.showWordLimit && <Text className="varo-input__word-limit">{maxLength < 0 ? String(length) : `${length}/${maxLength}`}</Text>}
      {props.errorMessage && <Text className="varo-input__error">{props.errorMessage}</Text>}
    </View>
  )
}
