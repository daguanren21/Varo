// Generated from registry/components/switch/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { Ref } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { SlotClasses, VariantProps } from '../../lib/variants'
import type { ChangeGuardOptions } from '../../lib/varo-primitives'
import { ref, useSwitchRoot } from '@varo-ui/headless'
import { Button, Text, View } from '@weapp-vite/react'
import { useCheckedControl } from '../../lib/varo-primitives'
import { switchRecipe } from './switch.variants'

export interface SwitchInstance {
  toggle: (checked?: boolean) => void
}

export interface VSwitchProps extends ChangeGuardOptions<boolean>, Pick<VariantProps<typeof switchRecipe>, 'size' | 'tone'> {
  checked?: boolean
  className?: ClassValue
  classNames?: SlotClasses<typeof switchRecipe>
  defaultChecked?: boolean
  disabled?: boolean
  id?: string
  label?: string
  loading?: boolean
  onChange?: (checked: boolean) => void
  readOnly?: boolean
  ref?: Ref<SwitchInstance>
  style?: MiniProgramHostProps['style']
}

export function VSwitch(props: VSwitchProps) {
  const control = useCheckedControl(props)
  const { events, state } = useSwitchRoot({
    checked: control.value,
    onCheckedChange: control.onUpdate,
    disabled: ref(props.disabled),
    loading: ref(props.loading),
    readonly: ref(props.readOnly),
  })
  const classes = switchRecipe({
    size: props.size,
    tone: props.tone,
    checked: state.checked.value,
    disabled: state.disabled.value,
    loading: state.loading.value,
    readonly: state.readonly.value,
    interactive: state.interactive.value,
    labeled: Boolean(props.label),
  }, props.classNames, props.className)

  return (
    <Button
      key={`${state.interactive.value}:${props.label ?? ''}`}
      id={props.id}
      className={classes.root}
      style={props.style}
      disabled={!state.interactive.value}
      onTap={events.toggle}
    >
      {props.label && <Text className={classes.label}>{props.label}</Text>}
      <View className={classes.track}>
        <View className={classes.thumb}>
          {state.loading.value && <View className={classes.spinner} />}
        </View>
      </View>
    </Button>
  )
}
