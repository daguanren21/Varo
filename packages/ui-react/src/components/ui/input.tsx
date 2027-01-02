// Generated from registry/components/input/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import type { SlotClasses, VariantProps } from '../../lib/variants'
import type { TextFieldOptions } from '../../lib/varo-primitives'
import type { KeyboardOptions, NativeFields } from '../../lib/varo-react-host'
import { Button, Input, Text, View } from '@weapp-vite/react'
import { useVaroConfig } from '../../lib/varo-config'
import { useTextField } from '../../lib/varo-primitives'
import { keyboardFields, NativeTextInput } from '../../lib/varo-react-host'
import { createInputRecipe } from './input.variants'

const inputRecipe = createInputRecipe((key, value) => key === 'align' ? { control: `varo-align-${value}` } : `varo-${key}-${value}`)
type InputVariants = VariantProps<typeof inputRecipe>

export interface VInputProps extends TextFieldOptions, KeyboardOptions {
  align?: InputVariants['align']
  ariaLabel?: string
  autoFocus?: boolean
  className?: ClassValue
  classNames?: Omit<SlotClasses<typeof inputRecipe>, 'prefix' | 'suffix'>
  clearable?: boolean
  confirmType?: NativeFields['text-input']['confirmType']
  focus?: boolean
  id?: string
  label?: string
  password?: boolean
  placeholder?: string
  showWordLimit?: boolean
  size?: InputVariants['size']
  style?: MiniProgramHostProps['style']
  type?: MiniProgramHostProps['type']
  variant?: InputVariants['variant']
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
  const classes = inputRecipe({
    size: props.size ?? defaults.input?.size ?? size,
    variant: props.variant,
    align: props.align,
    invalid: state.invalid.value,
    disabled: state.disabled.value,
    readonly: state.readonly.value,
    focused,
    clearable: canClear,
  }, props.classNames, props.label ? ['varo-has-label', props.className] : props.className)
  return (
    <View className={classes.root} style={props.style}>
      {props.label && <Text className={classes.label}>{props.label}</Text>}
      <View className={classes.body} key={input.disabled ? 'locked' : 'editable'}>
        {extended
          ? (
              <NativeTextInput
                id={props.id}
                className={classes.control}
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
              <Input {...input} id={props.id} className={classes.control} type={props.type ?? 'text'} placeholder={props.placeholder} />
            )}
      </View>
      {canClear && <Button className={classes.clear} onTap={clear}>{messages.clear}</Button>}
      {props.showWordLimit && <Text className={classes.wordLimit}>{maxLength < 0 ? String(length) : `${length}/${maxLength}`}</Text>}
      {props.errorMessage && <Text className={classes.error}>{props.errorMessage}</Text>}
    </View>
  )
}
