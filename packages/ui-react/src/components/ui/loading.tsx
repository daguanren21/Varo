// Generated from registry/components/loading/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'

export interface VLoadingProps {
  children?: ReactNode
  className?: ClassValue
  id?: string
  size?: 'sm' | 'md' | 'lg'
  style?: MiniProgramHostProps['style']
  text?: string
  tone?: 'default' | 'primary' | 'success' | 'warning' | 'danger'
}

export function VLoading({
  children,
  className,
  id,
  size,
  style,
  text,
  tone = 'default',
}: VLoadingProps) {
  const config = useVaroConfig()
  return (
    <View
      id={id}
      className={cn('varo-loading', `varo-size-${size ?? config.size ?? 'md'}`, `varo-tone-${tone}`, className)}
      style={style}
    >
      <View className="varo-loading__spinner" />
      {children ?? text}
    </View>
  )
}
