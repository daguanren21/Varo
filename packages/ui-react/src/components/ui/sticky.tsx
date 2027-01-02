// Generated from registry/components/sticky/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { SizeValue } from './layout-utils'
import { View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { cssValue, mergeStyle } from '../../lib/varo-style'
import { normalizeSize } from './layout-utils'

export interface VStickyProps {
  children?: ReactNode
  className?: ClassValue
  disabled?: boolean
  id?: string
  offsetTop?: SizeValue
  style?: MiniProgramHostProps['style']
  zIndex?: number | string
}

export function VSticky({ children, className, disabled, id, offsetTop = 0, style, zIndex }: VStickyProps) {
  let rootStyle = style
  if (!disabled) {
    const offset = Number(offsetTop)
    const top = typeof offsetTop === 'string' && Number.isNaN(offset) ? cssValue(offsetTop, '0px') : offset
    const position: Record<string, string> = {
      position: 'sticky',
      top: typeof top === 'number' && !Number.isFinite(top) ? '0px' : normalizeSize(top) ?? '0px',
    }
    const layer = Number(zIndex)
    if (zIndex !== '' && Number.isFinite(layer)) {
      position['z-index'] = String(Math.trunc(layer))
    }
    rootStyle = mergeStyle(position, style)
  }
  return (
    <View id={id} className={cn('varo-sticky', disabled && 'varo-disabled-true', className)} style={rootStyle}>
      {children}
    </View>
  )
}
