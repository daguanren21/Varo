// Generated from registry/components/list/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Button, View } from '@weapp-vite/react'
import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef } from 'react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useReachBottom } from '../../lib/varo-react-page'
import { VLoading } from './loading'

export interface VListProps {
  autoLoad?: boolean | 'page'
  children?: ReactNode
  className?: ClassValue
  dataLength?: number
  disabled?: boolean
  errorText?: string
  finished?: boolean
  finishedText?: string
  id?: string
  immediate?: boolean
  loading?: boolean
  loadingText?: string
  loadText?: string
  lowerThreshold?: number
  onLoad?: () => void
  onRetry?: () => void
  style?: MiniProgramHostProps['style']
}

function PageEnd({ request }: { request: () => void }) {
  useReachBottom(request)
  return null
}

export function VList({
  autoLoad = true,
  children,
  className,
  dataLength,
  disabled,
  errorText,
  finished = false,
  finishedText,
  id,
  immediate = true,
  loading = false,
  loadingText,
  loadText,
  lowerThreshold = 80,
  onLoad,
  onRetry,
  style,
}: VListProps) {
  const { messages } = useVaroConfig()
  const uniqueId = useId()
  const requested = useRef(false)
  const initial = useRef(true)
  const failed = Boolean(errorText)
  const canLoad = Boolean(onLoad && !disabled && !loading && !finished && !failed)

  const sentinel = autoLoad === true && canLoad ? `varo-list-${uniqueId.replace(/[^\w-]/g, '')}` : undefined

  // A tap and an end event may arrive before the parent commits loading or new rows.
  useLayoutEffect(() => {
    requested.current = false
  }, [loading, finished, failed, dataLength])

  function request() {
    if (!canLoad || requested.current) { return }
    requested.current = true
    onLoad?.()
  }
  const loadFromViewport = useEffectEvent(request)
  useEffect(() => {
    if (initial.current) {
      initial.current = false
      if (immediate) { loadFromViewport() }
    }
    if (!sentinel || requested.current || typeof wx === 'undefined' || !wx.createIntersectionObserver) { return }
    const pages = getCurrentPages()
    const page = pages[pages.length - 1]
    if (!page) { return }
    const observer = wx.createIntersectionObserver(page)
    let active = true
    wx.nextTick(() => {
      if (!active) { return }
      observer.relativeToViewport({ bottom: lowerThreshold }).observe(`#${sentinel}`, ({ intersectionRatio }) => {
        if (active && intersectionRatio > 0) { loadFromViewport() }
      })
    })
    return () => {
      active = false
      observer.disconnect()
    }
  }, [dataLength, immediate, lowerThreshold, sentinel])

  let footer: ReactNode
  if (loading) {
    footer = <VLoading size="sm" text={loadingText ?? messages.loading} />
  }
  else if (errorText) {
    const retry = onRetry ?? onLoad
    footer = (
      <Button
        className="varo-list__retry"
        disabled={disabled || !retry}
        onTap={() => {
          if (disabled || !retry || requested.current) { return }
          requested.current = true
          retry()
        }}
      >
        {errorText}
      </Button>
    )
  }
  else if (finished) {
    footer = finishedText ?? messages.noMore
  }
  else if (onLoad) {
    footer = <Button className="varo-list__more" disabled={disabled} onTap={request}>{loadText ?? messages.loadMore}</Button>
  }

  return (
    <View id={id} className={cn('varo-list', finished && 'varo-finished-true', className)} style={style}>
      {children}
      {autoLoad === 'page' && <PageEnd request={request} />}
      {sentinel && <View id={sentinel} className="varo-list__sentinel" />}
      {footer && <View className="varo-list__footer">{footer}</View>}
    </View>
  )
}
