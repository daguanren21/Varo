// Generated from registry/components/cell/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { cssValue, mergeStyle } from '../../lib/varo-style'

export interface VCellGroupProps {
  children?: ReactNode
  className?: ClassValue
  desc?: ReactNode
  divider?: boolean
  id?: string
  style?: MiniProgramHostProps['style']
  title?: ReactNode
}

export function VCellGroup({ children, className, desc, divider = true, id, style, title }: VCellGroupProps) {
  // One host level leaves room for a cell's title and subtitle on the stock renderer.
  return (
    <View
      id={id}
      className={cn('varo-cell-group varo-cell-group__body', !divider && 'varo-divider-false', className)}
      style={style}
    >
      {(title != null || desc != null) && (
        <View className="varo-cell-group__header">
          {title != null && <View className="varo-cell-group__title">{title}</View>}
          {desc != null && <View className="varo-cell-group__desc">{desc}</View>}
        </View>
      )}
      {children}
    </View>
  )
}

export interface VCellProps {
  center?: boolean
  children?: ReactNode
  className?: ClassValue
  desc?: ReactNode
  descTextAlign?: 'left' | 'right'
  disabled?: boolean
  icon?: ReactNode
  id?: string
  isLink?: boolean
  onClick?: HostEventHandler
  roundRadius?: string
  size?: 'default' | 'large'
  style?: MiniProgramHostProps['style']
  subTitle?: ReactNode
  title?: ReactNode
  titleWidth?: number | string
}

export function VCell({
  center = false,
  children,
  className,
  desc,
  descTextAlign = 'right',
  disabled = false,
  icon,
  id,
  isLink = false,
  onClick,
  roundRadius,
  size = 'default',
  style,
  subTitle,
  title,
  titleWidth,
}: VCellProps) {
  const width = typeof titleWidth === 'number' ? `${titleWidth}px` : cssValue(titleWidth)
  const radius = cssValue(roundRadius)
  return (
    <View
      id={id}
      className={cn(
        'varo-cell',
        `size-${size}`,
        `desc-align-${descTextAlign}`,
        center && 'center-true',
        disabled && 'varo-disabled-true',
        className,
      )}
      style={radius ? mergeStyle({ '--varo-cell-round-radius': radius }, style) : style}
      onTap={disabled ? undefined : onClick}
    >
      {icon != null && <View className="varo-cell__icon">{icon}</View>}
      {(title != null || subTitle != null || children != null) && (
        <View className="varo-cell__main">
          {title != null && (
            <View className="varo-cell__title" style={width ? { width, flexBasis: width } : undefined}>
              {title}
            </View>
          )}
          {subTitle != null && <View className="varo-cell__subtitle">{subTitle}</View>}
          {children}
        </View>
      )}
      {desc != null && <View className="varo-cell__desc">{desc}</View>}
      {isLink && <View className="varo-cell__link" />}
    </View>
  )
}
