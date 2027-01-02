// Generated from registry/components/watermark/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { cssValue, mergeStyle } from '../../lib/varo-style'

export interface VWatermarkProps {
  children?: ReactNode
  className?: ClassValue
  color?: string
  content?: string
  fontSize?: number
  fontWeight?: number | string
  gapX?: number
  gapY?: number
  id?: string
  offsetX?: number
  offsetY?: number
  opacity?: number
  rotate?: number
  style?: MiniProgramHostProps['style']
  zIndex?: number
}

function finite(value: number | undefined, fallback: number) {
  return value != null && Number.isFinite(value) ? value : fallback
}

function offset(value: number | undefined, gap: number) {
  const phase = ((finite(value, 0) % gap) + gap) % gap
  return phase > gap / 2 ? phase - gap : phase
}

export function VWatermark(props: VWatermarkProps) {
  const { children, className, content = 'Varo', fontWeight, id, style } = props
  // Keep at least four stretchable rows. Reduce copies of long labels instead
  // of truncating the text or putting it into a CSS string.
  const columns = content ? Math.max(1, Math.min(8, Math.floor(2048 / content.length))) : 0
  const gapX = Math.max(24, finite(props.gapX, 160))
  const gapY = Math.max(24, finite(props.gapY, 96))
  const rootStyle = columns === 0
    ? style
    : mergeStyle({
        '--varo-watermark-columns': String(columns),
        '--varo-watermark-color': cssValue(props.color, '#172033'),
        '--varo-watermark-font-size': `${Math.max(1, finite(props.fontSize, 14))}px`,
        '--varo-watermark-font-weight': typeof fontWeight === 'string' ? cssValue(fontWeight, '500') : String(finite(fontWeight, 500)),
        '--varo-watermark-gap-x': `${gapX}px`,
        '--varo-watermark-gap-y': `${gapY}px`,
        '--varo-watermark-offset-x': `${offset(props.offsetX, gapX)}px`,
        '--varo-watermark-offset-y': `${offset(props.offsetY, gapY)}px`,
        '--varo-watermark-opacity': String(Math.min(1, Math.max(0, finite(props.opacity, 0.12)))),
        '--varo-watermark-rotate': `${finite(props.rotate, -22)}deg`,
        '--varo-watermark-z-index': String(Math.trunc(finite(props.zIndex, 9))),
      }, style)

  return (
    <View id={id} className={cn('varo-watermark', className)} style={rootStyle}>
      {children}
      {columns > 0 && (
        <View className="varo-watermark__overlay">
          {Array.from({ length: columns * 4 }, (_, index) => (
            <Text key={index} className="varo-watermark__item">{content}</Text>
          ))}
        </View>
      )}
    </View>
  )
}
