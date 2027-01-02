// Generated from registry/components/short-password/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { ref, useInputOtpRoot } from '@varo-ui/headless'
import { Button, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'
import { VNumberKeyboard } from './number-keyboard'

export interface VShortPasswordProps {
  className?: ClassValue
  closeText?: string
  defaultValue?: string
  defaultVisible?: boolean
  deleteText?: string
  disabled?: boolean
  id?: string
  length?: number
  onChange?: (value: string) => void
  onComplete?: (value: string) => void
  onVisibleChange?: (visible: boolean) => void
  readOnly?: boolean
  style?: MiniProgramHostProps['style']
  value?: string
  visible?: boolean
}

export function VShortPassword(props: VShortPasswordProps) {
  const visibility = useControllableValue(props.visible, props.defaultVisible ?? false, props.onVisibleChange)
  const control = useControllableValue(props.value, props.defaultValue ?? '', props.onChange)
  const { events, state } = useInputOtpRoot({
    value: control.value,
    length: ref(props.length),
    pattern: ref(/\d/),
    disabled: ref(props.disabled),
    readonly: ref(props.readOnly),
    onValueChange: control.onUpdate,
    onComplete: props.onComplete,
  })
  const length = state.length.value
  const filled = state.activeIndex.value
  const interactive = state.interactive.value
  const classes = cn(
    'varo-short-password',
    `varo-disabled-${state.disabled.value}`,
    `varo-readonly-${state.readonly.value}`,
    `varo-open-${visibility.value.value && interactive}`,
    props.className,
  )

  function open() {
    if (interactive && !visibility.value.value) { visibility.onUpdate(true) }
  }

  function input(key: string) {
    if (state.activeIndex.value < length) { events.input(state.value.value + key) }
  }

  function remove() {
    const count = state.activeIndex.value
    if (count > 0) { events.input(state.value.value.slice(0, count - 1)) }
  }

  return (
    <View id={props.id} className={classes} style={props.style}>
      <Button className="varo-short-password__cells" disabled={!interactive} onTap={open}>
        {Array.from({ length }, (_, index) => (
          <View key={index} className="varo-short-password__cell">
            {index < filled && <View className="varo-short-password__dot" />}
          </View>
        ))}
      </Button>
      <VNumberKeyboard
        closeText={props.closeText}
        deleteText={props.deleteText}
        visible={visibility.value.value}
        disabled={!interactive}
        onVisibleChange={visibility.onUpdate}
        onInput={input}
        onDelete={remove}
      />
    </View>
  )
}
