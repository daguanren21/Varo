// Generated from registry/components/share-sheet/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import type { IconName } from './icon'
import { Button, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useControllableValue } from '../../lib/varo-primitives'
import { NativeShareButton } from '../../lib/varo-react-host'
import { VIcon } from './icon'
import { VPopup } from './popup'

export interface ShareSheetOption {
  id: string
  label: string
  icon?: IconName
  disabled?: boolean
  openType?: 'share'
}

export type ShareSheetCloseReason = 'cancel' | 'overlay' | 'select'

export interface VShareSheetProps {
  id?: string
  className?: ClassValue
  style?: MiniProgramHostProps['style']
  title?: string
  description?: string
  options: readonly ShareSheetOption[]
  visible?: boolean
  defaultVisible?: boolean
  disabled?: boolean
  cancelText?: string
  closeOnSelect?: boolean
  closeOnClickOverlay?: boolean
  onSelect?: (id: string) => void
  onVisibleChange?: (visible: boolean) => void
  onClose?: (reason: ShareSheetCloseReason) => void
}

export function VShareSheet(props: VShareSheetProps) {
  const { messages } = useVaroConfig()
  const control = useControllableValue(props.visible, props.defaultVisible ?? false, props.onVisibleChange)
  if (!control.value.value) { return null }
  function close(reason: ShareSheetCloseReason) {
    if (!control.value.value) { return }
    control.onUpdate(false)
    props.onClose?.(reason)
  }
  const ids = new Set<string>()
  const options = props.options.map(({ id, label, icon, disabled, openType }) => {
    if (!id.trim() || ids.has(id) || !label.trim()) { throw new TypeError('Share options require unique non-empty IDs and labels') }
    ids.add(id)
    const locked = Boolean(disabled || props.disabled || (!props.onSelect && openType !== 'share'))
    function select() {
      const current = props.options.find(option => option.id === id)
      if (locked || !current || current.disabled || current.openType !== openType || current.label !== label) { return }
      props.onSelect?.(id)
      if (props.closeOnSelect !== false) { close('select') }
    }
    const key = JSON.stringify([id, label, openType, locked])
    const content = (
      <>
        {icon && <VIcon name={icon} size={24} tone="primary" />}
        {label}
      </>
    )
    // A disabled target must never carry a native open-type, even before tap dispatch.
    return openType === 'share' && !locked
      ? <NativeShareButton key={key} className="varo-share-sheet__option varo-share-sheet__native" value={{ ariaLabel: label }} onTap={select}>{content}</NativeShareButton>
      : <Button key={key} className="varo-share-sheet__option" disabled={locked} onTap={select}>{content}</Button>
  })
  return (
    <VPopup
      visible
      round
      safeAreaInsetBottom
      id={props.id}
      className={cn('varo-share-sheet', props.className)}
      style={props.style}
      closeOnClickOverlay={props.closeOnClickOverlay}
      onClose={() => close('overlay')}
    >
      <Text className="varo-share-sheet__title">{props.title ?? messages.share}</Text>
      {props.description && <Text className="varo-share-sheet__description">{props.description}</Text>}
      <View className="varo-share-sheet__options">{options}</View>
      <Button className="varo-share-sheet__cancel" onTap={() => close('cancel')}>{props.cancelText ?? messages.cancel}</Button>
    </VPopup>
  )
}
