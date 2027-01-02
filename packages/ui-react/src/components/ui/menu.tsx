// Generated from registry/components/menu/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { createContext, useContext } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'

type MenuName = string | number

export interface MenuOption {
  disabled?: boolean
  text: string
  value: MenuName
}

export interface VMenuProps {
  activeName?: MenuName | null
  children?: ReactNode
  className?: ClassValue
  defaultActiveName?: MenuName | null
  disabled?: boolean
  id?: string
  onActiveNameChange?: (name: MenuName | null) => void
  onClose?: (name: MenuName) => void
  onOpen?: (name: MenuName) => void
  style?: MiniProgramHostProps['style']
}

export interface VMenuItemProps {
  children?: ReactNode
  className?: ClassValue
  defaultValue?: MenuName
  disabled?: boolean
  id?: string
  name: MenuName
  onChange?: (value: MenuName) => void
  onSelect?: (value: MenuName, option: MenuOption) => void
  options?: readonly MenuOption[]
  style?: MiniProgramHostProps['style']
  title?: string
  value?: MenuName
}

interface MenuState {
  readonly activeName: MenuName | null
  disabled: boolean
  setActiveName: (name: MenuName | null) => void
}

const MenuContext = createContext<MenuState | null>(null)

export function VMenu(props: VMenuProps) {
  const local = useControllableValue<MenuName | null>(undefined, props.defaultActiveName ?? null)
  const menu: MenuState = {
    // null is an explicitly closed menu; only undefined delegates to local state.
    get activeName() { return props.activeName === undefined ? local.value.value : props.activeName },
    disabled: Boolean(props.disabled),
    setActiveName(next) {
      const previous = menu.activeName
      if (menu.disabled || next === previous) { return }
      if (props.activeName === undefined) { local.onUpdate(next) }
      props.onActiveNameChange?.(next)
      if (previous !== null) { props.onClose?.(previous) }
      if (next !== null) { props.onOpen?.(next) }
    },
  }

  return (
    <MenuContext value={menu}>
      <View id={props.id} className={cn('varo-menu', `varo-disabled-${menu.disabled}`, props.className)} style={props.style}>
        {props.children}
      </View>
    </MenuContext>
  )
}

export function VMenuItem(props: VMenuItemProps) {
  const menu = useContext(MenuContext)
  const selection = useControllableValue<MenuName | undefined>(props.value, props.defaultValue)
  if (!menu) { throw new Error('VMenuItem must be used inside VMenu') }

  const open = menu.activeName === props.name
  const disabled = menu.disabled || Boolean(props.disabled)
  const classes = cn('varo-menu__item varo-menu__title', `varo-open-${open}`, `varo-disabled-${disabled}`, props.className)

  const select = (option: MenuOption) => {
    if (disabled || option.disabled || menu.activeName !== props.name) { return }
    if (option.value !== selection.value.value) {
      selection.onUpdate(option.value)
      props.onChange?.(option.value)
    }
    props.onSelect?.(option.value, option)
    menu.setActiveName(null)
  }

  return (
    <>
      <Button
        id={props.id}
        className={classes}
        style={props.style}
        disabled={disabled}
        onTap={disabled ? undefined : () => menu.setActiveName(menu.activeName === props.name ? null : props.name)}
      >
        <Text className="varo-menu__title-text">{props.title ?? props.name}</Text>
        <View className="varo-menu__arrow" />
      </Button>
      {open && (
        <View className="varo-menu__popup">
          {props.children ?? props.options?.map((option) => {
            const active = selection.value.value === option.value
            return (
              <Button
                key={`${typeof option.value}:${option.value}`}
                className={cn('varo-menu__option', `varo-active-${active}`)}
                disabled={disabled || option.disabled}
                onTap={() => select(option)}
              >
                <Text className="varo-menu__option-text">{option.text}</Text>
                {active && <View className="varo-menu__check" />}
              </Button>
            )
          })}
        </View>
      )}
    </>
  )
}
