// Generated from registry/components/grid/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { SizeValue } from './layout-utils'
import { Button, Text, View } from '@weapp-vite/react'
import { createContext, useContext } from 'react'
import { cn } from '../../lib/cn'
import { cssValue, mergeStyle } from '../../lib/varo-style'
import { normalizeGutter } from './layout-utils'

type GridDirection = 'vertical' | 'horizontal'

export interface VGridProps {
  border?: boolean
  center?: boolean
  children?: ReactNode
  className?: ClassValue
  clickable?: boolean
  columnNum?: number | string
  direction?: GridDirection
  disabled?: boolean
  gutter?: SizeValue
  id?: string
  square?: boolean
  style?: MiniProgramHostProps['style']
}

export interface VGridItemProps {
  badge?: number | string
  children?: ReactNode
  className?: ClassValue
  clickable?: boolean
  disabled?: boolean
  dot?: boolean
  icon?: ReactNode
  id?: string
  onClick?: HostEventHandler
  span?: number | string
  style?: MiniProgramHostProps['style']
  text?: string
}

const GridContext = createContext<{
  clickable?: boolean
  columns: number
  direction: GridDirection
  disabled: boolean
}>({ columns: 1, direction: 'vertical', disabled: false })

export function VGrid({
  border = true,
  center = true,
  children,
  className,
  clickable,
  columnNum = 4,
  direction = 'vertical',
  disabled = false,
  gutter,
  id,
  square = false,
  style,
}: VGridProps) {
  const count = Math.trunc(Number(columnNum))
  const columns = Number.isFinite(count) && count > 0 ? Math.min(count, 24) : 4
  const rootStyle = mergeStyle({
    '--varo-grid-columns': String(columns),
    '--varo-grid-gutter': cssValue(normalizeGutter(gutter), '0px'),
  }, style)
  return (
    <GridContext value={{ clickable, columns, direction, disabled }}>
      <View
        id={id}
        className={cn('varo-grid', `varo-border-${border}`, `varo-center-${center}`, `varo-square-${square}`, className)}
        style={rootStyle}
      >
        {children}
      </View>
    </GridContext>
  )
}

export function VGridItem(props: VGridItemProps) {
  const grid = useContext(GridContext)
  const clickable = props.clickable ?? grid.clickable ?? Boolean(props.onClick)
  const disabled = grid.disabled || Boolean(props.disabled)
  const span = Math.trunc(Number(props.span ?? 1))
  const columns = Number.isFinite(span) ? Math.min(grid.columns, Math.max(1, span)) : 1
  const Root = clickable ? Button : View
  return (
    <Root
      id={props.id}
      className={cn(
        'varo-grid__item',
        `varo-direction-${grid.direction}`,
        clickable && !disabled && 'varo-clickable-true',
        disabled && 'varo-disabled-true',
        props.className,
      )}
      style={mergeStyle({ '--varo-grid-item-span': String(columns) }, props.style)}
      disabled={clickable ? disabled : undefined}
      onTap={clickable && !disabled ? props.onClick : undefined}
    >
      {(props.icon != null || props.badge != null || props.dot) && (
        <View className="varo-grid__icon-wrap">
          {props.icon}
          {props.badge != null && (
            <Text className={cn('varo-grid__badge', String(props.badge).length > 1 && 'varo-wide-true')}>
              {props.badge}
            </Text>
          )}
          {props.dot && <View className="varo-grid__dot" />}
        </View>
      )}
      {props.text}
      {props.children}
    </Root>
  )
}
