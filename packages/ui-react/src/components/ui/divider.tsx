// Generated from registry/components/divider/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { cssValue, mergeStyle } from '../../lib/varo-style'

export interface VDividerProps {
  children?: ReactNode
  className?: ClassValue
  contentPosition?: 'left' | 'center' | 'right'
  dashed?: boolean
  hairline?: boolean
  id?: string
  lineColor?: string
  spacing?: number | string
  style?: MiniProgramHostProps['style']
  textColor?: string
  vertical?: boolean
}

export function VDivider({
  children,
  className,
  contentPosition = 'center',
  dashed = false,
  hairline = true,
  id,
  lineColor,
  spacing,
  style,
  textColor,
  vertical = false,
}: VDividerProps) {
  let rootStyle = style
  if (lineColor != null || spacing != null || textColor != null) {
    const base: Record<string, string> = {}
    if (lineColor != null) { base['--varo-divider-line-color'] = cssValue(lineColor) }
    if (textColor != null) { base['--varo-divider-text-color'] = cssValue(textColor) }
    if (spacing != null && spacing !== '') {
      base['--varo-divider-spacing'] = typeof spacing === 'number' ? `${spacing}px` : cssValue(spacing)
    }
    rootStyle = mergeStyle(base, style)
  }
  return (
    <View
      id={id}
      className={cn(
        'varo-divider',
        `varo-content-position-${contentPosition}`,
        dashed && 'varo-dashed-true',
        !hairline && 'varo-hairline-false',
        vertical && 'varo-vertical-true',
        className,
      )}
      style={rootStyle}
    >
      {!vertical && children != null && <View className="varo-divider__text">{children}</View>}
    </View>
  )
}
