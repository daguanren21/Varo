// Generated from registry/components/dialog/react.tsx; edit the Registry source.
import type { DialogOpenChangeDetails, UseDialogRootResult } from '@varo-ui/headless'
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { ref, useDialogRoot } from '@varo-ui/headless'
import { Button, View } from '@weapp-vite/react'
import { createContext, useContext, useId } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'

export interface VDialogRootProps {
  children?: ReactNode
  className?: ClassValue
  defaultOpen?: boolean
  disabled?: boolean
  id?: string
  onClose?: () => void
  onOpenChange?: (open: boolean, details: DialogOpenChangeDetails) => void
  open?: boolean
  style?: MiniProgramHostProps['style']
}

export interface VDialogTriggerProps {
  children?: ReactNode
  className?: ClassValue
  disabled?: boolean
  id?: string
  onClick?: HostEventHandler
  style?: MiniProgramHostProps['style']
}

export interface VDialogOverlayProps {
  children?: ReactNode
  className?: ClassValue
  id?: string
  onClick?: HostEventHandler
  style?: MiniProgramHostProps['style']
}

export interface VDialogContentProps {
  children?: ReactNode
  className?: ClassValue
  id?: string
  style?: MiniProgramHostProps['style']
}

export interface VDialogCloseProps {
  children?: ReactNode
  className?: ClassValue
  disabled?: boolean
  id?: string
  onClick?: HostEventHandler
  style?: MiniProgramHostProps['style']
}

const DialogContext = createContext<UseDialogRootResult | null>(null)

function useDialogContext() {
  const dialog = useContext(DialogContext)
  if (!dialog) { throw new Error('Dialog parts must be used inside VDialogRoot') }
  return dialog
}

export function VDialogRoot(props: VDialogRootProps) {
  const rootId = useId()
  const open = useControllableValue(props.open, props.defaultOpen ?? false)
  const dialog = useDialogRoot({
    id: props.id ?? rootId,
    disabled: ref(props.disabled),
    open: open.value,
    onOpenChange(next, details) {
      props.onOpenChange?.(next, details)
      if (details.canceled) { return }
      open.onUpdate(next)
      if (!next) { props.onClose?.() }
    },
  })

  return (
    <DialogContext value={dialog}>
      <View id={props.id} className={cn('varo-dialog', props.className)} style={props.style}>
        {props.children}
      </View>
    </DialogContext>
  )
}

export function VDialogTrigger(props: VDialogTriggerProps) {
  const dialog = useDialogContext()
  const disabled = dialog.state.disabled.value || props.disabled
  const onTap: HostEventHandler = (event) => {
    if (disabled) { return }
    props.onClick?.(event)
    dialog.events.toggle()
  }
  return (
    <Button
      id={props.id ?? String(dialog.attrs.trigger.id)}
      className={cn('varo-dialog__trigger', `varo-state-${dialog.attrs.trigger['data-state']}`, props.className)}
      disabled={disabled}
      style={props.style}
      onTap={onTap}
    >
      {props.children}
    </Button>
  )
}

export function VDialogOverlay(props: VDialogOverlayProps) {
  const dialog = useDialogContext()
  if (!dialog.state.open.value) { return null }
  const onTap: HostEventHandler = (event) => {
    event.stopPropagation()
    if (event.target !== event.currentTarget) { return }
    props.onClick?.(event)
    dialog.events.onOverlayClick()
  }
  return (
    <View id={props.id} className={cn('varo-dialog__overlay varo-state-open', props.className)} style={props.style} onTap={onTap}>
      {props.children}
    </View>
  )
}

export function VDialogContent(props: VDialogContentProps) {
  const dialog = useDialogContext()
  if (!dialog.state.open.value) { return null }
  return (
    <View
      id={props.id ?? String(dialog.attrs.content.id)}
      className={cn('varo-dialog__content varo-state-open', props.className)}
      style={props.style}
      onTap={event => event.stopPropagation()}
    >
      {props.children}
    </View>
  )
}

export function VDialogClose(props: VDialogCloseProps) {
  const dialog = useDialogContext()
  const disabled = dialog.state.disabled.value || props.disabled
  const onTap: HostEventHandler = (event) => {
    event.stopPropagation()
    if (disabled) { return }
    props.onClick?.(event)
    dialog.events.close()
  }
  return (
    <Button
      id={props.id}
      className={cn('varo-dialog__close', `varo-state-${dialog.attrs.content['data-state']}`, props.className)}
      disabled={disabled}
      style={props.style}
      onTap={onTap}
    >
      {props.children}
    </Button>
  )
}
