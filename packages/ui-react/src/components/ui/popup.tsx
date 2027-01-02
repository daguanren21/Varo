// Generated from registry/components/popup/react.tsx; edit the Registry source.
import type { PopupCloseIconPosition, PopupPosition } from '@varo-ui/headless'
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode, Ref } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { ChangeGuardOptions } from '../../lib/varo-primitives'
import { ref, usePopupRoot } from '@varo-ui/headless'
import { Button, View } from '@weapp-vite/react'
import { useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { cn } from '../../lib/cn'
import { useChangeGuard, useControllableValue } from '../../lib/varo-primitives'
import { VOverlay } from './overlay'

export interface PopupInstance {
  open: () => void
  close: () => void
  toggle: () => void
}

export interface VPopupProps extends ChangeGuardOptions<boolean> {
  children?: ReactNode
  className?: ClassValue
  closeable?: boolean
  closeIcon?: ReactNode
  closeIconPosition?: PopupCloseIconPosition
  closeOnClickOverlay?: boolean
  defaultVisible?: boolean
  destroyOnClose?: boolean
  disabled?: boolean
  id?: string
  onClickOverlay?: HostEventHandler
  onClose?: () => void
  onVisibleChange?: (visible: boolean) => void
  overlay?: boolean
  position?: PopupPosition
  ref?: Ref<PopupInstance>
  round?: boolean
  safeAreaInsetBottom?: boolean
  style?: MiniProgramHostProps['style']
  visible?: boolean
  zIndex?: number
}

export function VPopup(props: VPopupProps) {
  const control = useControllableValue(props.visible, props.defaultVisible ?? false, props.onVisibleChange)
  const { request, cancel } = useChangeGuard(() => control.value.value, (next) => {
    control.onUpdate(next)
    if (!next) { props.onClose?.() }
  }, props, props.disabled)
  useLayoutEffect(() => cancel, [cancel, props.visible === undefined, props.closeOnClickOverlay])
  const popup = usePopupRoot({
    visible: control.value,
    disabled: ref(props.disabled),
    closeOnClickOverlay: ref(props.closeOnClickOverlay),
    onVisibleChange: request,
  })
  const latest = useRef(control.value)
  useLayoutEffect(() => { latest.current = control.value })
  useImperativeHandle(props.ref, () => ({
    open: () => request(true),
    close: () => request(false),
    toggle: () => request(!latest.current.value),
  }), [request])
  const visible = popup.state.visible.value
  if (!visible && props.destroyOnClose !== false) { return null }
  const closePosition = props.closeIconPosition ?? 'top-right'

  return (
    <View id={props.id} className={cn('varo-popup', props.className)} style={props.style} hidden={!visible}>
      {visible && props.overlay !== false && (
        <VOverlay
          className="varo-popup__overlay"
          visible
          zIndex={props.zIndex}
          disabled={props.disabled}
          closeOnClickOverlay={false}
          onClick={(event) => {
            props.onClickOverlay?.(event)
            popup.events.onOverlayClick()
          }}
        />
      )}
      <View
        className={cn(
          'varo-popup__content',
          `varo-position-${props.position ?? 'bottom'}`,
          props.round && 'varo-round-true',
          props.closeable && (closePosition.endsWith('left') ? 'varo-close-left' : 'varo-close-right'),
          props.safeAreaInsetBottom && 'varo-safe-area-inset-bottom-true',
        )}
        style={props.zIndex == null ? undefined : { zIndex: props.zIndex + 1 }}
        onTap={event => event.stopPropagation()}
      >
        {props.children}
        {visible && props.closeable && (
          <Button
            className={cn('varo-popup__close', `varo-position-${closePosition}`, props.closeIcon == null && 'varo-popup__close--default')}
            disabled={props.disabled}
            onTap={popup.events.close}
          >
            {props.closeIcon}
          </Button>
        )}
      </View>
    </View>
  )
}
