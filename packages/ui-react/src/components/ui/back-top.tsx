// Generated from registry/components/back-top/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text } from '@weapp-vite/react'
import { useLayoutEffect, useRef } from 'react'
import { cn } from '../../lib/cn'
import { usePageScrollThreshold } from '../../lib/varo-react-page'
import { cssSize, mergeStyle } from '../../lib/varo-style'
import { VIcon } from './icon'

interface BackTopProps {
  bottom?: number | string
  children?: ReactNode
  className?: ClassValue
  disabled?: boolean
  duration?: number
  id?: string
  onClick?: HostEventHandler
  onError?: (error: Error) => void
  right?: number | string
  style?: MiniProgramHostProps['style']
  threshold?: number
  zIndex?: number
}

export type VBackTopProps = BackTopProps & (
  | { scrollTop?: never, onScrollToTop?: never }
  | { scrollTop: number, onScrollToTop: (duration: number) => void }
)

function positionStyle({ bottom, right, zIndex, style }: BackTopProps) {
  if (bottom == null && right == null && zIndex == null) { return style }
  const position: Record<string, string> = {}
  if (bottom != null) { position['--varo-back-top-bottom'] = cssSize(bottom, 16) }
  if (right != null) { position['--varo-back-top-right'] = cssSize(right, 16) }
  if (zIndex != null && Number.isFinite(zIndex)) { position['z-index'] = String(Math.trunc(zIndex)) }
  return mergeStyle(position, style)
}

function BackTopButton(props: BackTopProps & { onTap: HostEventHandler }) {
  const { children, className, disabled, id, onTap } = props
  return (
    <Button
      id={id}
      className={cn('varo-back-top', disabled && 'varo-disabled-true', className)}
      style={positionStyle(props)}
      disabled={disabled}
      onTap={disabled ? undefined : onTap}
    >
      {children ?? (
        <>
          <VIcon name="chevron-up" size={18} />
          <Text className="varo-back-top__label">顶部</Text>
        </>
      )}
    </Button>
  )
}

function PageButton(props: BackTopProps) {
  const { duration = 300, onClick, onError } = props
  const pending = useRef<(() => void) | null>(null)
  useLayoutEffect(() => () => { pending.current = null }, [])

  const tap: HostEventHandler = (event) => {
    if (pending.current) { return }
    // A late callback must not affect a retry, a hidden page, or a new instance.
    const finish = (error?: Error) => {
      if (pending.current !== finish) { return }
      pending.current = null
      if (error) { onError?.(error) }
    }
    pending.current = finish
    try {
      if (typeof wx === 'undefined' || typeof wx.pageScrollTo !== 'function') {
        throw new Error('wx.pageScrollTo is unavailable')
      }
      wx.pageScrollTo({
        scrollTop: 0,
        duration,
        success: () => finish(),
        fail: result => finish(new Error(result.errMsg)),
      })
    }
    catch (error) {
      // Don't catch errors raised by caller code inside synchronous host callbacks.
      if (pending.current !== finish) { throw error }
      pending.current = null
      if (!onError) { throw error }
      onError(error instanceof Error ? error : new Error(String(error)))
    }
    onClick?.(event)
  }
  return <BackTopButton {...props} onTap={tap} />
}

function PageBackTop(props: BackTopProps) {
  return usePageScrollThreshold(props.threshold ?? 200) ? <PageButton {...props} /> : null
}

export function VBackTop(props: VBackTopProps) {
  const { duration = 300, scrollTop, onScrollToTop, threshold = 200 } = props
  if (!Number.isFinite(duration) || duration < 0) { throw new RangeError('VBackTop duration must be a non-negative finite number') }
  if (scrollTop === undefined && onScrollToTop === undefined) { return <PageBackTop {...props} /> }
  if (typeof scrollTop !== 'number' || !Number.isFinite(scrollTop) || typeof onScrollToTop !== 'function') {
    throw new TypeError('VBackTop requires both a finite scrollTop and onScrollToTop for a custom scroll container')
  }
  if (!Number.isFinite(threshold) || threshold < 0) { throw new RangeError('VBackTop threshold must be a non-negative finite number') }
  if (scrollTop <= 0 || scrollTop < threshold) { return null }
  return (
    <BackTopButton
      {...props}
      onTap={(event) => {
        onScrollToTop(duration)
        props.onClick?.(event)
      }}
    />
  )
}
