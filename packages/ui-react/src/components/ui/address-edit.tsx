// Generated from registry/components/address-edit/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Text, View } from '@weapp-vite/react'
import { Fragment } from 'react'
import { cn } from '../../lib/cn'
import { VButton } from './button'
import { VCheckbox } from './checkbox'
import { VInput } from './input'
import { VTextarea } from './textarea'

export interface AddressEditValue {
  name: string
  phone: string
  detail: string
  isDefault?: boolean
}

export interface VAddressEditProps {
  addressId?: string
  busy?: boolean
  className?: ClassValue
  deleteText?: string
  disabled?: boolean
  error?: string
  id?: string
  onCancel?: () => void
  onChange?: (next: AddressEditValue) => void
  onDelete?: () => void
  onSave?: (next: AddressEditValue) => void
  saveText?: string
  style?: MiniProgramHostProps['style']
  value: AddressEditValue
}

const stop: HostEventHandler = event => event.stopPropagation()
const nonBlank = /\S/

// Project only the editable fields, even when the owner passed a complete address record.
function draft(name: string, phone: string, detail: string, isDefault?: boolean): AddressEditValue {
  return isDefault === undefined ? { name, phone, detail } : { name, phone, detail, isDefault }
}

export function VAddressEdit(props: VAddressEditProps) {
  const { onChange, onSave, onCancel, onDelete, error, saveText = '保存地址', deleteText = '删除地址' } = props
  const { name, phone, detail, isDefault } = props.value
  const locked = Boolean(props.busy || props.disabled)
  const missing = !nonBlank.test(name) ? '收货人' : !nonBlank.test(phone) ? '联系电话' : !nonBlank.test(detail) ? '详细地址' : ''

  // Retire the editor on a permission or record change. Draft edits retire queued
  // actions only, keeping the native text hosts and their keyboard focus alive.
  const editorKey = JSON.stringify([props.addressId, props.id, locked, !!onChange, !!onSave, !!onCancel, !!onDelete])
  const actionKey = JSON.stringify([name, phone, detail, isDefault, error, saveText, deleteText])
  return (
    <View
      key={editorKey}
      id={props.id}
      className={cn('varo-address-edit', props.className)}
      style={props.style}
      onTap={stop}
      onInput={stop}
      onChange={stop}
    >
      <VInput
        className="varo-address-edit__name"
        label="收货人"
        ariaLabel="收货人（必填）"
        confirmType="next"
        value={name}
        disabled={locked}
        readOnly={!onChange}
        onChange={next => onChange?.(draft(next, phone, detail, isDefault))}
      />
      <VInput
        className="varo-address-edit__phone"
        label="联系电话"
        ariaLabel="联系电话（必填）"
        type="text"
        confirmType="next"
        value={phone}
        disabled={locked}
        readOnly={!onChange}
        onChange={next => onChange?.(draft(name, next, detail, isDefault))}
      />
      <VTextarea
        className="varo-address-edit__detail"
        label="详细地址"
        ariaLabel="详细地址（必填）"
        rows={2}
        value={detail}
        disabled={locked}
        readOnly={!onChange}
        onChange={next => onChange?.(draft(name, phone, next, isDefault))}
      />
      {missing && <Text className="varo-address-edit__required">{`${missing}为必填项`}</Text>}
      {error && <Text className="varo-address-edit__error">{error}</Text>}
      <View className="varo-address-edit__actions">
        <Fragment key={actionKey}>
          <VCheckbox
            className="varo-address-edit__default"
            label="设为默认地址"
            checked={isDefault ?? false}
            disabled={locked}
            readOnly={!onChange}
            onChange={next => onChange?.(draft(name, phone, detail, next))}
          />
          {onDelete && (
            <VButton className="varo-address-edit__delete" tone="danger" variant="text" disabled={locked} onClick={() => onDelete()}>
              {deleteText}
            </VButton>
          )}
          {onCancel && (
            <VButton className="varo-address-edit__cancel" variant="outline" disabled={locked} onClick={() => onCancel()}>
              取消
            </VButton>
          )}
          {onSave && (
            <VButton
              className="varo-address-edit__save"
              disabled={locked || !!missing}
              onClick={() => onSave(draft(name.trim(), phone.trim(), detail.trim(), isDefault))}
            >
              {saveText}
            </VButton>
          )}
        </Fragment>
      </View>
    </View>
  )
}
