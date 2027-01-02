// Generated from registry/components/button/react.tsx; edit the Registry source.
import type { PressableSize, PressableVariant } from '@varo-ui/headless'
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { ref, usePressableRoot } from '@varo-ui/headless'
import { Button, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'

export interface VButtonProps {
  block?: boolean
  children?: ReactNode
  className?: ClassValue
  disabled?: boolean
  id?: string
  loading?: boolean
  loadingText?: string
  onClick?: HostEventHandler
  plain?: boolean
  shape?: 'default' | 'round' | 'square'
  size?: PressableSize
  style?: MiniProgramHostProps['style']
  tone?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'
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
  const classes = cn(
    'varo-button varo-has-block',
    `varo-block-${props.block ?? false}`,
    `varo-disabled-${state.disabled.value}`,
    `varo-loading-${state.loading.value}`,
    `varo-shape-${props.shape ?? button?.shape ?? 'default'}`,
    `varo-size-${state.size.value}`,
    `varo-tone-${props.tone ?? 'primary'}`,
    `varo-variant-${state.variant.value}`,
    props.className,
  )
  const onTap: HostEventHandler = (event) => {
    if (events.click(event)) { props.onClick?.(event) }
  }

  return (
    <Button id={props.id} className={classes} style={props.style} disabled={!state.interactive.value} onTap={onTap}>
      {state.loading.value && <View className="varo-button__loading-icon" />}
      <View className="varo-button__label">
        {state.loading.value ? props.loadingText ?? button?.loadingText ?? `${messages.loading}...` : props.children}
      </View>
    </Button>
  )
}
