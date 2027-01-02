// Generated from registry/components/card/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'

export interface VCardProps {
  children?: ReactNode
  className?: ClassValue
  description?: ReactNode
  disabled?: boolean
  footer?: ReactNode
  header?: ReactNode
  id?: string
  interactive?: boolean
  onClick?: HostEventHandler
  padding?: boolean
  style?: MiniProgramHostProps['style']
  title?: ReactNode
  variant?: 'default' | 'outline' | 'elevated' | 'muted' | 'accent' | 'selected'
}

export function VCard({
  children,
  className,
  description,
  disabled = false,
  footer,
  header,
  id,
  interactive = false,
  onClick,
  padding = true,
  style,
  title,
  variant = 'default',
}: VCardProps) {
  const clickable = interactive && !disabled
  return (
    <View
      id={id}
      className={cn(
        'varo-card varo-card__content',
        `varo-card--${variant}`,
        padding && 'varo-card--padded',
        clickable && 'varo-card--interactive',
        className,
      )}
      style={style}
      onTap={clickable ? onClick : undefined}
    >
      {(header != null || title != null || description != null) && (
        <View className="varo-card__header">
          {header ?? (
            <>
              {title != null && <View className="varo-card__title">{title}</View>}
              {description != null && <View className="varo-card__description">{description}</View>}
            </>
          )}
        </View>
      )}
      {children}
      {footer != null && <View className="varo-card__footer">{footer}</View>}
    </View>
  )
}
