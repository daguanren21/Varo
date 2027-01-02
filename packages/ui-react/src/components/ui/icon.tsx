// Generated from registry/components/icon/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { IconTone } from './icon-paths'
import { View } from '@weapp-vite/react'
import { useMemo } from 'react'
import { cn } from '../../lib/cn'
import { cssSize, cssValue, mergeStyle } from '../../lib/varo-style'
import { iconMask } from './icon-paths'

export type { IconName, IconTone } from './icon-paths'

export interface VIconProps {
  children?: ReactNode
  className?: ClassValue
  color?: string
  id?: string
  name?: string
  size?: number | string
  spin?: boolean
  style?: MiniProgramHostProps['style']
  tone?: IconTone
}

export function VIcon({ children, className, color, id, name, size = 16, spin, style, tone = 'default' }: VIconProps) {
  const dimension = cssSize(size, 16)
  const source = children == null ? name : undefined
  const mask = useMemo(() => source && iconMask(source), [source])
  const base: Record<string, string> = { 'width': dimension, 'height': dimension, 'font-size': dimension }
  const tint = cssValue(color)
  if (tint) { base.color = tint }
  if (mask) { base['--varo-icon-mask'] = mask }
  return (
    <View
      id={id}
      className={cn('varo-icon', `varo-tone-${tone}`, spin && 'varo-spin-true', mask && 'varo-icon--masked', className)}
      style={mergeStyle(base, style)}
    >
      {children}
    </View>
  )
}
