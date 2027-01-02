import type { AddressEditValue } from '@varo-ui/react'
import type { SupplyDestination } from './supply-data'
import { VAddressCard, VAddressEdit, VAddressList, VButton, VSpace } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { delivery } from './supply-data'

interface AddressBookProps {
  items: readonly SupplyDestination[]
  onChange: (items: readonly SupplyDestination[]) => void
  onBack: () => void
}

function nextId(items: readonly SupplyDestination[]) {
  let index = items.length
  while (items.some(item => item.id === `delivery-${index}`)) { index++ }
  return `delivery-${index}`
}

function AddressEditor({ items, original, onChange, onBack }: AddressBookProps & { original?: SupplyDestination }) {
  const [draft, setDraft] = useState<AddressEditValue>(() => ({
    name: original?.name ?? '',
    phone: original?.phone ?? '',
    detail: original?.detail ?? '',
    isDefault: !!original?.isDefault,
  }))
  const [confirming, setConfirming] = useState(false)

  function save(value: AddressEditValue) {
    const saved = { ...(original ?? { ...delivery, id: nextId(items), removable: true }), ...value }
    const next = items.map((item) => {
      if (item.id === saved.id) { return saved }
      return saved.isDefault && item.isDefault ? { ...item, isDefault: false } : item
    })
    if (!original) { next.push(saved) }
    onChange(next)
    onBack()
  }

  if (confirming && original) {
    return (
      <VSpace direction="vertical" align="stretch" gap={12}>
        <Text className="trip-title">删除这条收货地址？</Text>
        <VAddressCard name={original.name} phone={original.phone} detail={original.detail} isDefault={original.isDefault} />
        <Text>{original.isDefault ? '删除后将清除首选地址，无法恢复。' : '删除后无法恢复。'}</Text>
        <VButton
          className="supply-address-delete-confirm"
          tone="danger"
          onClick={() => { onChange(items.filter(item => item.id !== original.id)); onBack() }}
        >
          确认删除
        </VButton>
        <VButton className="supply-address-delete-cancel" variant="outline" onClick={() => setConfirming(false)}>继续编辑</VButton>
      </VSpace>
    )
  }

  return (
    <VSpace direction="vertical" align="stretch" gap={12}>
      <Text className="trip-title">{original ? '编辑收货地址' : '新增收货地址'}</Text>
      <Text className="trip-note">{`${delivery.actionText}，仅供本地试算。请填写虚构信息。`}</Text>
      <VAddressEdit
        addressId={original?.id}
        value={draft}
        onChange={setDraft}
        onSave={save}
        onCancel={onBack}
        onDelete={original?.removable ? () => setConfirming(true) : undefined}
      />
    </VSpace>
  )
}

export function AddressBook({ items, onBack, onChange }: AddressBookProps) {
  const [editing, setEditing] = useState<SupplyDestination | null>()
  const preferred = items.find(item => item.isDefault)
  if (editing !== undefined) {
    return <AddressEditor items={items} original={editing ?? undefined} onChange={onChange} onBack={() => setEditing(undefined)} />
  }

  function prefer(id?: string) {
    if (preferred?.id === id) { return }
    onChange(items.map(item => item.isDefault || item.id === id ? { ...item, isDefault: item.id === id } : item))
  }

  return (
    <>
      <VButton className="supply-member-back" variant="text" onClick={onBack}>返回会员中心</VButton>
      <VSpace direction="vertical" align="stretch" gap={12}>
        <Text className="trip-title">收货地址</Text>
        <Text>点选地址设为首选，核对配送时仍可临时更换。离开出行补给后重置。</Text>
        <VAddressList
          items={items}
          selectedId={preferred?.id}
          onSelect={prefer}
          onEdit={id => setEditing(items.find(item => item.id === id))}
          onAdd={() => setEditing(null)}
        />
        {preferred && (
          <VButton key={preferred.id} className="supply-member-reset" variant="outline" onClick={() => prefer()}>清除首选地址</VButton>
        )}
      </VSpace>
    </>
  )
}
