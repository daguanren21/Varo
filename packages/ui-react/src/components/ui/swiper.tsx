// Generated from registry/components/swiper/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode, Ref } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Children, createContext, Fragment, isValidElement, useContext, useImperativeHandle, useLayoutEffect, useMemo, useState } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'
import { NativeSwiper, NativeSwiperItem } from '../../lib/varo-react-host'
import { cssSize, mergeStyle } from '../../lib/varo-style'

export type SwiperChangeSource = 'touch' | 'autoplay' | 'api'

export interface SwiperInstance {
  next: () => void
  prev: () => void
  to: (index: number) => void
}

export interface VSwiperProps {
  ariaLabel?: string
  autoPlay?: boolean
  children?: ReactNode
  className?: ClassValue
  current?: number
  defaultCurrent?: number
  direction?: 'horizontal' | 'vertical'
  duration?: number
  height?: number | string
  id?: string
  indicator?: boolean
  interval?: number
  loop?: boolean
  onAnimationFinish?: (index: number) => void
  onChange?: (index: number, source: SwiperChangeSource) => void
  ref?: Ref<SwiperInstance>
  style?: MiniProgramHostProps['style']
}

export interface VSwiperItemProps {
  children?: ReactNode
  className?: ClassValue
  id?: string
  itemId?: string
  onClick?: HostEventHandler
  style?: MiniProgramHostProps['style']
}

const SlideId = createContext<string | null>(null)

function collectSlides(children: ReactNode) {
  const slides: ReactNode[] = []
  const ids: string[] = []
  const seen = new Set<string>()
  function collect(nodes: ReactNode) {
    Children.forEach(nodes, (node) => {
      if (node == null) { return }
      if (isValidElement<{ children?: ReactNode }>(node) && node.type === Fragment) { return collect(node.props.children) }
      if (!isValidElement<VSwiperItemProps>(node) || node.type !== VSwiperItem) {
        throw new TypeError('VSwiper only accepts VSwiperItem children')
      }
      const id = node.props.itemId ?? node.key ?? String(ids.length)
      if (!id.trim() || seen.has(id)) { throw new Error('VSwiper requires unique, non-empty item IDs') }
      seen.add(id)
      ids.push(id)
      slides.push(<SlideId key={id} value={id}>{node}</SlideId>)
    })
  }
  collect(children)
  return { slides, ids }
}

export function VSwiper({
  ariaLabel = '轮播',
  autoPlay = false,
  children,
  className,
  current,
  defaultCurrent = 0,
  direction = 'horizontal',
  duration = 500,
  height = 150,
  id,
  indicator = false,
  interval = 5000,
  loop = false,
  onAnimationFinish,
  onChange,
  ref,
  style,
}: VSwiperProps) {
  if (!Number.isSafeInteger(interval) || interval <= 0 || !Number.isSafeInteger(duration) || duration < 0) {
    throw new RangeError('VSwiper requires positive interval and non-negative duration in integer milliseconds')
  }
  const { slides, ids } = useMemo(() => collectSlides(children), [children])
  const count = ids.length
  const control = useControllableValue(current, defaultCurrent)
  const selected = control.value.value
  function bounded(index: number) {
    return Number.isSafeInteger(index) ? Math.max(0, Math.min(index, count - 1)) : 0
  }
  const active = bounded(selected)
  const [nativeIndex, setNativeIndex] = useState<number>()
  const playing = count > 1 && autoPlay

  useLayoutEffect(() => {
    if (current === undefined && count && active !== selected) { control.onUpdate(active) }
    if (nativeIndex !== undefined) { setNativeIndex(undefined) }
  }, [active, control, count, current, nativeIndex, selected])

  function select(index: number, source: SwiperChangeSource) {
    if (!Number.isSafeInteger(index) || index < 0 || index >= count || index === bounded(control.value.value)) { return }
    // A native gesture moved the host already. Publish this position once so
    // declining a controlled update also writes the owner's position back.
    if (current !== undefined && source !== 'api') { setNativeIndex(index) }
    control.onUpdate(index)
    onChange?.(index, source)
  }

  useImperativeHandle(ref, () => {
    function step(offset: number) {
      if (count < 2) { return }
      const next = bounded(control.value.value) + offset
      select(loop ? (next + count) % count : next, 'api')
    }
    return { next: () => step(1), prev: () => step(-1), to: index => select(index, 'api') }
  })

  const handleEvent: HostEventHandler = ({ target, currentTarget, type, detail }) => {
    const { current: index, currentItemId, source } = detail
    if (target !== currentTarget || typeof index !== 'number' || !Number.isSafeInteger(index) || index < 0 || index >= count) { return }
    if (currentItemId && currentItemId !== ids[index]) { return }
    if (type === 'animationfinish') {
      if (index === active) { onAnimationFinish?.(index) }
      return
    }
    // WeChat echoes setData(current) as change with an empty source. Never
    // turn a programmatic echo into a competing user selection.
    if (source === 'touch' || (source === 'autoplay' && playing)) { select(index, source) }
  }

  if (!count) { return null }
  return (
    <NativeSwiper
      id={id}
      className={cn('varo-swiper', className)}
      style={mergeStyle({ height: cssSize(height, 150) }, style)}
      value={{
        ariaLabel,
        current: nativeIndex ?? active,
        autoplay: playing,
        interval,
        duration,
        circular: loop && count > 1,
        vertical: direction === 'vertical',
        indicatorDots: indicator && count > 1,
      }}
      onChange={handleEvent}
      onAnimationFinish={handleEvent}
    >
      {slides}
    </NativeSwiper>
  )
}

export function VSwiperItem({ children, className, id, onClick, style }: VSwiperItemProps) {
  const itemId = useContext(SlideId)
  if (itemId === null) { throw new Error('VSwiperItem must be used inside VSwiper') }
  return (
    <NativeSwiperItem id={id} className={cn('varo-swiper__item', className)} value={{ itemId }} style={style} onTap={onClick}>
      <SlideId value={null}>{children}</SlideId>
    </NativeSwiperItem>
  )
}
