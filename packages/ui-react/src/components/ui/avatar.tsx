// Generated from registry/components/avatar/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { cssSize, mergeStyle } from '../../lib/varo-style'

export interface VAvatarProps {
  alt?: string
  children?: ReactNode
  className?: ClassValue
  fallback?: string
  id?: string
  shape?: 'circle' | 'rounded' | 'square'
  size?: number | string
  src?: string
  style?: MiniProgramHostProps['style']
}

export interface VAvatarGroupItem {
  alt?: string
  fallback?: string
  id: string | number
  src?: string
}

export interface VAvatarGroupProps {
  className?: ClassValue
  id?: string
  items?: readonly VAvatarGroupItem[]
  max?: number
  overlap?: number | string
  size?: number | string
  style?: MiniProgramHostProps['style']
}

// Mini programs need not expose URL. Accept DNS labels and a CSS-safe, encoded URL tail only.
const imageSource = /^https:\/\/(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)*[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?::(\d{1,5}))?(?:[/?#](?:[\w.~!$&+,=:@/?#-]|%[\da-f]{2})*)?$/i

function canDisplay(src: string) {
  const match = imageSource.exec(src)
  return match != null && (match[1] == null || Number(match[1]) <= 65535)
}

export function VAvatar({ alt, children, className, fallback, id, shape = 'circle', size = 40, src, style }: VAvatarProps) {
  const dimension = cssSize(size, 40)
  return (
    <View
      id={id}
      className={cn('varo-avatar', `varo-shape-${shape}`, className)}
      style={mergeStyle({ width: dimension, height: dimension }, style)}
    >
      {children ?? <Text className="varo-avatar__fallback">{fallback ?? alt}</Text>}
      {src && canDisplay(src) && (
        <View className="varo-avatar__image" style={{ 'background-image': `url("${src}")` }} />
      )}
    </View>
  )
}

export function VAvatarGroup({ className, id, items = [], max, overlap = 10, size = 40, style }: VAvatarGroupProps) {
  const count = max == null || Number.isNaN(max) ? items.length : Math.min(items.length, Math.max(0, Math.trunc(max)))
  const hidden = items.length - count
  const overflowSize = hidden > 0 ? cssSize(size, 40) : undefined
  return (
    <View
      id={id}
      className={cn('varo-avatar-group', className)}
      style={mergeStyle({ '--varo-avatar-group-overlap': cssSize(overlap, 10) }, style)}
    >
      {Array.from({ length: count }, (_, index) => {
        const item = items[index]
        return (
          <VAvatar
            key={item.id}
            className="varo-avatar-group__item"
            alt={item.alt}
            fallback={item.fallback}
            size={size}
            src={item.src}
          />
        )
      })}
      {hidden > 0 && (
        <View className="varo-avatar-group__more" style={{ width: overflowSize, height: overflowSize }}>{`+${hidden}`}</View>
      )}
    </View>
  )
}
