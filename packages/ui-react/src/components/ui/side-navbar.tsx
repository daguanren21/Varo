// Generated from registry/components/side-navbar/react.tsx; edit the Registry source.
import type { TabsValue, UseTabsRootResult } from '@varo-ui/headless'
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { ref, useTabsRoot } from '@varo-ui/headless'
import { Button, Text, View } from '@weapp-vite/react'
import { createContext, useContext } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'

export interface VSideNavbarProps {
  children?: ReactNode
  className?: ClassValue
  defaultValue?: TabsValue
  disabled?: boolean
  id?: string
  onChange?: (name: TabsValue) => void
  style?: MiniProgramHostProps['style']
  value?: TabsValue
}

export interface VSideNavbarItemProps {
  badge?: string | number
  children?: ReactNode
  className?: ClassValue
  disabled?: boolean
  id?: string
  name: TabsValue
  style?: MiniProgramHostProps['style']
  title?: string
}

const SideNavbarContext = createContext<UseTabsRootResult | null>(null)

export function VSideNavbar(props: VSideNavbarProps) {
  const selection = useControllableValue<TabsValue | undefined>(props.value, props.defaultValue, (name) => {
    if (name !== undefined) { props.onChange?.(name) }
  })
  const navbar = useTabsRoot({
    disabled: ref(props.disabled),
    orientation: 'vertical',
    value: selection.value,
    onValueChange: selection.onUpdate,
  })

  return (
    <SideNavbarContext value={navbar}>
      <View id={props.id} className={cn('varo-side-navbar', props.className)} style={props.style}>{props.children}</View>
    </SideNavbarContext>
  )
}

export function VSideNavbarItem(props: VSideNavbarItemProps) {
  const navbar = useContext(SideNavbarContext)
  if (!navbar) { throw new Error('VSideNavbarItem must be used within VSideNavbar.') }

  const disabled = navbar.state.disabled.value || Boolean(props.disabled)
  const classes = cn(
    'varo-side-navbar__item',
    `varo-active-${navbar.state.value.value === props.name}`,
    disabled && 'varo-disabled-true',
    props.className,
  )

  return (
    <Button
      key={`${typeof props.name}:${props.name}`}
      id={props.id}
      className={classes}
      style={props.style}
      disabled={disabled}
      onTap={disabled ? undefined : () => navbar.events.select(props.name)}
    >
      <View className="varo-side-navbar__title">{props.children ?? props.title ?? props.name}</View>
      {props.badge != null && <Text className="varo-side-navbar__badge">{props.badge}</Text>}
    </Button>
  )
}
