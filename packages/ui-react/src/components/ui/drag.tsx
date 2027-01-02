// Generated from registry/components/drag/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { DragAxis, DragBounds, DragPosition } from './drag-gesture'
import { cn } from '../../lib/cn'
import { NativeModalView, NativeTouchView } from '../../lib/varo-react-host'
import { mergeStyle } from '../../lib/varo-style'
import { useDragGesture } from './drag-gesture'

export type { DragAxis, DragBounds, DragPosition } from './drag-gesture'

export interface VDragProps {
  axis?: DragAxis
  /** Inclusive limits for the top-left corner, in px relative to the positioned parent. */
  bounds: DragBounds
  children?: ReactNode
  className?: ClassValue
  defaultPosition?: DragPosition
  disabled?: boolean
  id?: string
  onClick?: HostEventHandler
  onPositionChange?: (next: DragPosition) => void
  position?: DragPosition
  snap?: DragAxis | false
  style?: MiniProgramHostProps['style']
}

export function VDrag(props: VDragProps) {
  const { current, dragging, bindings } = useDragGesture(props)
  const Handle = props.disabled ? NativeTouchView : NativeModalView
  return (
    <Handle
      id={props.id}
      className={cn('varo-drag', dragging && 'varo-dragging-true', props.disabled && 'varo-disabled-true', props.className)}
      style={mergeStyle({ transform: `translate3d(${current.x}px, ${current.y}px, 0)` }, props.style)}
      value={{}}
      {...bindings}
    >
      {props.children}
    </Handle>
  )
}
