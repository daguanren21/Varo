// Generated from registry/components/rate/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useControllableValue } from '../../lib/varo-primitives'
import { NativeTouchView } from '../../lib/varo-react-host'

export interface VRateProps {
  allowClear?: boolean
  allowHalf?: boolean
  className?: ClassValue
  count?: number
  defaultValue?: number
  disabled?: boolean
  id?: string
  onChange?: (value: number) => void
  readOnly?: boolean
  scoreLabel?: (score: number, selected: boolean) => string
  style?: MiniProgramHostProps['style']
  swipeable?: boolean
  value?: number
}

interface Point {
  clientX: number
  clientY: number
  identifier?: number
}

interface Drag {
  start: Point
  point: Point
  horizontal: boolean
  ended: boolean
  stars?: WechatMiniprogram.BoundingClientRectResult[]
}

function points(event: Parameters<HostEventHandler>[0], name: 'touches' | 'changedTouches'): Point[] {
  const list: unknown = Reflect.get(event.nativeEvent, name) ?? event.detail[name]
  return Array.isArray(list) ? list : []
}

function scoreAt(stars: WechatMiniprogram.BoundingClientRectResult[], point: Point, half: boolean) {
  let distance = Infinity
  let score = 0
  for (let i = 0; i < stars.length; i++) {
    const star = stars[i]
    const dx = point.clientX - star.left - star.width / 2
    const dy = point.clientY - star.top - star.height / 2
    const squared = dx * dx + dy * dy
    if (squared < distance) {
      distance = squared
      score = i + (half && dx < 0 ? 0.5 : 1)
    }
  }
  return score
}

export function VRate({
  allowClear = true,
  allowHalf = false,
  className,
  count = 5,
  defaultValue = 0,
  disabled = false,
  id,
  onChange,
  readOnly = false,
  scoreLabel,
  style,
  swipeable = false,
  value,
}: VRateProps) {
  const { locale } = useVaroConfig()
  const rating = useControllableValue(value, defaultValue, onChange)
  const locked = disabled || readOnly
  const swipe = swipeable && !locked
  const anchor = `varo-rate-${useId().replace(/[^\w-]/g, '')}`
  const classes = cn('varo-rate', swipe && anchor, disabled && 'varo-disabled-true', readOnly && 'varo-readonly-true', className)
  const drag = useRef<Drag | null>(null)
  const latest = useRef(rating)
  const skipTap = useRef(false)
  const [preview, setPreview] = useState<number>()
  const current = rating.value.value
  const display = preview ?? current

  useLayoutEffect(() => { latest.current = rating })
  useLayoutEffect(() => {
    setPreview(undefined)
    return () => { drag.current = null }
  }, [allowHalf, count, current, swipe])

  function select(score: number) {
    if (locked) { return }
    if (swipe && skipTap.current) { skipTap.current = false; return }
    drag.current = null
    const previous = rating.value.value
    const next = allowClear && previous === score ? 0 : score
    if (next !== previous) { rating.onUpdate(next) }
  }

  function update(active: Drag) {
    if (!active.stars || drag.current !== active) { return }
    const score = scoreAt(active.stars, active.point, allowHalf)
    if (!active.ended) { setPreview(score); return }
    drag.current = null
    setPreview(undefined)
    const control = latest.current
    if (score !== control.value.value) { control.onUpdate(score) }
  }

  const start: HostEventHandler = (event) => {
    if (drag.current && !drag.current.ended) { return }
    skipTap.current = false
    const list = points(event, 'touches')
    const point = list[0] ?? points(event, 'changedTouches')[0]
    if (list.length > 1 || !Number.isFinite(point?.clientX) || !Number.isFinite(point?.clientY)) { return }
    drag.current = { start: point, point, horizontal: false, ended: false }
  }

  const track: HostEventHandler = (event) => {
    const active = drag.current
    if (!active || active.ended) { return }
    const changed = points(event, 'changedTouches')
    const moving = event.type === 'touchmove'
    const list = changed.length ? changed : points(event, 'touches')
    const point = list.find(touch => touch.identifier === active.start.identifier)
    if ((moving || changed.length) ? !point : point) { return }
    if (point && Number.isFinite(point.clientX) && Number.isFinite(point.clientY)) { active.point = point }
    const dx = Math.abs(active.point.clientX - active.start.clientX)
    const dy = Math.abs(active.point.clientY - active.start.clientY)
    if (event.type === 'touchcancel' || (!active.horizontal && dy >= 6 && dy >= dx)) {
      skipTap.current = true
      drag.current = null
      setPreview(undefined)
      return
    }
    active.ended = !moving
    if (active.horizontal) { update(active); return }
    if (dx < 6) {
      if (active.ended) { drag.current = null }
      return
    }

    // Measure the actual buttons once per drag, including gaps and wrapped rows.
    // A fast release may precede the query; only the owning gesture can commit it.
    active.horizontal = true
    skipTap.current = true
    if (typeof wx === 'undefined' || !wx.createSelectorQuery) { drag.current = null; return }
    wx.createSelectorQuery().selectAll(`.${anchor} .varo-rate__item`).boundingClientRect((rects) => {
      if (drag.current !== active) { return }
      if (!Array.isArray(rects) || !rects.length || rects.length !== count
        || rects.some(rect => !(rect?.width > 0 && rect.height > 0) || !Number.isFinite(rect.left) || !Number.isFinite(rect.top))) {
        drag.current = null
        return
      }
      active.stars = rects
      update(active)
    }).exec()
  }

  function label(score: number) {
    const selected = display === score
    if (scoreLabel) { return scoreLabel(score, selected) }
    return locale === 'en-US'
      ? `${score} ${score === 1 ? 'star' : 'stars'}${selected ? ', selected' : ''}`
      : `${score} 分${selected ? '，已选' : ''}`
  }

  const items = Array.from({ length: count }, (_, index) => {
    const score = index + 1
    const active = score <= display
    const fraction = display - index
    const partial = fraction > 0 && fraction < 1
    const half = allowHalf && !locked
    const text = half ? `${label(score - 0.5)} / ${label(score)}` : label(locked && partial ? display : score)
    return (
      <Button key={`${score}:${locked}:${allowHalf}`} className={`varo-rate__item varo-active-${active}`} disabled={locked} onTap={() => select(score)}>
        <View className={active ? 'varo-rate__star varo-rate__star--filled' : 'varo-rate__star'} />
        {partial && (
          // The star path spans x=3..21 in a 24-unit viewBox.
          <View className="varo-rate__star varo-rate__star--filled varo-rate__fraction" style={{ clipPath: `inset(0 ${87.5 - fraction * 75}% 0 0)` }} />
        )}
        {half && <View className="varo-rate__half" onTap={(event) => { event.stopPropagation(); select(score - 0.5) }} />}
        <Text className="varo-rate__label">{text}</Text>
      </Button>
    )
  })
  return swipe
    ? (
        <NativeTouchView
          id={id}
          className={classes}
          style={style}
          value={{}}
          onTouchStart={start}
          onTouchMove={track}
          onTouchEnd={track}
          onTouchCancel={track}
        >
          {items}
        </NativeTouchView>
      )
    : <View id={id} className={classes} style={style}>{items}</View>
}
