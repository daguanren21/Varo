// Generated from registry/components/drawer/react.tsx; edit the Registry source.
import type { DialogOpenChangeDetails, DrawerPlacement } from '@varo-ui/headless'
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { ref, useDrawerRoot } from '@varo-ui/headless'
import { Button, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'
import { cssValue } from '../../lib/varo-style'

export interface VDrawerProps {
  children?: ReactNode
  className?: ClassValue
  closeable?: boolean
  closeIcon?: ReactNode
  closeOnClickOverlay?: boolean
  defaultOpen?: boolean
  disabled?: boolean
  id?: string
  onClickOverlay?: () => void
  onClose?: () => void
  onOpenChange?: (open: boolean, details: DialogOpenChangeDetails) => void
  open?: boolean
  overlay?: boolean
  placement?: DrawerPlacement
  round?: boolean
  safeAreaInsetBottom?: boolean
  style?: MiniProgramHostProps['style']
  zIndex?: number | string
}

export function VDrawer(props: VDrawerProps) {
  const open = useControllableValue(props.open, props.defaultOpen ?? false)
  const drawer = useDrawerRoot({
    id: props.id,
    closeOnOverlayClick: ref(props.closeOnClickOverlay),
    disabled: ref(props.disabled),
    open: open.value,
    placement: ref(props.placement),
    onOpenChange(next, details) {
      props.onOpenChange?.(next, details)
      if (details.canceled) { return }
      open.onUpdate(next)
      if (!next) { props.onClose?.() }
    },
  })
  if (!drawer.state.open.value) { return null }

  const placement = `varo-placement-${drawer.state.placement.value}`
  const zIndex = typeof props.zIndex === 'string' ? cssValue(props.zIndex) || undefined : props.zIndex
  const layer = Number(zIndex)
  return (
    <View id={props.id} className={cn('varo-drawer varo-state-open', placement, props.className)} style={props.style}>
      {props.overlay !== false && (
        <View
          className="varo-drawer__overlay"
          style={zIndex == null ? undefined : { zIndex }}
          onTap={(event) => {
            event.stopPropagation()
            props.onClickOverlay?.()
            drawer.events.onOverlayClick()
          }}
        />
      )}
      <View
        className={cn(
          'varo-drawer__content varo-state-open',
          placement,
          props.closeable && 'varo-closeable-true',
          props.round && 'varo-round-true',
          props.safeAreaInsetBottom && 'varo-safe-area-inset-bottom-true',
        )}
        style={zIndex == null ? undefined : { zIndex: Number.isFinite(layer) ? layer + 1 : zIndex }}
        onTap={event => event.stopPropagation()}
      >
        {props.children}
        {props.closeable && (
          <Button
            className={cn('varo-drawer__close', props.closeIcon == null && 'varo-drawer__close--icon')}
            disabled={drawer.state.disabled.value}
            onTap={(event) => {
              event.stopPropagation()
              drawer.events.close()
            }}
          >
            {props.closeIcon}
          </Button>
        )}
      </View>
    </View>
  )
}
