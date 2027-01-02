// Generated from registry/components/swipe-cell/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { View } from '@weapp-vite/react'
import { useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'
import { NativeTouchView } from '../../lib/varo-react-host'

type OpenSide = 'left' | 'right'
type Side = OpenSide | null
type ActionSlot = ReactNode | ((actions: { close: () => void }) => ReactNode)

export interface VSwipeCellProps {
  children?: ReactNode | ((actions: { close: () => void, open: (side: OpenSide) => void }) => ReactNode)
  className?: ClassValue
  defaultValue?: Side
  disabled?: boolean
  id?: string
  left?: ActionSlot
  leftWidth?: number
  onChange?: (value: Side) => void
  onClose?: () => void
  onOpen?: (side: OpenSide) => void
  right?: ActionSlot
  rightWidth?: number
  style?: MiniProgramHostProps['style']
  /** Fraction of the action width needed to keep that side open, from 0 to 1. */
  threshold?: number
  /** null keeps the controlled cell closed. Omit value for uncontrolled use. */
  value?: Side
}

interface TouchPoint {
  identifier?: number
  clientX?: number
  clientY?: number
  pageX?: number
  pageY?: number
}

interface Gesture {
  identifier?: number
  x: number
  y: number
  horizontal: boolean
}

function points({ nativeEvent, detail }: Parameters<HostEventHandler>[0], key: 'touches' | 'changedTouches'): TouchPoint[] | undefined {
  // The mini-program page supplies top-level touch lists; host adapters can forward them in detail.
  const list: unknown = Reflect.get(nativeEvent, key) ?? detail[key]
  return Array.isArray(list) ? list : undefined
}

export function VSwipeCell({
  children,
  className,
  defaultValue = null,
  disabled = false,
  id,
  left,
  leftWidth = 0,
  onChange,
  onClose,
  onOpen,
  right,
  rightWidth = 0,
  style,
  threshold = 0.3,
  value,
}: VSwipeCellProps) {
  if (!Number.isFinite(leftWidth) || leftWidth < 0 || !Number.isFinite(rightWidth) || rightWidth < 0
    || !Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
    throw new RangeError('VSwipeCell requires non-negative action widths and a threshold from 0 to 1')
  }

  const local = useControllableValue<Side>(undefined, defaultValue, onChange)
  const side = value === undefined ? local.value.value : value
  const resting = side === 'left' ? leftWidth : side === 'right' ? -rightWidth : 0
  const gesture = useRef<Gesture | null>(null)
  const [offset, setOffset] = useState<number>()

  function cancel() {
    gesture.current = null
    setOffset(undefined)
  }

  useLayoutEffect(cancel, [disabled, side, leftWidth, rightWidth, threshold])

  function request(next: Side) {
    if (disabled || (next === 'left' && !leftWidth) || (next === 'right' && !rightWidth)) { return }
    cancel()
    if (next === (value === undefined ? local.value.value : value)) { return }
    if (value === undefined) { local.onUpdate(next) }
    else { onChange?.(next) }
    if (next === null) { onClose?.() }
    else { onOpen?.(next) }
  }

  // An action may finish asynchronously and call its slot's close after a prop change or unmount.
  const action = useRef<((next: Side) => void) | null>(null)
  useLayoutEffect(() => {
    action.current = request
    return () => { action.current = null }
  })
  const close = () => action.current?.(null)
  const open = (next: OpenSide) => action.current?.(next)

  const start: HostEventHandler = (event) => {
    if (disabled || gesture.current || (!leftWidth && !rightWidth)) { return }
    const touches = points(event, 'touches') ?? points(event, 'changedTouches')
    if (touches?.length !== 1) { return }
    const touch = touches[0]
    const x = touch?.clientX ?? touch?.pageX
    const y = touch?.clientY ?? touch?.pageY
    if (x == null || y == null || !Number.isFinite(x) || !Number.isFinite(y)) { return }
    gesture.current = { identifier: touch.identifier, x, y, horizontal: false }
  }

  const track: HostEventHandler = (event) => {
    const active = gesture.current
    if (disabled || !active) { return }
    const moving = event.type === 'touchmove'
    const changed = points(event, 'changedTouches')
    const touches = changed?.length ? changed : points(event, 'touches')
    const touch = touches?.find(point => point?.identifier === active.identifier)
    // An end event's touches are the fingers still down, not the one that lifted.
    if ((moving || changed?.length) && !touch) { return }
    if (!moving && !changed?.length && touch) { return }
    if (event.type === 'touchcancel') { cancel(); return }

    let position = offset ?? resting
    const x = touch?.clientX ?? touch?.pageX
    const y = touch?.clientY ?? touch?.pageY
    if (x != null && y != null && Number.isFinite(x) && Number.isFinite(y)) {
      const dx = x - active.x
      const dy = y - active.y
      if (!active.horizontal && (dx || dy)) {
        if (Math.abs(dx) <= Math.abs(dy)) { cancel(); return }
        active.horizontal = true
      }
      position = Math.max(-rightWidth, Math.min(leftWidth, resting + dx))
    }
    if (moving) {
      if (active.horizontal && position !== offset) { setOffset(position) }
      return
    }
    if (!active.horizontal || position === resting) { cancel(); return }
    if (position > 0 && position >= leftWidth * threshold) { request('left') }
    else if (position < 0 && -position >= rightWidth * threshold) { request('right') }
    else { request(null) }
  }

  const classes = cn('varo-swipe-cell', `varo-open-${side ?? 'none'}`, `varo-dragging-${offset !== undefined}`, `varo-disabled-${disabled}`, className)
  return (
    <View id={id} className={classes} style={style}>
      {leftWidth > 0 && (
        <View className="varo-swipe-cell__actions varo-swipe-cell__actions--left" style={{ width: leftWidth }}>
          {typeof left === 'function' ? left({ close }) : left}
        </View>
      )}
      {rightWidth > 0 && (
        <View className="varo-swipe-cell__actions varo-swipe-cell__actions--right" style={{ width: rightWidth }}>
          {typeof right === 'function' ? right({ close }) : right}
        </View>
      )}
      <NativeTouchView
        className="varo-swipe-cell__content"
        style={{ transform: `translate3d(${offset ?? resting}px, 0, 0)` }}
        value={{}}
        onTouchStart={start}
        onTouchMove={track}
        onTouchEnd={track}
        onTouchCancel={track}
      >
        {typeof children === 'function' ? children({ close, open }) : children}
      </NativeTouchView>
    </View>
  )
}
