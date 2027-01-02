// Generated from registry/components/signature/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { Ref } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { SignatureInstance, SignaturePoint, SignatureStroke } from './signature-history'
import { Button, View } from '@weapp-vite/react'
import { useId, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { NativeCanvas } from '../../lib/varo-react-host'
import { cssSize, cssValue } from '../../lib/varo-style'
import { cloneStrokes, createSignatureHistory } from './signature-history'

export type { SignatureInstance, SignaturePoint, SignatureStroke } from './signature-history'

export interface VSignatureProps {
  ariaLabel?: string
  background?: string
  className?: ClassValue
  clearText?: string
  defaultValue?: SignatureStroke[]
  disabled?: boolean
  height?: number
  historyLimit?: number
  id?: string
  lineColor?: string
  lineWidth?: number
  onChange?: (value: SignatureStroke[]) => void
  onClear?: () => void
  onEnd?: (stroke: SignatureStroke) => void
  onError?: (error: Error) => void
  onStart?: () => void
  redoText?: string
  ref?: Ref<SignatureInstance>
  showClear?: boolean
  showHistory?: boolean
  style?: MiniProgramHostProps['style']
  undoText?: string
  value?: SignatureStroke[]
}

interface Surface {
  context: WechatMiniprogram.CanvasRenderingContext.CanvasRenderingContext2D
  width: number
  height: number
}

interface CanvasTouch {
  identifier?: number
  x?: number
  y?: number
  clientX?: number
  clientY?: number
}

interface Gesture extends SignatureStroke {
  identifier?: number
}

type CanvasEvent = Parameters<HostEventHandler>[0]
interface TouchLists { touches?: ArrayLike<CanvasTouch>, changedTouches?: ArrayLike<CanvasTouch> }

function touches(event: CanvasEvent, key: keyof TouchLists) {
  const direct = (event.nativeEvent as TouchLists)[key]
  return direct?.length ? direct : (event.detail as TouchLists)[key]
}

function findTouch(list: ArrayLike<CanvasTouch> | undefined, identifier?: number) {
  if (!list || identifier === undefined) { return list?.[0] }
  for (let i = 0; i < list.length; i++) {
    if (list[i].identifier === identifier) { return list[i] }
  }
}

function pointOf(touch: CanvasTouch, surface: Surface): SignaturePoint | undefined {
  const x = touch.x ?? touch.clientX
  const y = touch.y ?? touch.clientY
  if (x == null || y == null || !Number.isFinite(x) || !Number.isFinite(y)) { return }
  return {
    x: Math.min(1, Math.max(0, x / surface.width)),
    y: Math.min(1, Math.max(0, y / surface.height)),
  }
}

function draw({ context, width, height }: Surface, points: SignaturePoint[], from = 0) {
  if (!points.length) { return }
  const x = points[from].x * width
  const y = points[from].y * height
  context.beginPath()
  if (points.length === 1) {
    context.arc(x, y, Math.max(0.5, context.lineWidth / 2), 0, Math.PI * 2)
    context.fill()
    return
  }
  context.moveTo(x, y)
  for (let i = from + 1; i < points.length; i++) {
    context.lineTo(points[i].x * width, points[i].y * height)
  }
  context.stroke()
}

export function VSignature(props: VSignatureProps) {
  const canvasId = `varo-signature-${useId().replace(/[^\w-]/g, '')}`
  const { height = 200, showClear = true, showHistory = false } = props
  const [history] = useState(() => createSignatureHistory(props.value ?? props.defaultValue ?? [], props.historyLimit))
  const latest = useRef(props)
  const canvas = useRef<Surface | null>(null)
  const gesture = useRef<Gesture | null>(null)
  const [state, setState] = useState({ ready: false, drawing: false, empty: !history.value.length, canUndo: false, canRedo: false })

  // Only publish toolbar state. Ink and in-progress samples never enter setData.
  function publish() {
    setState({
      ready: !!canvas.current,
      drawing: !!gesture.current,
      empty: !history.value.length,
      canUndo: history.canUndo,
      canRedo: history.canRedo,
    })
  }

  function redraw() {
    const surface = canvas.current
    if (!surface) { return }
    const { context, width, height } = surface
    const { background, lineColor = '#172033', lineWidth = 2 } = latest.current
    context.clearRect(0, 0, width, height)
    context.fillStyle = cssValue(background, '#ffffff')
    context.fillRect(0, 0, width, height)
    context.fillStyle = lineColor
    context.strokeStyle = lineColor
    context.lineWidth = lineWidth
    context.lineCap = 'round'
    context.lineJoin = 'round'
    for (const stroke of history.value) { draw(surface, stroke.points) }
    if (gesture.current) { draw(surface, gesture.current.points) }
  }

  useLayoutEffect(() => {
    const previous = latest.current
    latest.current = props
    const limitChanged = previous.historyLimit !== props.historyLimit
    if (limitChanged) { history.setLimit(props.historyLimit ?? 100) }
    const accepted = props.value !== undefined && props.value !== previous.value && history.accept(props.value)
    const reset = accepted || (props.disabled && gesture.current)
    if (reset) { gesture.current = null }
    if (reset || limitChanged) { publish() }
    if (reset || props.background !== previous.background || props.lineColor !== previous.lineColor || props.lineWidth !== previous.lineWidth) {
      redraw()
    }
  }, [props, history])

  useLayoutEffect(() => {
    const host = typeof wx === 'undefined' ? undefined : wx
    let generation = 0
    let disposed = false
    let timer: ReturnType<typeof setTimeout>

    function schedule() {
      if (disposed) { return }
      const request = ++generation
      clearTimeout(timer)
      canvas.current = null
      gesture.current = null
      setState(previous => previous.ready ? { ...previous, ready: false, drawing: false } : previous)
      function unavailable(reason: unknown) {
        if (request !== generation) { return }
        canvas.current = null
        publish()
        latest.current.onError?.(reason instanceof Error ? reason : new Error(String(reason)))
      }
      // Selector queries need the committed WXML, not just the React host tree.
      timer = setTimeout(() => {
        if (!host?.createSelectorQuery) {
          unavailable(new Error('VSignature requires wx.createSelectorQuery'))
          return
        }
        try {
          host.createSelectorQuery().select(`#${canvasId}`).fields({ node: true, size: true }, (result) => {
            if (request !== generation) { return }
            try {
              const node = result?.node as WechatMiniprogram.Canvas | undefined
              if (!node || !(result.width > 0 && result.height > 0)) {
                throw new Error('VSignature requires a mounted canvas with a positive size')
              }
              const { width, height } = result
              const ratio = Math.max(1, host.getWindowInfo().pixelRatio)
              node.width = Math.round(width * ratio)
              node.height = Math.round(height * ratio)
              const context = node.getContext('2d')
              if (!context) { throw new Error('VSignature requires a Canvas 2D context') }
              context.scale(ratio, ratio)
              canvas.current = { context, width, height }
              redraw()
              publish()
            }
            catch (error) { unavailable(error) }
          }).exec()
        }
        catch (error) { unavailable(error) }
      }, 0)
    }

    schedule()
    host?.onWindowResize?.(schedule)
    return () => {
      disposed = true
      generation++
      clearTimeout(timer)
      host?.offWindowResize?.(schedule)
      canvas.current = null
      gesture.current = null
    }
  }, [canvasId, height])

  function propose(value: SignatureStroke[] | undefined) {
    if (!value) { return }
    const { value: controlled, onChange } = latest.current
    if (controlled === undefined) {
      history.accept(value)
      redraw()
      publish()
    }
    onChange?.(cloneStrokes(value))
  }

  function interactive() {
    return !!canvas.current && !latest.current.disabled && !gesture.current
  }

  function undo() {
    if (interactive()) { propose(history.undo()) }
  }

  function redo() {
    if (interactive()) { propose(history.redo()) }
  }

  function clear() {
    if (!interactive() || !history.value.length) { return }
    propose(history.propose([]))
    latest.current.onClear?.()
  }

  useImperativeHandle(props.ref, () => ({
    clear,
    undo,
    redo,
    get canUndo() { return interactive() && history.canUndo },
    get canRedo() { return interactive() && history.canRedo },
  }), [history])

  function start(event: CanvasEvent) {
    const surface = canvas.current
    if (!surface || !interactive()) { return }
    const touch = touches(event, 'touches')?.[0] ?? touches(event, 'changedTouches')?.[0]
    if (!touch) { return }
    const point = pointOf(touch, surface)
    if (!point) { return }
    gesture.current = { identifier: touch.identifier, points: [point] }
    draw(surface, gesture.current.points)
    publish()
    props.onStart?.()
  }

  function track(event: CanvasEvent, end: boolean) {
    const active = gesture.current
    const surface = canvas.current
    if (!surface || !active || props.disabled) { return }
    const current = end ? undefined : touches(event, 'touches')
    const touch = findTouch(current?.length ? current : touches(event, 'changedTouches'), active.identifier)
    if (!touch && (!end || active.identifier !== undefined)) { return }
    const point = touch && pointOf(touch, surface)
    const { points } = active
    const last = points[points.length - 1]
    if (point && (point.x !== last.x || point.y !== last.y)) {
      points.push(point)
      if (!end) { draw(surface, points, points.length - 2) }
    }
    if (!end) { return }
    gesture.current = null
    // A controlled proposal must erase the preview even if the parent never renders.
    if (props.value !== undefined) {
      redraw()
      publish()
    }
    const stroke = { points }
    propose(history.propose([...history.value, stroke]))
    props.onEnd?.(stroke)
  }

  function cancel(event: CanvasEvent) {
    const active = gesture.current
    if (!active) { return }
    const changed = touches(event, 'changedTouches')
    if (changed?.length && !findTouch(changed, active.identifier)) { return }
    gesture.current = null
    redraw()
    publish()
  }

  const disabled = !!props.disabled || !state.ready
  const locked = disabled || state.drawing
  const classes = cn('varo-signature', `varo-disabled-${disabled}`, `varo-empty-${state.empty}`, props.className)
  return (
    <View id={props.id} className={classes} style={props.style}>
      <NativeCanvas
        id={canvasId}
        className="varo-signature__canvas"
        style={{ height: cssSize(height, 200), background: cssValue(props.background, '#ffffff') }}
        value={{ canvasId, disableScroll: true, ariaLabel: props.ariaLabel ?? 'Signature pad' }}
        onTouchStart={start}
        onTouchMove={event => track(event, false)}
        onTouchEnd={event => track(event, true)}
        onTouchCancel={cancel}
      />
      {(showHistory || showClear) && (
        <View className="varo-signature__actions">
          {showHistory && (
            <Button className="varo-signature__action varo-signature__undo" disabled={locked || !state.canUndo} onTap={undo}>
              {props.undoText ?? '撤销'}
            </Button>
          )}
          {showHistory && (
            <Button className="varo-signature__action varo-signature__redo" disabled={locked || !state.canRedo} onTap={redo}>
              {props.redoText ?? '重做'}
            </Button>
          )}
          {showClear && (
            <Button className="varo-signature__action varo-signature__clear" disabled={locked || state.empty} onTap={clear}>
              {props.clearText ?? '清除签名'}
            </Button>
          )}
        </View>
      )}
    </View>
  )
}
