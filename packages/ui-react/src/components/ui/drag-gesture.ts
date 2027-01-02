// Generated from registry/components/drag/drag-gesture.ts; edit the Registry source.
import type { HostEventHandler } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import { useLayoutEffect, useRef, useState } from 'react'
import { useControllableValue } from '../../lib/varo-primitives'
import { usePageWindow } from '../../lib/varo-react-page'

export interface DragPosition { x: number, y: number }
export interface DragBounds { left: number, top: number, right: number, bottom: number }
export type DragAxis = 'x' | 'y' | 'both'

interface DragOptions {
  axis?: DragAxis
  bounds: DragBounds
  defaultPosition?: DragPosition
  disabled?: boolean
  onClick?: HostEventHandler
  onPositionChange?: (next: DragPosition) => void
  position?: DragPosition
  snap?: DragAxis | false
  revision?: string
}

interface Touch {
  identifier?: number
  clientX?: number
  clientY?: number
  pageX?: number
  pageY?: number
}

interface Gesture {
  identifier?: number
  start: DragPosition
  last: DragPosition
  moved: boolean
}

function touches({ nativeEvent, detail }: Parameters<HostEventHandler>[0], key: 'touches' | 'changedTouches'): Touch[] | undefined {
  const points: unknown = Reflect.get(nativeEvent, key) ?? detail[key]
  return Array.isArray(points) ? points : undefined
}

function point(touch?: Touch) {
  const x = touch?.clientX ?? touch?.pageX
  const y = touch?.clientY ?? touch?.pageY
  return x != null && y != null && Number.isFinite(x) && Number.isFinite(y) ? { x, y } : undefined
}

function limit(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}

function edge(n: number, min: number, max: number) {
  return n - min < max - n ? min : max
}

export function useDragGesture({
  axis = 'both',
  bounds: { left, right, top, bottom },
  defaultPosition,
  disabled = false,
  onClick,
  onPositionChange,
  position,
  snap = false,
  revision,
}: DragOptions) {
  const state = useControllableValue(position, defaultPosition ?? { x: left, y: top }, onPositionChange)
  const { x, y } = state.value.value
  if (!Number.isFinite(left) || !Number.isFinite(right) || !Number.isFinite(top) || !Number.isFinite(bottom)
    || !Number.isFinite(x) || !Number.isFinite(y) || right < left || bottom < top) {
    throw new RangeError('Drag requires finite coordinates and ordered bounds')
  }
  const resting = { x: limit(x, left, right), y: limit(y, top, bottom) }
  const gesture = useRef<Gesture | null>(null)
  const suppressTap = useRef(false)
  const [preview, setPreview] = useState<DragPosition>()

  function cancel() {
    if (!gesture.current) { return }
    gesture.current = null
    suppressTap.current = true
    setPreview(undefined)
  }

  useLayoutEffect(cancel, [axis, snap, disabled, left, right, top, bottom, x, y, position !== undefined, revision])

  const start: HostEventHandler = (event) => {
    if (disabled || gesture.current) { return }
    const points = touches(event, 'touches') ?? touches(event, 'changedTouches')
    if (points?.length !== 1) { return }
    const origin = point(points[0])
    if (!origin) { return }
    const { identifier } = points[0]
    if (identifier !== undefined && !Number.isFinite(identifier)) { return }
    suppressTap.current = false
    gesture.current = { start: origin, identifier, last: resting, moved: false }
  }

  const track: HostEventHandler = (event) => {
    const active = gesture.current
    if (!active || disabled) { return }
    const moving = event.type === 'touchmove'
    const changed = touches(event, 'changedTouches')
    const owner = (touch: Touch) => touch?.identifier === active.identifier
    const touch = changed?.length ? changed.find(owner) : touches(event, 'touches')?.find(owner)
    // Without changedTouches, touches on release describes only fingers still down.
    if (moving || changed?.length) {
      if (!touch) { return }
    }
    else if (touch) { return }
    if (event.type === 'touchcancel') { cancel(); return }

    const current = point(touch)
    if (!moving && touch && !current) { cancel(); return }
    if (current) {
      const dx = current.x - active.start.x
      const dy = current.y - active.start.y
      if (!active.moved && Math.max(Math.abs(dx), Math.abs(dy)) >= 4) { active.moved = true }
      if (active.moved) {
        const nextX = axis === 'y' ? resting.x : limit(resting.x + dx, left, right)
        const nextY = axis === 'x' ? resting.y : limit(resting.y + dy, top, bottom)
        if (nextX !== active.last.x || nextY !== active.last.y) {
          active.last = { x: nextX, y: nextY }
          if (moving) { setPreview(active.last) }
        }
      }
    }
    if (moving) { return }
    gesture.current = null
    if (!active.moved) { return }
    suppressTap.current = true
    setPreview(undefined)
    const last = active.last
    if (last.x === resting.x && last.y === resting.y) { return }
    const next = {
      x: axis !== 'y' && (snap === 'x' || snap === 'both') ? edge(last.x, left, right) : last.x,
      y: axis !== 'x' && (snap === 'y' || snap === 'both') ? edge(last.y, top, bottom) : last.y,
    }
    if (next.x !== resting.x || next.y !== resting.y) { state.onUpdate(next) }
  }

  const tap: HostEventHandler = (event) => {
    if (disabled || gesture.current) { return }
    if (suppressTap.current) { suppressTap.current = false; return }
    onClick?.(event)
  }

  return {
    current: preview ?? resting,
    dragging: !!preview,
    bindings: { onTouchStart: start, onTouchMove: track, onTouchEnd: track, onTouchCancel: track, onTap: tap },
  }
}

// Explicit bounds need no page context. Automatic bounds share the visible page's window subscription.
export function FloatingViewport({ width, height, children }: {
  width: number
  height: number
  children: (bounds: DragBounds, hidden: boolean) => ReactNode
}) {
  const metrics = usePageWindow()
  const [last, setLast] = useState(metrics)
  if (metrics && metrics !== last) { setLast(metrics) }
  const viewport = metrics ?? last
  if (!viewport) { return null }
  return children({
    left: 12,
    top: 12,
    right: Math.max(12, viewport.windowWidth - width - 12),
    bottom: Math.max(12, viewport.windowHeight - height - 72),
  }, !metrics)
}
