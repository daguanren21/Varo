// Generated from registry/components/tabbar/react.tsx; edit the Registry source.
import type { TabsValue, UseTabsRootResult } from '@varo-ui/headless'
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { ref, useTabsRoot } from '@varo-ui/headless'
import { Button, Text, View } from '@weapp-vite/react'
import { createContext, useContext } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'

export interface VTabbarProps {
  border?: boolean
  children?: ReactNode
  className?: ClassValue
  defaultValue?: TabsValue
  disabled?: boolean
  fixed?: boolean
  id?: string
  onChange?: (name: TabsValue) => void
  safeAreaInsetBottom?: boolean
  style?: MiniProgramHostProps['style']
  value?: TabsValue
}

export interface VTabbarItemProps {
  badge?: string | number
  children?: ReactNode
  className?: ClassValue
  disabled?: boolean
  dot?: boolean
  icon?: ReactNode
  id?: string
  name: TabsValue
  style?: MiniProgramHostProps['style']
}

const TabbarContext = createContext<UseTabsRootResult | null>(null)

export function VTabbar(props: VTabbarProps) {
  const selection = useControllableValue<TabsValue | undefined>(props.value, props.defaultValue, (name) => {
    if (name !== undefined) { props.onChange?.(name) }
  })
  const tabbar = useTabsRoot({
    disabled: ref(props.disabled),
    value: selection.value,
    onValueChange: selection.onUpdate,
  })
  const classes = cn(
    'varo-tabbar',
    props.border !== false && 'varo-border-true',
    props.fixed && 'varo-fixed-true',
    props.safeAreaInsetBottom && 'varo-safe-area-inset-bottom-true',
    props.className,
  )

  return (
    <TabbarContext value={tabbar}>
      <View id={props.id} className={classes} style={props.style}>{props.children}</View>
    </TabbarContext>
  )
}

export function VTabbarItem(props: VTabbarItemProps) {
  const tabbar = useContext(TabbarContext)
  if (!tabbar) { throw new Error('VTabbarItem must be used within VTabbar.') }

  const disabled = tabbar.state.disabled.value || Boolean(props.disabled)
  const classes = cn(
    'varo-tabbar__item',
    `varo-active-${tabbar.state.value.value === props.name}`,
    disabled && 'varo-disabled-true',
    props.className,
  )

  return (
    <Button
      id={props.id}
      className={classes}
      style={props.style}
      disabled={disabled}
      onTap={disabled ? undefined : () => tabbar.events.select(props.name)}
    >
      {props.icon != null && <View className="varo-tabbar__icon">{props.icon}</View>}
      {props.children != null && <View className="varo-tabbar__text">{props.children}</View>}
      {props.badge != null && <Text className="varo-tabbar__badge">{props.badge}</Text>}
      {props.dot && <View className="varo-tabbar__dot" />}
    </Button>
  )
}
