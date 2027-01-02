// Generated from registry/components/safe-area/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'

export interface VSafeAreaProps {
  as?: 'view' | 'text'
  children?: ReactNode
  className?: ClassValue
  edges?: readonly ('top' | 'right' | 'bottom' | 'left')[]
  id?: string
  style?: MiniProgramHostProps['style']
}

const defaultEdges = ['bottom'] as const

export function VSafeArea({ as, children, className, edges = defaultEdges, id, style }: VSafeAreaProps) {
  const Root = as === 'text' ? Text : View
  return (
    <Root
      id={id}
      className={cn(
        'varo-safe-area',
        edges.includes('top') && 'varo-top-true',
        edges.includes('right') && 'varo-right-true',
        edges.includes('bottom') && 'varo-bottom-true',
        edges.includes('left') && 'varo-left-true',
        className,
      )}
      style={style}
    >
      {children}
    </Root>
  )
}
