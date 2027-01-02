// Generated from registry/components/progress/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { cssSize, mergeStyle } from '../../lib/varo-style'

export interface VProgressProps {
  children?: ReactNode
  className?: ClassValue
  id?: string
  percentage?: number
  showText?: boolean
  size?: number | string
  status?: 'default' | 'active' | 'success' | 'warning' | 'danger'
  strokeWidth?: number
  style?: MiniProgramHostProps['style']
  type?: 'line' | 'circle'
}

export function VProgress({
  children,
  className,
  id,
  percentage = 0,
  showText = true,
  size = 96,
  status = 'default',
  strokeWidth = 8,
  style,
  type = 'line',
}: VProgressProps) {
  const value = Number.isFinite(percentage) ? Math.min(100, Math.max(0, percentage)) : 0
  const circle = type === 'circle'
  const base: Record<string, string> = {
    '--varo-progress-value': circle ? `${value * 3.6}deg` : `${value}%`,
    '--varo-progress-stroke': `${strokeWidth}px`,
  }
  if (circle) {
    const dimension = cssSize(size, 96)
    base.width = dimension
    base.height = dimension
  }
  return (
    <View
      id={id}
      className={cn('varo-progress', `varo-type-${type}`, `varo-status-${status}`, className)}
      style={mergeStyle(base, style)}
    >
      {circle
        ? (
            <View className="varo-progress__circle" />
          )
        : (
            <View className="varo-progress__track">
              <View className="varo-progress__bar" />
            </View>
          )}
      {showText && <View className="varo-progress__text">{children ?? `${value}%`}</View>}
    </View>
  )
}
