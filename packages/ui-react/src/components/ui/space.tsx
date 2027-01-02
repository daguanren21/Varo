// Generated from registry/components/space/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { cssValue, mergeStyle } from '../../lib/varo-style'

type Gap = number | string

export interface VSpaceProps {
  align?: 'start' | 'end' | 'center' | 'baseline' | 'stretch'
  children?: ReactNode
  className?: ClassValue
  direction?: 'horizontal' | 'vertical'
  fill?: boolean
  gap?: Gap | readonly [Gap, Gap]
  id?: string
  justify?: 'start' | 'end' | 'center' | 'space-around' | 'space-between' | 'space-evenly'
  style?: MiniProgramHostProps['style']
  wrap?: boolean
}

function gapSize(value: Gap) {
  return typeof value === 'number' ? `${value}px` : cssValue(value)
}

export function VSpace({
  align = 'start',
  children,
  className,
  direction = 'horizontal',
  fill = false,
  gap,
  id,
  justify = 'start',
  style,
  wrap = false,
}: VSpaceProps) {
  let rootStyle = style
  if (gap != null && gap !== '') {
    const x = gapSize(typeof gap === 'object' ? gap[0] : gap)
    const y = typeof gap === 'object' ? gapSize(gap[1]) : x
    rootStyle = mergeStyle({ '--varo-space-gap-x': x, '--varo-space-gap-y': y }, style)
  }
  return (
    <View
      id={id}
      className={cn(
        'varo-space',
        `varo-direction-${direction}`,
        `varo-align-${align}`,
        `varo-justify-${justify}`,
        wrap && 'varo-wrap-true',
        fill && 'varo-fill-true',
        className,
      )}
      style={rootStyle}
    >
      {children}
    </View>
  )
}
