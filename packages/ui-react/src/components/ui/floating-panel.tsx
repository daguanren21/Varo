// Generated from registry/components/floating-panel/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useControllableValue } from '../../lib/varo-primitives'
import { NativeModalView, NativeScrollView, NativeTouchView } from '../../lib/varo-react-host'
import { mergeStyle } from '../../lib/varo-style'
import { useDragGesture } from './drag-gesture'

export interface VFloatingPanelProps {
  children?: ReactNode
  className?: ClassValue
  defaultHeight?: number
  /** Strictly increasing heights in px, including the handle. */
  detents?: readonly number[]
  disabled?: boolean
  handleText?: string
  height?: number
  id?: string
  onHeightChange?: (height: number) => void
  style?: MiniProgramHostProps['style']
}

const defaults = [96, 240, 420]

export function VFloatingPanel({
  children,
  className,
  defaultHeight,
  detents = defaults,
  disabled,
  handleText,
  height,
  id,
  onHeightChange,
  style,
}: VFloatingPanelProps) {
  if (detents.length < 2 || detents.some((n, i) => !Number.isFinite(n) || n < 44 || (i > 0 && n <= detents[i - 1]))) {
    throw new RangeError('VFloatingPanel requires at least two increasing detents of 44px or more')
  }
  const { messages } = useVaroConfig()
  const state = useControllableValue(height, defaultHeight ?? detents[0], onHeightChange)
  if (!Number.isFinite(state.value.value)) { throw new RangeError('VFloatingPanel requires a finite height') }
  function nearest(target: number) {
    return detents.reduce((a, b) => Math.abs(b - target) < Math.abs(a - target) ? b : a)
  }
  const resting = nearest(state.value.value)
  const last = detents[detents.length - 1]
  const { bindings, current } = useDragGesture({
    axis: 'y',
    bounds: { left: 0, right: 0, top: -last, bottom: -detents[0] },
    disabled,
    position: { x: 0, y: -resting },
    revision: `${height ?? ''}:${detents.join(',')}`,
    onPositionChange: ({ y }) => {
      const next = nearest(-y)
      if (next !== resting) { state.onUpdate(next) }
    },
    onClick: () => state.onUpdate(detents[detents.indexOf(resting) + 1] ?? detents[0]),
  })
  const Handle = disabled ? NativeTouchView : NativeModalView
  return (
    <View id={id} className={cn('varo-floating-panel', className)} style={mergeStyle({ height: `${-current.y}px` }, style)}>
      <Handle className={cn('varo-floating-panel__handle', disabled && 'varo-disabled-true')} value={{}} {...bindings}>
        <View className="varo-floating-panel__grip" />
        <Text>{handleText ?? (resting === last ? messages.collapse : messages.expand)}</Text>
      </Handle>
      <NativeScrollView className="varo-floating-panel__body" value={{}}>{children}</NativeScrollView>
    </View>
  )
}
