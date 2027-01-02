// Generated from registry/components/pull-refresh/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { View } from '@weapp-vite/react'
import { useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { NativeScrollView } from '../../lib/varo-react-host'
import { cssSize, mergeStyle } from '../../lib/varo-style'

export interface VPullRefreshProps {
  children?: ReactNode
  className?: ClassValue
  disabled?: boolean
  height?: number | string
  id?: string
  loading?: boolean
  loadingText?: string
  onRefresh?: () => void
  style?: MiniProgramHostProps['style']
  threshold?: number
}

export function VPullRefresh({
  children,
  className,
  disabled = false,
  height = 324,
  id,
  loading = false,
  loadingText = '加载中',
  onRefresh,
  style,
  threshold = 64,
}: VPullRefreshProps) {
  const requested = useRef(false)
  const [triggered, setTriggered] = useState(false)

  function restore() {
    requested.current = false
  }
  useLayoutEffect(restore, [disabled, loading])
  // Native has already started refreshing. Send a true → false transition even
  // if the parent declines the request and loading stays false.
  useLayoutEffect(() => {
    if (triggered) { setTriggered(false) }
  }, [triggered])

  return (
    <NativeScrollView
      id={id}
      className={cn('varo-pull-refresh', `varo-disabled-${disabled}`, loading ? 'varo-state-loading' : 'varo-state-idle', className)}
      style={mergeStyle({ height: cssSize(height, 324) }, style)}
      value={{ refresherEnabled: !disabled, refresherThreshold: threshold, refresherTriggered: loading || triggered }}
      onRefresherRefresh={({ target, currentTarget }) => {
        if (target !== currentTarget || disabled || loading || requested.current) { return }
        requested.current = true
        setTriggered(true)
        onRefresh?.()
      }}
      onRefresherRestore={restore}
      onRefresherAbort={restore}
    >
      {children}
      {loading && <View className="varo-pull-refresh__native-status">{loadingText}</View>}
    </NativeScrollView>
  )
}
