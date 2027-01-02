// Generated from registry/components/badge/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'

export interface VBadgeProps {
  children?: ReactNode
  className?: ClassValue
  content?: number | string
  dot?: boolean
  id?: string
  max?: number
  showZero?: boolean
  style?: MiniProgramHostProps['style']
  tone?: 'default' | 'primary' | 'success' | 'warning' | 'danger'
  variant?: 'solid' | 'soft' | 'outline'
}

export function VBadge({
  children,
  className,
  content,
  dot = false,
  id,
  max = 99,
  showZero = false,
  style,
  tone = 'danger',
  variant = 'solid',
}: VBadgeProps) {
  const label = children ?? content
  if (!dot && (label == null || typeof label === 'boolean' || (!showZero && label === 0))) {
    return null
  }
  return (
    <View
      id={id}
      className={cn(
        'varo-badge',
        `varo-tone-${tone}`,
        `varo-variant-${variant}`,
        dot && 'varo-dot-true',
        className,
      )}
      style={style}
    >
      {!dot && (typeof label === 'number' && label > max ? `${max}+` : label)}
    </View>
  )
}
