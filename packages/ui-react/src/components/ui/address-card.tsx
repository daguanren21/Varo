// Generated from registry/components/address-card/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { VButton } from './button'
import { VIcon } from './icon'

export interface VAddressCardProps {
  actionText?: string
  busy?: boolean
  className?: ClassValue
  detail?: string
  disabled?: boolean
  editText?: string
  id?: string
  isDefault?: boolean
  maskPhone?: boolean
  name?: string
  onEdit?: () => void
  onSelect?: () => void
  phone?: string
  placeholder?: string
  selected?: boolean
  style?: MiniProgramHostProps['style']
}

function maskedPhone(phone: string) {
  const digits = phone.replace(/\D/g, '')
  return digits.length > 4 ? `****${digits.slice(-4)}` : '****'
}

export function VAddressCard(props: VAddressCardProps) {
  const { id, name, phone, detail, isDefault, selected, onSelect, onEdit, placeholder = '选择收货地址' } = props
  const populated = Boolean(name?.trim() || phone?.trim() || detail?.trim())
  const locked = Boolean(props.disabled || props.busy)
  const action = props.actionText ?? (populated ? '选择收货地址' : undefined)
  // React-only identity: retire both targets even when a replacement has the same visible phone suffix.
  const key = onSelect || onEdit
    ? JSON.stringify([id, name, phone, detail, isDefault, selected, locked, !!onSelect, !!onEdit])
    : undefined
  const summary = (
    <>
      <VIcon name="location" size={20} tone="primary" />
      <View className="varo-address-card__info">
        {onSelect && action && (populated || action !== placeholder) && (
          <Text className={props.actionText ? 'varo-address-card__action' : 'varo-address-card__label'}>{action}</Text>
        )}
        {populated
          ? (
              <>
                {name?.trim() && <Text className="varo-address-card__name">{name}</Text>}
                {phone?.trim() && <Text className="varo-address-card__phone">{props.maskPhone === false ? phone : maskedPhone(phone)}</Text>}
                {isDefault && <Text className="varo-address-card__default">默认</Text>}
                {selected && <Text className="varo-address-card__selected">已选中</Text>}
                {detail?.trim() && <Text className="varo-address-card__detail">{detail}</Text>}
              </>
            )
          : <Text className="varo-address-card__placeholder">{placeholder}</Text>}
      </View>
      {populated && selected ? <VIcon name="check" tone="primary" /> : onSelect && <VIcon name="chevron-right" tone="muted" />}
    </>
  )
  return (
    <View
      key={key}
      id={id}
      style={props.style}
      onTap={event => event.stopPropagation()}
      className={cn('varo-address-card', populated && selected && 'varo-selected-true', locked && 'varo-disabled-true', props.className)}
    >
      {onSelect
        ? (
            <Button
              className="varo-address-card__summary varo-address-card__select"
              disabled={locked}
              onTap={() => { if (!locked) { onSelect() } }}
            >
              {summary}
            </Button>
          )
        : <View className="varo-address-card__summary">{summary}</View>}
      {onEdit && (
        <VButton className="varo-address-card__edit" variant="text" size="sm" disabled={locked} onClick={() => onEdit()}>
          {props.editText ?? '编辑'}
        </VButton>
      )}
    </View>
  )
}
