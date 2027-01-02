// Generated from registry/components/breadcrumb/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'

export interface VBreadcrumbItem {
  disabled?: boolean
  label: string
  value?: string | number
}

export interface VBreadcrumbProps {
  className?: ClassValue
  id?: string
  items?: readonly (string | VBreadcrumbItem)[]
  onSelect?: (payload: { index: number, item: VBreadcrumbItem }) => void
  separator?: ReactNode
  style?: MiniProgramHostProps['style']
}

export function VBreadcrumb({ className, id, items, onSelect, separator, style }: VBreadcrumbProps) {
  return (
    <View id={id} className={cn('varo-breadcrumb', className)} style={style}>
      {items?.map((entry, index) => {
        const item: VBreadcrumbItem = typeof entry === 'string' ? { label: entry } : entry
        if (index === items.length - 1) {
          return <Text key={index} className="varo-breadcrumb__current">{item.label}</Text>
        }

        return (
          <View key={index} className="varo-breadcrumb__item">
            <Button
              className={cn('varo-breadcrumb__link', item.disabled && 'varo-disabled-true')}
              disabled={item.disabled}
              onTap={item.disabled || !onSelect ? undefined : () => onSelect({ index, item })}
            >
              {item.label}
            </Button>
            {separator == null
              ? <View className="varo-breadcrumb__separator varo-breadcrumb__chevron" />
              : <View className="varo-breadcrumb__separator varo-breadcrumb__custom">{separator}</View>}
          </View>
        )
      })}
    </View>
  )
}
