// Generated from registry/utils/react-host/varo-react-host.ts; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactElement } from 'react'
import { createElement } from 'react'

export interface KeyboardOptions {
  adjustPosition?: boolean
  confirmHold?: boolean
  cursorSpacing?: number
  holdKeyboard?: boolean
}

const keyboardDefaults: Required<KeyboardOptions> = Object.freeze({
  adjustPosition: true,
  confirmHold: false,
  cursorSpacing: 0,
  holdKeyboard: false,
})

export function keyboardFields(props?: KeyboardOptions): Required<KeyboardOptions> {
  if (!props) { return keyboardDefaults }
  const adjustPosition = props.adjustPosition ?? keyboardDefaults.adjustPosition
  const confirmHold = props.confirmHold ?? keyboardDefaults.confirmHold
  const cursorSpacing = props.cursorSpacing ?? keyboardDefaults.cursorSpacing
  const holdKeyboard = props.holdKeyboard ?? keyboardDefaults.holdKeyboard
  if (!Number.isFinite(cursorSpacing) || cursorSpacing < 0) {
    throw new RangeError('cursorSpacing must be a finite non-negative distance in px')
  }
  if (adjustPosition && !confirmHold && !cursorSpacing && !holdKeyboard) { return keyboardDefaults }
  return { adjustPosition, confirmHold, cursorSpacing, holdKeyboard }
}

type ConfirmType = 'send' | 'search' | 'next' | 'go' | 'done'

// Dynamic roots serialize the value field but omit arbitrary props. Keep the
// serializable payload separate from the event handlers retained by React.
export interface NativeFields {
  'robot-chat': { ariaLabel: string }
  'share-button': { ariaLabel: string }
  'text-input': Required<KeyboardOptions> & {
    text: string
    type: string
    password: boolean
    placeholder: string
    ariaLabel: string
    confirmType: ConfirmType
    maxLength: number
    focus: boolean
    autoFocus: boolean
    disabled: boolean
  }
  'image': { src: string, mode: string, alt: string, lazyLoad: boolean }
  'textarea': Required<KeyboardOptions> & {
    text: string
    confirmType: ConfirmType | 'return'
    placeholder: string
    disabled: boolean
    maxLength: number
    autoHeight: boolean
    focus: boolean
    ariaLabel: string
  }
  'slider': { min: number, max: number, step: number, current: number, disabled: boolean, showValue: boolean, ariaLabel: string }
  'scroll-view': {
    scrollX?: boolean
    scrollTop?: number
    scrollWithAnimation?: boolean
    refresherEnabled?: boolean
    refresherThreshold?: number
    refresherTriggered?: boolean
  }
  'swiper': {
    ariaLabel: string
    current: number
    autoplay: boolean
    interval: number
    duration: number
    circular: boolean
    vertical: boolean
    indicatorDots: boolean
  }
  'swiper-item': { itemId: string }
  'touch-view': Record<never, never>
  'modal-view': Record<never, never>
  'canvas': { canvasId: string, disableScroll: boolean, ariaLabel: string }
  'map': {
    latitude: number
    longitude: number
    scale: number
    minScale: number
    maxScale: number
    markers: readonly unknown[]
    polylines: readonly unknown[]
    circles: readonly unknown[]
    polygons: readonly unknown[]
    includePoints: readonly unknown[]
    showLocation: boolean
    showCompass: boolean
    showScale: boolean
    enableZoom: boolean
    enableScroll: boolean
    enableRotate: boolean
    enableSatellite: boolean
    enableTraffic: boolean
    rotate: number
    skew: number
    subkey: string
    ariaLabel: string
  }
}

type TouchEvents = 'TouchStart' | 'TouchMove' | 'TouchEnd' | 'TouchCancel'
export interface NativeEvents {
  'robot-chat': 'QueryCallback' | 'BackHome'
  'share-button': never
  'text-input': 'Input' | 'Change' | 'Focus' | 'Blur' | 'Confirm' | 'KeyboardHeightChange'
  'image': 'Load' | 'Error'
  'textarea': NativeEvents['text-input'] | 'LineChange'
  'slider': 'Change' | 'Changing'
  'scroll-view': 'Scroll' | 'RefresherRefresh' | 'RefresherRestore' | 'RefresherAbort' | 'ScrollToLower'
  'swiper': 'Change' | 'AnimationFinish'
  'swiper-item': never
  'touch-view': TouchEvents
  'modal-view': TouchEvents
  'canvas': TouchEvents | 'Error'
  'map': 'Updated' | 'RegionChange' | 'MarkerTap' | 'CalloutTap' | 'ControlTap' | 'LabelTap' | 'PoiTap' | 'AnchorPointTap' | 'Error'
}

type HostProps<K extends keyof NativeFields> = Pick<MiniProgramHostProps, 'id' | 'className' | 'style' | 'onTap'>
  & { value: NativeFields[K] }
  & { [E in NativeEvents[K] as `on${E}`]?: HostEventHandler }
  & (K extends 'map' ? { onBegin?: HostEventHandler, onEnd?: HostEventHandler } : unknown)
  & (K extends 'scroll-view' | 'touch-view' | 'modal-view' | 'map' | 'swiper' | 'swiper-item' | 'share-button' ? Pick<MiniProgramHostProps, 'children'> : unknown)

function host<K extends keyof NativeFields>(name: K) {
  const tag = `varo-${name}`
  return (props: HostProps<K>): ReactElement => createElement(tag, props)
}

export const NativeRobotChat = host('robot-chat')
export const NativeShareButton = host('share-button')
export const NativeTextInput = host('text-input')
export const NativeImage = host('image')
export const NativeTextarea = host('textarea')
export const NativeSlider = host('slider')
export const NativeScrollView = host('scroll-view')
export const NativeSwiper = host('swiper')
export const NativeSwiperItem = host('swiper-item')
export const NativeTouchView = host('touch-view')
export const NativeModalView = host('modal-view')
export const NativeCanvas = host('canvas')
export const NativeMap = host('map')
