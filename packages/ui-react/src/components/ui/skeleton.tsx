// Generated from registry/components/skeleton/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { View } from '@weapp-vite/react'
import { useEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { cssValue } from '../../lib/varo-style'

export interface VSkeletonProps {
  animated?: boolean
  avatar?: boolean
  children?: ReactNode
  className?: ClassValue
  contentFade?: boolean
  delay?: number
  id?: string
  loading?: boolean
  media?: 'image' | 'none' | 'video'
  mediaRatio?: string
  round?: boolean
  rows?: number
  style?: MiniProgramHostProps['style']
  title?: boolean
}

export function VSkeleton(props: VSkeletonProps) {
  if (props.loading === false) {
    return (
      <View
        id={props.id}
        className={cn('varo-skeleton__loaded varo-state-loaded', props.contentFade !== false && 'varo-fade-true', props.className)}
        style={props.style}
      >
        {props.children}
      </View>
    )
  }

  const delay = props.delay ?? 180
  const wait = Number.isFinite(delay) ? Math.max(0, delay) : 0
  // Each loading cycle and delay gets a fresh timer and cannot inherit a previous reveal.
  return <SkeletonPlaceholder key={wait} {...props} delay={wait} />
}

function SkeletonPlaceholder({
  animated = true,
  avatar = false,
  className,
  delay = 0,
  id,
  media = 'none',
  mediaRatio = '16 / 9',
  round = false,
  rows = 3,
  style,
  title = true,
}: VSkeletonProps) {
  const [visible, setVisible] = useState(delay === 0)
  useEffect(() => {
    if (!delay) { return }
    const timer = setTimeout(setVisible, delay, true)
    return () => clearTimeout(timer)
  }, [delay])

  if (!visible) {
    return (
      <View
        id={id}
        className={cn('varo-skeleton varo-skeleton--pending varo-state-pending', `varo-media-${media}`, className)}
        style={style}
      />
    )
  }

  const count = Number.isFinite(rows) ? Math.max(0, Math.floor(rows)) : 0
  return (
    <View
      id={id}
      className={cn(
        'varo-skeleton varo-state-visible',
        `varo-media-${media}`,
        animated && 'varo-animated-true',
        round && 'varo-round-true',
        className,
      )}
      style={style}
    >
      {media !== 'none' && (
        <View className={`varo-skeleton__media varo-kind-${media}`} style={{ aspectRatio: cssValue(mediaRatio, '16 / 9') }} />
      )}
      <View className="varo-skeleton__body">
        {avatar && <View className="varo-skeleton__avatar" />}
        <View className="varo-skeleton__content">
          {title && <View className="varo-skeleton__title" />}
          {Array.from({ length: count }, (_, index) => (
            <View key={index} className="varo-skeleton__row" style={index === count - 1 ? 'width:64%' : undefined} />
          ))}
        </View>
      </View>
    </View>
  )
}
