// Generated from registry/components/overlay/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { ref, useOverlayRoot } from '@varo-ui/headless'
import { View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'
import { mergeStyle } from '../../lib/varo-style'

export interface VOverlayProps {
  children?: ReactNode
  className?: ClassValue
  closeOnClickOverlay?: boolean
  defaultVisible?: boolean
  disabled?: boolean
  id?: string
  onClick?: HostEventHandler
  onClose?: () => void
  onVisibleChange?: (visible: boolean) => void
  style?: MiniProgramHostProps['style']
  visible?: boolean
  zIndex?: number
}

export function VOverlay(props: VOverlayProps) {
  const control = useControllableValue(props.visible, props.defaultVisible ?? false, props.onVisibleChange)
  const overlay = useOverlayRoot({
    visible: control.value,
    disabled: ref(props.disabled),
    closeOnClickOverlay: ref(props.closeOnClickOverlay),
    onVisibleChange: control.onUpdate,
    onClose: props.onClose,
  })
  if (!overlay.state.visible.value) { return null }

  const onTap: HostEventHandler = (event) => {
    event.stopPropagation()
    if (event.target !== event.currentTarget || overlay.state.disabled.value) { return }
    props.onClick?.(event)
    overlay.events.onOverlayClick()
  }
  const style = props.zIndex == null ? props.style : mergeStyle({ 'z-index': String(props.zIndex) }, props.style)
  return (
    <View id={props.id} className={cn('varo-overlay', props.className)} style={style} onTap={onTap}>
      {props.children}
    </View>
  )
}
