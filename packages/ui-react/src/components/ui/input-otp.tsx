// Generated from registry/components/input-otp/react.tsx; edit the Registry source.
import type { InputOtpPattern } from '@varo-ui/headless'
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { ref, useInputOtpRoot } from '@varo-ui/headless'
import { Input, Text, View } from '@weapp-vite/react'
import { Fragment } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue, useNativeInput } from '../../lib/varo-primitives'

export interface VInputOtpProps {
  className?: ClassValue
  defaultValue?: string
  disabled?: boolean
  id?: string
  invalid?: boolean
  length?: number
  mask?: boolean
  onChange?: (value: string) => void
  onComplete?: (value: string) => void
  pattern?: InputOtpPattern
  readOnly?: boolean
  separator?: string
  size?: 'sm' | 'md' | 'lg'
  style?: MiniProgramHostProps['style']
  value?: string
}

const digits = /\d/

export function VInputOtp(props: VInputOtpProps) {
  const control = useControllableValue(props.value, props.defaultValue ?? '', props.onChange)
  const { state, events } = useInputOtpRoot({
    value: control.value,
    disabled: ref(props.disabled),
    readonly: ref(props.readOnly),
    invalid: ref(props.invalid),
    length: ref(props.length),
    pattern: ref(props.pattern ?? digits),
    onValueChange: control.onUpdate,
    onComplete: props.onComplete,
  })
  const binding = useNativeInput(state, events.input)
  const characters = Array.from(state.value.value)
  const length = state.length.value
  const classes = cn(
    'varo-input-otp',
    `varo-size-${props.size ?? 'md'}`,
    state.disabled.value && 'varo-disabled-true',
    state.readonly.value && 'varo-readonly-true',
    state.invalid.value && 'varo-invalid-true',
    state.complete.value && 'varo-complete-true',
    props.className,
  )

  return (
    <View className={classes} style={props.style}>
      <Input key={binding.disabled ? 'locked' : 'editable'} {...binding} id={props.id} className="varo-input-otp__input" type="text" />
      <View className="varo-input-otp__cells">
        {Array.from({ length }, (_, index) => {
          const character = characters[index]
          return (
            <Fragment key={index}>
              {index > 0 && props.separator && <Text className="varo-input-otp__separator">{props.separator}</Text>}
              <View className={cn(
                'varo-input-otp__cell',
                character && 'varo-filled-true',
                character && props.mask && 'varo-input-otp__cell--masked',
                state.interactive.value && index === characters.length && 'varo-active-true',
              )}
              >
                {!props.mask && character}
              </View>
            </Fragment>
          )
        })}
      </View>
    </View>
  )
}
