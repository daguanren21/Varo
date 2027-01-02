// Generated from registry/components/popover/react.tsx; edit the Registry source.
import type { UsePopoverRootResult } from '@varo-ui/headless'
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { ref, usePopoverRoot } from '@varo-ui/headless'
import { Button, View } from '@weapp-vite/react'
import { createContext, useContext } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'

export type PopoverAlign = 'start' | 'center' | 'end'
export type PopoverSide = 'top' | 'right' | 'bottom' | 'left'

interface PopoverPartProps {
  children?: ReactNode
  className?: ClassValue
  id?: string
  style?: MiniProgramHostProps['style']
}

export interface VPopoverRootProps extends PopoverPartProps {
  defaultOpen?: boolean
  disabled?: boolean
  onOpenChange?: (open: boolean) => void
  open?: boolean
}

export interface VPopoverTriggerProps extends PopoverPartProps {
  disabled?: boolean
  onClick?: HostEventHandler
}

export interface VPopoverContentProps extends PopoverPartProps {
  align?: PopoverAlign
  side?: PopoverSide
}

export interface VPopoverCloseProps extends PopoverPartProps {
  disabled?: boolean
  onClick?: HostEventHandler
}

const PopoverContext = createContext<UsePopoverRootResult | null>(null)

function usePopoverContext() {
  const popover = useContext(PopoverContext)
  if (!popover) { throw new Error('Popover parts must be used inside VPopoverRoot') }
  return popover
}

export function VPopoverRoot(props: VPopoverRootProps) {
  const open = useControllableValue(props.open, props.defaultOpen ?? false, props.onOpenChange)
  const popover = usePopoverRoot({
    disabled: ref(props.disabled),
    open: open.value,
    onOpenChange: open.onUpdate,
  })
  return (
    <PopoverContext value={popover}>
      <View id={props.id} className={cn('varo-popover', props.className)} style={props.style}>
        {props.children}
      </View>
    </PopoverContext>
  )
}

export function VPopoverTrigger(props: VPopoverTriggerProps) {
  const popover = usePopoverContext()
  const disabled = popover.state.disabled.value || props.disabled
  return (
    <Button
      id={props.id}
      className={cn('varo-popover__trigger', `varo-state-${popover.attrs.trigger['data-state']}`, disabled && 'varo-disabled-true', props.className)}
      disabled={disabled}
      style={props.style}
      onTap={(event) => {
        event.stopPropagation()
        if (disabled) { return }
        props.onClick?.(event)
        popover.events.toggle()
      }}
    >
      {props.children}
    </Button>
  )
}

export function VPopoverContent(props: VPopoverContentProps) {
  const popover = usePopoverContext()
  if (!popover.state.open.value) { return null }
  return (
    <>
      <View
        className={cn('varo-popover__backdrop', popover.state.disabled.value && 'varo-disabled-true')}
        onTap={(event) => {
          event.stopPropagation()
          popover.events.onInteractOutside()
        }}
      />
      <View
        id={props.id}
        className={cn('varo-popover__content varo-state-open', `varo-side-${props.side ?? 'bottom'}`, `varo-align-${props.align ?? 'center'}`, props.className)}
        style={props.style}
        onTap={event => event.stopPropagation()}
      >
        {props.children}
      </View>
    </>
  )
}

export function VPopoverClose(props: VPopoverCloseProps) {
  const popover = usePopoverContext()
  const disabled = popover.state.disabled.value || props.disabled
  return (
    <Button
      id={props.id}
      className={cn('varo-popover__close', `varo-state-${popover.attrs.close['data-state']}`, disabled && 'varo-disabled-true', props.className)}
      disabled={disabled}
      style={props.style}
      onTap={(event) => {
        event.stopPropagation()
        if (disabled) { return }
        props.onClick?.(event)
        popover.events.close()
      }}
    >
      {props.children ?? '关闭'}
    </Button>
  )
}
