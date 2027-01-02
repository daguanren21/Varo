// Generated from registry/components/action-sheet/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'
import { cssValue } from '../../lib/varo-style'
import { VLoading } from './loading'
import { VPopup } from './popup'

export interface VActionSheetItem<T = unknown> {
  color?: string
  description?: string
  disabled?: boolean
  loading?: boolean
  name: string
  value?: T
}

export type VActionSheetCloseReason = 'cancel' | 'overlay' | 'select'

export interface VActionSheetProps<T = unknown> {
  actions: readonly VActionSheetItem<T>[]
  cancelText?: string
  children?: ReactNode
  className?: ClassValue
  closeOnClickOverlay?: boolean
  closeOnSelect?: boolean
  defaultVisible?: boolean
  description?: string
  disabled?: boolean
  header?: ReactNode
  id?: string
  onCancel?: () => void
  onClose?: (reason: VActionSheetCloseReason) => void
  onSelect?: (payload: { item: VActionSheetItem<T>, index: number }) => void
  onVisibleChange?: (visible: boolean) => void
  style?: MiniProgramHostProps['style']
  title?: string
  visible?: boolean
}

export function VActionSheet<T = unknown>(props: VActionSheetProps<T>) {
  const control = useControllableValue(props.visible, props.defaultVisible ?? false, props.onVisibleChange)
  if (!control.value.value) { return null }

  function close(reason: VActionSheetCloseReason) {
    control.onUpdate(false)
    props.onClose?.(reason)
  }

  return (
    <VPopup
      id={props.id}
      className={cn('varo-action-sheet', props.className)}
      style={props.style}
      visible
      round
      safeAreaInsetBottom
      disabled={props.disabled}
      closeOnClickOverlay={props.closeOnClickOverlay}
      onVisibleChange={() => close('overlay')}
    >
      {props.header ?? ((props.title || props.description) && (
        <View className="varo-action-sheet__header">
          {props.title && <Text className="varo-action-sheet__title">{props.title}</Text>}
          {props.description && <Text className="varo-action-sheet__description">{props.description}</Text>}
        </View>
      ))}
      {props.actions.map((item, index) => {
        const disabled = Boolean(props.disabled || item.disabled || item.loading)
        const color = cssValue(item.color)
        return (
          <Button
            key={`${index}-${item.name}`}
            className={cn('varo-action-sheet__action', disabled && 'varo-disabled-true')}
            style={color ? { color } : undefined}
            disabled={disabled}
            onTap={() => {
              if (disabled) { return }
              props.onSelect?.({ item, index })
              if (props.closeOnSelect !== false) { close('select') }
            }}
          >
            {item.loading && <VLoading size="sm" />}
            <Text className="varo-action-sheet__name">{item.name}</Text>
            {item.description && <Text className="varo-action-sheet__item-description">{item.description}</Text>}
          </Button>
        )
      })}
      {props.children}
      {props.cancelText && (
        <Button
          className="varo-action-sheet__cancel"
          disabled={props.disabled}
          onTap={() => {
            if (props.disabled) { return }
            props.onCancel?.()
            close('cancel')
          }}
        >
          {props.cancelText}
        </Button>
      )}
    </VPopup>
  )
}
