// Generated from registry/components/empty/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'

export interface VEmptyProps {
  children?: ReactNode
  className?: ClassValue
  description?: ReactNode
  id?: string
  size?: 'sm' | 'md' | 'lg'
  style?: MiniProgramHostProps['style']
  title?: ReactNode
  visual?: ReactNode
}

export function VEmpty({
  children,
  className,
  description: supplied,
  id,
  size,
  style,
  title,
  visual,
}: VEmptyProps) {
  const config = useVaroConfig()
  const defaults = config.defaults.empty
  const description = supplied === undefined ? defaults?.description ?? config.messages.empty : supplied
  return (
    <View id={id} className={cn('varo-empty', `varo-size-${size ?? defaults?.size ?? config.size ?? 'md'}`, className)} style={style}>
      <View className="varo-empty__visual">
        {visual ?? <View className="varo-empty__icon" />}
      </View>
      {title != null && title !== '' && <View className="varo-empty__title">{title}</View>}
      {description != null && description !== '' && <View className="varo-empty__description">{description}</View>}
      {children != null && <View className="varo-empty__action">{children}</View>}
    </View>
  )
}
