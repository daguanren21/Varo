// Generated from registry/components/notice-bar/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Button, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'

export interface VNoticeBarProps {
  action?: ReactNode
  children?: ReactNode
  className?: ClassValue
  closeable?: boolean
  defaultVisible?: boolean
  icon?: ReactNode
  id?: string
  onClose?: HostEventHandler
  onVisibleChange?: (visible: boolean) => void
  scrollable?: boolean
  style?: MiniProgramHostProps['style']
  text?: string
  tone?: 'info' | 'success' | 'warning' | 'danger'
  visible?: boolean
  wrapable?: boolean
}

export function VNoticeBar({
  action,
  children,
  className,
  closeable = false,
  defaultVisible = true,
  icon,
  id,
  onClose,
  onVisibleChange,
  scrollable = false,
  style,
  text,
  tone = 'warning',
  visible,
  wrapable = false,
}: VNoticeBarProps) {
  const control = useControllableValue(visible, defaultVisible, onVisibleChange)
  if (!control.value.value) { return null }

  return (
    <View
      id={id}
      className={cn('varo-notice-bar', `varo-tone-${tone}`, `varo-wrapable-${wrapable}`, className)}
      style={style}
    >
      {icon ?? <View className="varo-notice-bar__icon" />}
      <View className="varo-notice-bar__viewport">
        <View className={cn('varo-notice-bar__content', scrollable && !wrapable && 'varo-notice-bar__content--scrolling')}>
          {children ?? text}
        </View>
      </View>
      {action ?? (closeable && (
        <Button
          className="varo-notice-bar__close"
          onTap={(event) => {
            event.stopPropagation()
            control.onUpdate(false)
            onClose?.(event)
          }}
        />
      ))}
    </View>
  )
}
