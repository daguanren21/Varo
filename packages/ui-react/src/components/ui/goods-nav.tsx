// Generated from registry/components/goods-nav/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import type { VButtonProps } from './button'
import type { IconName } from './icon'
import { Button, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { VBadge } from './badge'
import { VButton } from './button'
import { VIcon } from './icon'

export interface VGoodsNavOption {
  badge?: number | string
  disabled?: boolean
  dot?: boolean
  icon?: IconName
  id: string | number
  showZero?: boolean
  text: string
}

export interface VGoodsNavAction {
  disabled?: boolean
  id: string | number
  loading?: boolean
  loadingText?: string
  text: string
  tone?: VButtonProps['tone']
  variant?: VButtonProps['variant']
}

export interface VGoodsNavProps {
  actions?: readonly VGoodsNavAction[]
  className?: ClassValue
  disabled?: boolean
  fill?: boolean
  fixed?: boolean
  id?: string
  onAction?: (payload: { item: VGoodsNavAction, index: number }) => void
  onSelect?: (payload: { item: VGoodsNavOption, index: number }) => void
  options?: readonly VGoodsNavOption[]
  safeAreaInsetBottom?: boolean
  style?: MiniProgramHostProps['style']
}

export function VGoodsNav({
  actions,
  className,
  disabled,
  fill,
  fixed,
  id,
  onAction,
  onSelect,
  options,
  safeAreaInsetBottom,
  style,
}: VGoodsNavProps) {
  if (!options?.length && !actions?.length) { return null }

  const keys = new Set<string>()
  function itemKey(group: 'option' | 'action', id: string | number) {
    const key = `${group}:${typeof id}:${id}`
    if (keys.has(key)) { throw new Error(`VGoodsNav requires unique ${group} IDs`) }
    keys.add(key)
    return key
  }

  const classes = cn(
    'varo-goods-nav',
    fill && 'varo-fill-true',
    fixed && 'varo-fixed-true',
    safeAreaInsetBottom && 'varo-safe-area-inset-bottom-true',
    className,
  )
  return (
    <View id={id} className={classes} style={style}>
      {options && options.length > 0 && (
        <View className="varo-goods-nav__options">
          {options.map((item, index) => {
            const inactive = disabled || item.disabled
            return (
              <Button
                key={itemKey('option', item.id)}
                className={cn('varo-goods-nav__option', inactive && 'varo-disabled-true')}
                disabled={inactive}
                onTap={inactive || !onSelect ? undefined : () => onSelect({ item, index })}
              >
                {item.icon && <VIcon name={item.icon} size={20} />}
                <Text className="varo-goods-nav__text">{item.text}</Text>
                {(item.badge != null || item.dot) && (
                  <VBadge
                    className={item.dot ? undefined : 'varo-goods-nav__count'}
                    content={item.badge}
                    dot={item.dot}
                    showZero={item.showZero}
                  />
                )}
              </Button>
            )
          })}
        </View>
      )}
      {actions && actions.length > 0 && (
        <View className="varo-goods-nav__actions">
          {actions.map((item, index) => (
            <VButton
              key={itemKey('action', item.id)}
              className="varo-goods-nav__action"
              disabled={disabled || item.disabled}
              loading={item.loading}
              loadingText={item.loadingText}
              tone={item.tone}
              variant={item.variant}
              onClick={onAction && (() => onAction({ item, index }))}
            >
              {item.text}
            </VButton>
          ))}
        </View>
      )}
    </View>
  )
}
