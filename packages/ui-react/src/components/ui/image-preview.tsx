// Generated from registry/components/image-preview/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import type { SwiperChangeSource, SwiperInstance } from './swiper'
import { Button, Text, View } from '@weapp-vite/react'
import { useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useControllableValue } from '../../lib/varo-primitives'
import { NativeModalView } from '../../lib/varo-react-host'
import { mergeStyle } from '../../lib/varo-style'
import { VIcon } from './icon'
import { VImage } from './image'
import { VSwiper, VSwiperItem } from './swiper'

export interface ImagePreviewItem {
  alt?: string
  caption?: string
  id?: string
  src: string
}

type PreviewImageEvent = (index: number, event: Parameters<HostEventHandler>[0]) => void

export interface VImagePreviewProps {
  ariaLabel?: string
  className?: ClassValue
  closeOnClickImage?: boolean
  closeText?: string
  current?: number
  defaultCurrent?: number
  defaultVisible?: boolean
  duration?: number
  id?: string
  images: readonly (string | ImagePreviewItem)[]
  loadingText?: string
  loop?: boolean
  maxZoom?: number
  nextText?: string
  onChange?: (index: number, source: SwiperChangeSource) => void
  onClose?: (index: number) => void
  onError?: PreviewImageEvent
  onLoad?: PreviewImageEvent
  onVisibleChange?: (visible: boolean) => void
  onZoomChange?: (zoom: number, index: number) => void
  prevText?: string
  retryText?: string
  showIndex?: boolean
  style?: MiniProgramHostProps['style']
  visible?: boolean
  zIndex?: number
  zoomable?: boolean
  zoomInText?: string
  zoomOutText?: string
}

interface SlideProps extends Pick<VImagePreviewProps, 'loadingText' | 'retryText' | 'onError' | 'onLoad'> {
  alt: string
  index: number
  onClick: HostEventHandler
  src: string
  tapAction: 'static' | 'zoom' | 'dismiss'
  zoom: number
}

function PreviewSlide({ alt, index, loadingText, onClick, onError, onLoad, retryText, src, tapAction, zoom }: SlideProps) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return (
      <Button className="varo-image-preview__retry" onTap={() => setFailed(false)}>
        {retryText}
      </Button>
    )
  }
  return (
    <VImage
      key={tapAction}
      src={src}
      alt={alt}
      width="100%"
      height="100%"
      fit="contain"
      style={zoom > 1 ? { transform: `scale(${zoom})` } : undefined}
      loadingText={loadingText}
      onClick={tapAction === 'static' ? undefined : onClick}
      onLoad={onLoad && (event => onLoad(index, event))}
      onError={(event) => {
        setFailed(true)
        onError?.(index, event)
      }}
    />
  )
}

const modalFields = {}
// Native catch bindings block page panning. The React host also dispatches up its own tree.
const stopGesture: HostEventHandler = event => event.stopPropagation()

interface Finger {
  clientX?: number
  clientY?: number
  pageX?: number
  pageY?: number
}

function separation(left: Finger, right: Finger) {
  const x1 = left?.clientX ?? left?.pageX
  const y1 = left?.clientY ?? left?.pageY
  const x2 = right?.clientX ?? right?.pageX
  const y2 = right?.clientY ?? right?.pageY
  if (typeof x1 !== 'number' || typeof y1 !== 'number' || typeof x2 !== 'number' || typeof y2 !== 'number') { return 0 }
  const distance = Math.hypot(x1 - x2, y1 - y2)
  return Number.isFinite(distance) ? distance : 0
}

function Gallery(props: VImagePreviewProps & { close: (index: number) => void }) {
  const { current, defaultCurrent = 0, images, loop = false, close, closeOnClickImage, style, zIndex } = props
  const { zoomable = false, maxZoom = 4 } = props
  const { locale, messages, reducedMotion } = useVaroConfig()
  if (!Number.isFinite(maxZoom) || maxZoom < 1) { throw new RangeError('VImagePreview maxZoom must be finite and at least 1') }
  const enabled = zoomable && maxZoom > 1
  const tapAction = closeOnClickImage ? 'dismiss' : enabled ? 'zoom' : 'static'
  const cursor = useControllableValue(current, defaultCurrent)
  const swiper = useRef<SwiperInstance>(null)
  const last = images.length - 1
  const selected = cursor.value.value
  const active = Number.isSafeInteger(selected) ? Math.max(0, Math.min(last, selected)) : 0
  const item = images[active]
  const caption = typeof item === 'string' ? '' : item.caption ?? item.alt
  const prevDisabled = !loop && active === 0
  const nextDisabled = !loop && active === last
  const src = typeof item === 'string' ? item : item.src
  const id = typeof item === 'string' ? undefined : item.id
  const [zoom, setZoom] = useState(1)
  const pinch = useRef<{ distance: number, zoom: number } | null>(null)
  const blockSwipe = useRef(false)
  const tap = useRef<{ time: number, x: number, y: number } | null>(null)

  useLayoutEffect(() => {
    setZoom(1)
    pinch.current = null
    tap.current = null
    blockSwipe.current = false
  }, [active, src, id, enabled, maxZoom, closeOnClickImage])

  function scale(value: number) {
    const next = Math.max(1, Math.min(maxZoom, value))
    if (next === zoom) { return }
    setZoom(next)
    props.onZoomChange?.(next, active)
  }

  function step(next: number) {
    tap.current = null
    pinch.current = null
    blockSwipe.current = false
    scale(next)
  }

  const touch: HostEventHandler = (event) => {
    event.stopPropagation()
    if (!enabled) { return }
    const list: unknown = Reflect.get(event.nativeEvent, 'touches') ?? event.detail.touches
    if (event.type === 'touchend' || event.type === 'touchcancel') {
      pinch.current = null
      if (event.type === 'touchcancel') { tap.current = null }
      return
    }
    if (!Array.isArray(list)) { return }
    if (event.type === 'touchstart') {
      blockSwipe.current = list.length > 1
      pinch.current = null
      if (list.length > 1) { tap.current = null }
      if (list.length !== 2) { return }
      const distance = separation(list[0], list[1])
      if (distance > 0) { pinch.current = { distance, zoom } }
      return
    }
    const start = pinch.current
    if (start && list.length === 2) {
      const distance = separation(list[0], list[1])
      if (distance > 0) { scale(start.zoom * distance / start.distance) }
    }
  }

  const tapImage: HostEventHandler = ({ detail, nativeEvent }) => {
    if (blockSwipe.current) { return }
    if (closeOnClickImage) { close(active); return }
    const stamp: unknown = Reflect.get(nativeEvent, 'timeStamp')
    const time = typeof stamp === 'number' && Number.isFinite(stamp) ? stamp : Date.now()
    const x = typeof detail.x === 'number' ? detail.x : 0
    const y = typeof detail.y === 'number' ? detail.y : 0
    const lastTap = tap.current
    if (lastTap && time >= lastTap.time && time - lastTap.time <= 300 && Math.hypot(lastTap.x - x, lastTap.y - y) <= 32) {
      step(zoom > 1 ? 1 : 2)
    }
    else { tap.current = { time, x, y } }
  }

  useLayoutEffect(() => {
    if (current == null && active !== selected) { cursor.onUpdate(active) }
  }, [active, current, cursor, selected])

  return (
    <NativeModalView
      id={props.id}
      className={cn('varo-image-preview', props.className)}
      value={modalFields}
      style={zIndex == null ? style : mergeStyle({ 'z-index': String(zIndex) }, style)}
      onTap={stopGesture}
      onTouchStart={touch}
      onTouchMove={touch}
      onTouchEnd={touch}
      onTouchCancel={touch}
    >
      <View className="varo-image-preview__header">
        {props.showIndex !== false && <Text className="varo-image-preview__counter">{`${active + 1} / ${images.length}`}</Text>}
        {enabled && (
          <>
            <Button
              key={`out:${active}:${id}:${src}`}
              className="varo-image-preview__zoom-out"
              disabled={zoom <= 1}
              onTap={zoom <= 1 ? undefined : () => step(zoom - 1)}
            >
              {props.zoomOutText ?? messages.zoomOut}
            </Button>
            <Text className="varo-image-preview__zoom">{`${Math.round(zoom * 100)}%`}</Text>
            <Button
              key={`in:${active}:${id}:${src}`}
              className="varo-image-preview__zoom-in"
              disabled={zoom >= maxZoom}
              onTap={zoom >= maxZoom ? undefined : () => step(zoom + 1)}
            >
              {props.zoomInText ?? messages.zoomIn}
            </Button>
          </>
        )}
        <Button className="varo-image-preview__close" onTap={() => close(active)}>
          <VIcon name="close" size={18} />
          <Text>{props.closeText ?? messages.close}</Text>
        </Button>
      </View>
      <VSwiper
        ref={swiper}
        className="varo-image-preview__swiper"
        ariaLabel={props.ariaLabel ?? (locale === 'en-US' ? 'Image preview' : '图片预览')}
        current={active}
        height="100%"
        loop={loop}
        duration={props.duration ?? (reducedMotion ? 0 : undefined)}
        onChange={(index, source) => {
          // The controlled swiper writes our position back after a declined native move.
          if (source === 'touch' && (zoom > 1 || blockSwipe.current)) { return }
          cursor.onUpdate(index)
          props.onChange?.(index, source)
        }}
      >
        {images.map((entry, index) => {
          const info = typeof entry === 'string' ? undefined : entry
          const src = typeof entry === 'string' ? entry : entry.src
          if (!src.trim()) { throw new TypeError('VImagePreview requires non-empty image sources') }
          if (info?.id != null && !info.id.trim()) { throw new TypeError('VImagePreview requires non-empty image IDs') }
          // Never reuse a positional slide's identity for a numeric string ID.
          const key = info?.id == null ? `index:${index}` : `id:${info.id}`
          const distance = Math.abs(index - active)
          return (
            <VSwiperItem key={key} className="varo-image-preview__slide">
              {(distance <= 1 || (loop && distance === last)) && (
                <PreviewSlide
                  key={src}
                  src={src}
                  alt={info?.alt ?? info?.caption ?? ''}
                  index={index}
                  loadingText={props.loadingText ?? messages.loading}
                  retryText={props.retryText ?? messages.retry}
                  zoom={index === active ? zoom : 1}
                  tapAction={index === active ? tapAction : 'static'}
                  onClick={tapImage}
                  onError={props.onError}
                  onLoad={props.onLoad}
                />
              )}
            </VSwiperItem>
          )
        })}
      </VSwiper>
      <View className="varo-image-preview__footer">
        {last > 0 && (
          <Button className="varo-image-preview__prev" disabled={prevDisabled} onTap={prevDisabled ? undefined : () => swiper.current?.prev()}>
            <VIcon name="chevron-left" size={18} />
            <Text>{props.prevText ?? messages.previous}</Text>
          </Button>
        )}
        <Text className="varo-image-preview__caption">{caption}</Text>
        {last > 0 && (
          <Button className="varo-image-preview__next" disabled={nextDisabled} onTap={nextDisabled ? undefined : () => swiper.current?.next()}>
            <Text>{props.nextText ?? messages.next}</Text>
            <VIcon name="chevron-right" size={18} />
          </Button>
        )}
      </View>
    </NativeModalView>
  )
}

export function VImagePreview(props: VImagePreviewProps) {
  const visible = useControllableValue(props.visible, props.defaultVisible ?? false, props.onVisibleChange)
  if (!visible.value.value || !props.images.length) { return null }
  if (props.zIndex != null && !Number.isSafeInteger(props.zIndex)) {
    throw new RangeError('VImagePreview zIndex must be an integer')
  }
  return (
    <Gallery
      {...props}
      close={(index) => {
        visible.onUpdate(false)
        props.onClose?.(index)
      }}
    />
  )
}
