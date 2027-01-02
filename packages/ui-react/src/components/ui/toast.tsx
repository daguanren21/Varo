// Generated from registry/components/toast/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'

type ToastPosition = 'top' | 'middle' | 'bottom'

export interface VToastProps {
  actionText?: string | number
  children?: ReactNode
  className?: ClassValue
  closeable?: boolean
  id?: string
  message?: string | number
  onAction?: () => void
  onClose?: () => void
  onVisibleChange?: (visible: boolean) => void
  position?: ToastPosition
  style?: MiniProgramHostProps['style']
  title?: string | number
  type?: 'text' | 'success' | 'warning' | 'danger' | 'loading'
  visible?: boolean
}

export interface VToastRegionProps {
  children?: ReactNode
  className?: ClassValue
  id?: string
  inline?: boolean
  position?: ToastPosition
  style?: MiniProgramHostProps['style']
}

export function VToast({
  actionText,
  children,
  className,
  closeable = false,
  id,
  message,
  onAction,
  onClose,
  onVisibleChange,
  position = 'middle',
  style,
  title,
  type = 'text',
  visible = false,
}: VToastProps) {
  if (!visible) { return null }

  return (
    <View
      id={id}
      className={cn('varo-toast', `varo-toast--${type}`, `varo-toast--${position}`, className)}
      style={style}
      onTap={event => event.stopPropagation()}
    >
      {type !== 'text' && (
        <View className="varo-toast__icon">
          {type === 'loading' && (
            <View className="varo-toast__spinner">
              <View className="varo-toast__spinner-track" />
              <View className="varo-toast__spinner-arc" />
            </View>
          )}
        </View>
      )}
      <View className="varo-toast__body varo-toast__message">
        {title != null && title !== '' && <Text className="varo-toast__title">{title}</Text>}
        {children ?? message}
      </View>
      {actionText != null && actionText !== '' && (
        <Button
          className="varo-toast__action"
          onTap={(event) => {
            event.stopPropagation()
            onAction?.()
          }}
        >
          {actionText}
        </Button>
      )}
      {closeable && (
        <Button
          className="varo-toast__close"
          onTap={(event) => {
            event.stopPropagation()
            onVisibleChange?.(false)
            onClose?.()
          }}
        />
      )}
    </View>
  )
}

export function VToastRegion({ children, className, id, inline = false, position = 'top', style }: VToastRegionProps) {
  return (
    <View
      id={id}
      className={cn('varo-toast-region', `varo-position-${position}`, inline && 'varo-inline-true', className)}
      style={style}
    >
      {children}
    </View>
  )
}
