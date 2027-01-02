// Generated from registry/components/tag/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Button, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'

export interface VTagProps {
  checkable?: boolean
  checked?: boolean
  children?: ReactNode
  className?: ClassValue
  closeable?: boolean
  disabled?: boolean
  id?: string
  label?: string
  onChange?: (checked: boolean) => void
  onClick?: HostEventHandler
  onClose?: HostEventHandler
  round?: boolean
  size?: 'sm' | 'md' | 'lg'
  style?: MiniProgramHostProps['style']
  tone?: 'default' | 'primary' | 'success' | 'warning' | 'danger'
  variant?: 'solid' | 'soft' | 'outline'
}

export function VTag({
  checkable = false,
  checked = false,
  children,
  className,
  closeable = false,
  disabled = false,
  id,
  label,
  onChange,
  onClick,
  onClose,
  round = false,
  size = 'md',
  style,
  tone = 'default',
  variant = 'soft',
}: VTagProps) {
  const handleToggle: HostEventHandler = (event) => {
    onClick?.(event)
    onChange?.(!checked)
  }

  return (
    <View
      id={id}
      className={cn(
        'varo-tag',
        `varo-size-${size}`,
        `varo-tone-${tone}`,
        `varo-variant-${variant}`,
        checked && 'varo-checked-true',
        disabled && 'varo-disabled-true',
        round && 'varo-round-true',
        className,
      )}
      style={style}
      onTap={disabled ? undefined : checkable ? handleToggle : onClick}
    >
      {children ?? label}
      {closeable && (
        <Button
          className="varo-tag__close"
          disabled={disabled}
          onTap={(event) => {
            event.stopPropagation()
            if (!disabled) { onClose?.(event) }
          }}
        />
      )}
    </View>
  )
}
