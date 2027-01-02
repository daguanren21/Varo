// Generated from registry/components/button/react.tsx; edit the Registry source.
import type { PressableSize, PressableVariant } from '@varo-ui/headless'
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { SlotClasses, VariantProps } from '../../lib/variants'
import { ref, usePressableRoot } from '@varo-ui/headless'
import { Button, View } from '@weapp-vite/react'
import { useVaroConfig } from '../../lib/varo-config'
import { createButtonRecipe } from './button.variants'

const buttonRecipe = createButtonRecipe((key, value) => `varo-${key}-${value}`, 'varo-has-block')
type ButtonVariants = VariantProps<typeof buttonRecipe>

export interface VButtonProps {
  block?: boolean
  children?: ReactNode
  className?: ClassValue
  classNames?: Omit<SlotClasses<typeof buttonRecipe>, 'icon'>
  disabled?: boolean
  id?: string
  loading?: boolean
  loadingText?: string
  onClick?: HostEventHandler
  plain?: boolean
  shape?: ButtonVariants['shape']
  size?: PressableSize
  style?: MiniProgramHostProps['style']
  tone?: ButtonVariants['tone']
  variant?: PressableVariant
}

export function VButton(props: VButtonProps) {
  const { defaults: { button }, size, messages } = useVaroConfig()
  const { state, events } = usePressableRoot({
    disabled: ref(props.disabled),
    loading: ref(props.loading),
    size: ref(props.size ?? button?.size ?? size),
    variant: ref(props.plain ? 'outline' : props.variant ?? button?.variant),
  })
  const classes = buttonRecipe({
    block: props.block,
    disabled: state.disabled.value,
    loading: state.loading.value,
    plain: props.plain,
    shape: props.shape ?? button?.shape,
    size: state.size.value,
    tone: props.tone,
    variant: state.variant.value,
  }, props.classNames, props.className)
  const onTap: HostEventHandler = (event) => {
    if (events.click(event)) { props.onClick?.(event) }
  }

  return (
    <Button id={props.id} className={classes.root} style={props.style} disabled={!state.interactive.value} onTap={onTap}>
      {state.loading.value && <View className={classes.loadingIcon} />}
      <View className={classes.label}>
        {state.loading.value ? props.loadingText ?? button?.loadingText ?? `${messages.loading}...` : props.children}
      </View>
    </Button>
  )
}
