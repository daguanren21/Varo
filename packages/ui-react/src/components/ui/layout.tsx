// Generated from registry/components/layout/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { SizeValue } from './layout-utils'
import { View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { cssValue, mergeStyle } from '../../lib/varo-style'
import { normalizeGutter } from './layout-utils'

export interface VRowProps {
  align?: 'top' | 'middle' | 'bottom' | 'stretch'
  children?: ReactNode
  className?: ClassValue
  gutter?: SizeValue | readonly [SizeValue, SizeValue]
  id?: string
  justify?: 'start' | 'end' | 'center' | 'space-around' | 'space-between'
  style?: MiniProgramHostProps['style']
  wrap?: boolean
}

export interface VColProps {
  children?: ReactNode
  className?: ClassValue
  id?: string
  offset?: number | string
  span?: number | string
  style?: MiniProgramHostProps['style']
}

export function VRow({
  align = 'top',
  children,
  className,
  gutter,
  id,
  justify = 'start',
  style,
  wrap = true,
}: VRowProps) {
  const x = cssValue(normalizeGutter(typeof gutter === 'object' ? gutter[0] : gutter), '0px')
  const y = typeof gutter === 'object' ? cssValue(normalizeGutter(gutter[1]), '0px') : x
  return (
    <View
      id={id}
      className={cn('varo-row', `varo-align-${align}`, `varo-justify-${justify}`, `varo-wrap-${wrap}`, className)}
      style={mergeStyle({ '--varo-row-gutter-x': x, '--varo-row-gutter-y': y }, style)}
    >
      {children}
    </View>
  )
}

export function VCol({ children, className, id, offset = 0, span = 24, style }: VColProps) {
  const width = Math.trunc(Number(span))
  const start = Math.trunc(Number(offset))
  const columns = Number.isFinite(width) ? Math.max(1, Math.min(24, width)) : 24
  const indent = Number.isFinite(start) ? Math.max(0, Math.min(24 - columns, start)) : 0
  return (
    <View
      id={id}
      className={cn('varo-col', className)}
      style={mergeStyle({ '--varo-col-span': String(columns), '--varo-col-offset': String(indent) }, style)}
    >
      {children}
    </View>
  )
}
