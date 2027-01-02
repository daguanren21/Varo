// Generated from registry/components/address-list/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { VAddressCard } from './address-card'
import { VButton } from './button'
import { VEmpty } from './empty'

export interface AddressListItem {
  id: string
  name: string
  phone: string
  detail: string
  isDefault?: boolean
  actionText?: string
  disabled?: boolean
  selectDisabled?: boolean
  editDisabled?: boolean
}

export interface VAddressListProps {
  items: readonly AddressListItem[]
  selectedId?: string
  maskPhone?: boolean
  addText?: string
  editText?: string
  emptyText?: string
  busyId?: string
  loading?: boolean
  disabled?: boolean
  error?: string
  onSelect?: (id: string) => void
  onEdit?: (id: string) => void
  onAdd?: () => void
  onRetry?: () => void
  id?: string
  className?: ClassValue
  style?: MiniProgramHostProps['style']
}

function present(value: string) {
  return typeof value === 'string' && value.trim().length > 0
}

export function VAddressList({
  items,
  selectedId,
  maskPhone,
  busyId,
  loading,
  disabled,
  error,
  addText = '新增收货地址',
  editText,
  emptyText = '暂无收货地址',
  onSelect,
  onEdit,
  onAdd,
  onRetry,
  id,
  className,
  style,
}: VAddressListProps) {
  const locked = Boolean(disabled || loading)
  const unavailable = locked || !!error
  const ids = new Set<string>()
  let hasDefault = false
  const rows = items.map((item) => {
    const { id, name, phone, detail, actionText, isDefault } = item
    if (!present(id) || ids.has(id)) {
      throw new TypeError('VAddressList requires unique, non-empty address IDs')
    }
    ids.add(id)
    if (!present(name) || !present(phone) || !present(detail)) {
      throw new TypeError('VAddressList requires a non-empty name, phone and detail')
    }
    if (isDefault && hasDefault) { throw new TypeError('VAddressList accepts only one default address') }
    if (isDefault) { hasDefault = true }
    // Business IDs are for reconciliation and callbacks, never host attributes.
    return (
      <VAddressCard
        key={JSON.stringify([id, selectedId, actionText, editText, maskPhone])}
        name={name}
        phone={phone}
        detail={detail}
        maskPhone={maskPhone}
        isDefault={isDefault}
        selected={id === selectedId}
        actionText={actionText}
        editText={editText}
        disabled={unavailable || item.disabled}
        busy={busyId === id}
        onSelect={onSelect && !item.selectDisabled ? () => onSelect(id) : undefined}
        onEdit={onEdit && !item.editDisabled ? () => onEdit(id) : undefined}
      />
    )
  })

  return (
    <View id={id} className={cn('varo-address-list', className)} style={style} onTap={event => event.stopPropagation()}>
      {loading && <Text className="varo-address-list__loading">正在加载地址…</Text>}
      {error && <Text className="varo-address-list__error">{error}</Text>}
      {error && onRetry && (
        <VButton key={`retry:${error}:${locked}`} className="varo-address-list__retry" variant="outline" disabled={locked} onClick={() => onRetry()}>
          重新加载
        </VButton>
      )}
      {!loading && !error && !items.length && <VEmpty size="sm" description={emptyText} />}
      {rows}
      {onAdd && (
        <VButton key={`add:${addText}:${unavailable}`} className="varo-address-list__add" block disabled={unavailable} onClick={() => onAdd()}>
          {addText}
        </VButton>
      )}
    </View>
  )
}
