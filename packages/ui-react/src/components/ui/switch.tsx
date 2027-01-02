// Generated from registry/components/switch/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { Ref } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { ChangeGuardOptions } from '../../lib/varo-primitives'
import { ref, useSwitchRoot } from '@varo-ui/headless'
import { Button, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useCheckedControl } from '../../lib/varo-primitives'

export interface SwitchInstance {
  toggle: (checked?: boolean) => void
}

export interface VSwitchProps extends ChangeGuardOptions<boolean> {
  checked?: boolean
  className?: ClassValue
  defaultChecked?: boolean
  disabled?: boolean
  id?: string
  label?: string
  loading?: boolean
  onChange?: (checked: boolean) => void
  readOnly?: boolean
  ref?: Ref<SwitchInstance>
  size?: 'sm' | 'md' | 'lg'
  style?: MiniProgramHostProps['style']
}

export function VSwitch(props: VSwitchProps) {
  const control = useCheckedControl(props)
  const { attrs, events, state } = useSwitchRoot({
    checked: control.value,
    onCheckedChange: control.onUpdate,
    disabled: ref(props.disabled),
    loading: ref(props.loading),
    readonly: ref(props.readOnly),
  })
  const classes = cn(
    'varo-switch',
    props.label && 'varo-switch--labeled',
    `varo-state-${attrs.root['data-state']}`,
    `varo-size-${props.size ?? 'md'}`,
    `varo-interactive-${state.interactive.value}`,
    `varo-loading-${state.loading.value}`,
    `varo-readonly-${state.readonly.value}`,
    props.className,
  )

  return (
    <Button
      key={`${state.interactive.value}:${props.label ?? ''}`}
      id={props.id}
      className={classes}
      style={props.style}
      disabled={!state.interactive.value}
      onTap={events.toggle}
    >
      {props.label && <Text className="varo-switch__label">{props.label}</Text>}
      <View className="varo-switch__track">
        <View className="varo-switch__thumb">
          {state.loading.value && <View className="varo-switch__spinner" />}
        </View>
      </View>
    </Button>
  )
}
