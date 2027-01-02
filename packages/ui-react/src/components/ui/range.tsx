// Generated from registry/components/range/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Text, View } from '@weapp-vite/react'
import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'
import { NativeSlider, NativeTouchView } from '../../lib/varo-react-host'

interface RangeBase {
  className?: ClassValue
  disabled?: boolean
  id?: string
  max?: number
  min?: number
  readOnly?: boolean
  /** Display numeric values, never internal tick indices. Defaults to false. */
  showValue?: boolean
  step?: number
  style?: MiniProgramHostProps['style']
}

interface SingleProps extends RangeBase {
  ariaLabel?: string
  defaultValue?: number
  onChange?: (value: number) => void
  onChanging?: (value: number) => void
  range?: false
  value?: number
}

type Pair = [number, number]

interface IntervalProps extends RangeBase {
  defaultValue?: Readonly<Pair>
  onChange?: (value: Pair) => void
  onChanging?: (value: Pair) => void
  range: true
  /** Fixed travel in px, excluding 22px on either side. Omit to measure the rail on touch. */
  trackWidth?: number
  value?: Readonly<Pair>
}

/**
 * min < max and positive step must divide the interval exactly. Supports up to
 * 15 decimal places, safe integer scaled bounds and span, and at most 2,147,483,647
 * steps. onChanging previews a drag; onChange requests a change on release.
 */
export type VRangeProps = SingleProps | IntervalProps

const maxNative = 2_147_483_647

function decimalPlaces(value: number) {
  if (Number.isInteger(value)) { return 0 }
  const [coefficient, exponent = '0'] = String(value).split('e')
  return (coefficient.split('.')[1]?.length ?? 0) - Number(exponent)
}

function sliderScale(min: number, max: number, step: number) {
  const factor = 10 ** Math.max(decimalPlaces(min), decimalPlaces(max), decimalPlaces(step))
  const start = Math.round(min * factor)
  const end = Math.round(max * factor)
  const stride = Math.round(step * factor)
  const span = end - start
  if (!Number.isSafeInteger(factor) || !Number.isSafeInteger(start) || !Number.isSafeInteger(end)
    || !Number.isSafeInteger(span) || span <= 0 || stride <= 0 || span % stride !== 0 || span / stride > maxNative) {
    throw new RangeError('VRange requires increasing safe bounds divisible by a positive step and at most 2,147,483,647 steps')
  }

  // Safe scaled integers can still collapse when decoded near a large endpoint.
  if (factor !== 1 && step < Number.EPSILON * Math.max(Math.abs(min), Math.abs(max))) {
    throw new RangeError('VRange step is too small to distinguish adjacent values')
  }

  // WeChat requires integer limits and a whole step that divides their difference.
  const ticks = factor !== 1 || min < -maxNative || max > maxNative || span > maxNative
  const lower = ticks ? 0 : min
  const upper = ticks ? span / stride : max
  const increment = ticks ? 1 : step
  function snap(native: number) {
    const bounded = Math.max(lower, Math.min(upper, native))
    return lower + Math.round((bounded - lower) / increment) * increment
  }
  return {
    min: lower,
    max: upper,
    step: increment,
    ticks,
    snap,
    encode(value: number) {
      if (!Number.isFinite(value)) { return lower }
      return snap(ticks ? (value * factor - start) / stride : value)
    },
    decode(native: number) {
      return ticks ? (start + native * stride) / factor : native
    },
  }
}

export function VRange(props: VRangeProps) {
  return props.range ? <IntervalRange {...props} /> : <SingleRange {...props} />
}

function SingleRange({
  ariaLabel = '',
  className,
  defaultValue = 0,
  disabled = false,
  id,
  max = 100,
  min = 0,
  onChange,
  onChanging,
  readOnly = false,
  showValue = false,
  step = 1,
  style,
  value,
}: SingleProps) {
  const scale = useMemo(() => sliderScale(min, max, step), [min, max, step])
  const control = useControllableValue(value, defaultValue, onChange)
  const committed = scale.encode(control.value.value)
  const locked = disabled || readOnly
  const [draft, setDraft] = useState<{ current: number, ending: boolean }>()
  const current = draft?.current ?? committed

  const [revision, setRevision] = useState(0)
  const previous = useRef(committed)
  useLayoutEffect(() => {
    // A track tap may have no preview. Keep the target only for a live drag echo.
    if (value !== undefined && previous.current !== committed && draft?.current !== committed) {
      setRevision(id => id + 1)
    }
    previous.current = committed
    setDraft(undefined)
  }, [committed, locked, scale])
  useLayoutEffect(() => {
    if (draft?.ending) { setDraft(undefined) }
  }, [draft])

  const slide: HostEventHandler = ({ detail, type }) => {
    const native = detail.value
    if (locked || typeof native !== 'number' || !Number.isFinite(native)) { return }
    const next = scale.snap(native)
    if (type === 'changing') {
      if (next === current) { return }
      setDraft({ current: next, ending: false })
      onChanging?.(scale.decode(next))
      return
    }

    // Tapping the track can skip changing. Publish that native position once so
    // a rejected controlled change still sends the old thumb position back.
    if (value !== undefined && next !== committed && current === committed) {
      setDraft({ current: next, ending: true })
    }
    else if (draft) { setDraft(undefined) }
    if (next !== committed) { control.onUpdate(scale.decode(next)) }
  }

  return (
    <View id={id} className={cn('varo-range', `varo-disabled-${disabled}`, `varo-readonly-${readOnly}`, className)} style={style}>
      <NativeSlider
        key={`${min}:${max}:${step}:${locked}:${revision}`}
        className="varo-range__input"
        value={{ min: scale.min, max: scale.max, step: scale.step, current, disabled: locked, showValue: showValue && !scale.ticks, ariaLabel }}
        onChanging={slide}
        onChange={slide}
      />
      {showValue && scale.ticks && <Text className="varo-range__value">{scale.decode(current)}</Text>}
    </View>
  )
}

interface Touch {
  identifier?: number
  clientX?: number
  pageX?: number
}

interface Drag {
  source: 0 | 1
  thumb?: 0 | 1
  identifier?: number
  time?: number
  start: number
  x: number
  width?: number
  origin: number
  preview: Pair
  ending: boolean
}

function touches({ nativeEvent, detail }: Parameters<HostEventHandler>[0], key: 'touches' | 'changedTouches'): Touch[] | undefined {
  const list: unknown = Reflect.get(nativeEvent, key) ?? detail[key]
  return Array.isArray(list) ? list : undefined
}

function IntervalRange({
  className,
  defaultValue,
  disabled = false,
  id,
  max = 100,
  min = 0,
  onChange,
  onChanging,
  readOnly = false,
  showValue,
  step = 1,
  style,
  trackWidth,
  value,
}: IntervalProps) {
  if (trackWidth !== undefined && (!Number.isFinite(trackWidth) || trackWidth <= 0)) {
    throw new RangeError('VRange trackWidth must be a positive finite distance in px')
  }
  const scale = useMemo(() => sliderScale(min, max, step), [min, max, step])
  const control = useControllableValue<Readonly<Pair>>(value, defaultValue ?? [min, max])
  const [a, b] = control.value.value
  const first = scale.encode(a)
  const last = Number.isFinite(b) ? scale.encode(b) : scale.max
  const low = Math.min(first, last)
  const high = Math.max(first, last)
  const span = scale.max - scale.min
  const locked = disabled || readOnly
  const rail = `varo-range-${useId().replace(/[^\w-]/g, '')}`
  const gesture = useRef<Drag | null>(null)
  const [draft, setDraft] = useState<Pair>()
  const [left, right] = draft ?? [low, high]

  function cancel() {
    gesture.current = null
    setDraft(undefined)
  }

  useLayoutEffect(() => {
    cancel()
    return () => { gesture.current = null }
  }, [scale, locked, trackWidth, value === undefined])

  useLayoutEffect(() => {
    const active = gesture.current
    // A controlled echo may advance the accepted values without moving the drag origin.
    if (active && (low !== active.preview[0] || high !== active.preview[1])) { cancel() }
  }, [low, high])

  function flush(active: Drag) {
    if (!active.width) { return }
    const distance = active.x - active.start
    // When the handles coincide, either hit target can expand the interval.
    if (active.thumb === undefined && distance) { active.thumb = distance < 0 ? 0 : 1 }
    const tick = scale.snap(active.origin + distance * span / active.width)
    const [from, to] = active.preview
    const nextLow = active.thumb === 0 ? Math.min(tick, to) : from
    const nextHigh = active.thumb === 1 ? Math.max(tick, from) : to
    if (active.ending) {
      cancel()
      if (nextLow === low && nextHigh === high) { return }
      const next: Pair = [scale.decode(nextLow), scale.decode(nextHigh)]
      control.onUpdate(next)
      onChange?.([...next])
    }
    else if (nextLow !== from || nextHigh !== to) {
      active.preview = [nextLow, nextHigh]
      setDraft(active.preview)
      onChanging?.([scale.decode(nextLow), scale.decode(nextHigh)])
    }
  }

  // A fast drag may finish before WeChat returns its measurement. Consume the
  // latest sample with current callbacks, never a superseded query's result.
  const latest = useRef(flush)
  useLayoutEffect(() => { latest.current = flush })

  function handle(source: 0 | 1, event: Parameters<HostEventHandler>[0]) {
    if (locked) { return }
    const active = gesture.current
    const changed = touches(event, 'changedTouches')
    const current = touches(event, 'touches')
    const stamp: unknown = Reflect.get(event.nativeEvent, 'timeStamp')
    const time = typeof stamp === 'number' && Number.isFinite(stamp) ? stamp : undefined
    if (event.type === 'touchstart') {
      const list = current?.length ? current : changed
      if ((active && !active.ending) || list?.length !== 1) { return }
      const point = list[0]
      const x = point?.clientX ?? point?.pageX
      if (x == null || !Number.isFinite(x)) { return }
      const drag: Drag = {
        source,
        thumb: low === high ? undefined : source,
        identifier: point.identifier,
        time,
        start: x,
        x,
        width: trackWidth,
        origin: source ? high : low,
        preview: [low, high],
        ending: false,
      }
      gesture.current = drag
      if (trackWidth !== undefined) { return }
      if (typeof wx === 'undefined' || !wx.createSelectorQuery) { cancel(); return }
      wx.createSelectorQuery().select(`#${rail}`).boundingClientRect((rect) => {
        if (gesture.current !== drag) { return }
        if (!rect || !Number.isFinite(rect.width) || rect.width <= 0) { cancel(); return }
        drag.width = rect.width
        latest.current(drag)
      }).exec()
      return
    }
    if (!active || active.source !== source || active.ending) { return }
    // WeChat may reuse a finger identifier for the next gesture.
    if (time !== undefined && active.time !== undefined && time < active.time) { return }
    const list = changed?.length ? changed : current
    const point = list?.find(item => item?.identifier === active.identifier)
    const moving = event.type === 'touchmove'
    if ((moving || changed?.length) && !point) { return }
    if (!moving && !changed?.length && point) { return }
    if (event.type === 'touchcancel') { cancel(); return }
    if (point) {
      const x = point.clientX ?? point.pageX
      if (x == null || !Number.isFinite(x)) { cancel(); return }
      active.x = x
    }
    if (time !== undefined) { active.time = time }
    active.ending = !moving
    flush(active)
  }

  function thumb(index: 0 | 1, position: number) {
    const touch: HostEventHandler = event => handle(index, event)
    return (
      <NativeTouchView
        className={`varo-range__thumb varo-range__thumb--${index ? 'upper' : 'lower'}`}
        style={{ left: `${position}%` }}
        value={{}}
        onTouchStart={touch}
        onTouchMove={touch}
        onTouchEnd={touch}
        onTouchCancel={touch}
      />
    )
  }

  const start = (left - scale.min) * 100 / span
  const end = (right - scale.min) * 100 / span
  const classes = cn('varo-range varo-range--interval', `varo-disabled-${disabled}`, `varo-readonly-${readOnly}`, className)
  return (
    <View id={id} className={classes} style={style}>
      <View id={rail} className="varo-range__rail" style={trackWidth ? { width: `${trackWidth}px` } : undefined}>
        <View className="varo-range__track">
          <View className="varo-range__fill" style={{ marginLeft: `${start}%`, width: `${end - start}%` }} />
        </View>
        {thumb(0, start)}
        {thumb(1, end)}
      </View>
      {showValue && <Text className="varo-range__value">{`${scale.decode(left)} – ${scale.decode(right)}`}</Text>}
    </View>
  )
}
