// Generated from registry/blocks/profile-edit/react.tsx; edit the Registry source.
import type { HostEventHandler } from '@weapp-vite/react'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { VButton } from '@varo-ui/react'
import { VInput } from '@varo-ui/react'
import { VSelect } from '@varo-ui/react'
import { VTextarea } from '@varo-ui/react'

export interface ProfileDraft {
  name: string
  phone: string
  city?: string | number
  bio: string
}

export interface ProfileCityOption {
  label: string
  value: string | number
  disabled?: boolean
}

export interface ProfileEditProps {
  initialProfile?: Partial<ProfileDraft>
  cities?: readonly ProfileCityOption[]
  loading?: boolean
  disabled?: boolean
  error?: string
  title?: string
  className?: string
  onSubmit?: (draft: ProfileDraft) => void
  onCancel?: () => void
}

const stop: HostEventHandler = event => event.stopPropagation()
const warning = { color: 'var(--varo-ui-danger-text)', fontSize: '14px' }
const noCities: readonly ProfileCityOption[] = []

function cityList(cities: readonly ProfileCityOption[]) {
  const seen = new Set<string | number>()
  const options = Array.from(cities, ({ label, value, disabled }) => {
    if (!label.trim() || seen.has(value) || (typeof value !== 'string' && !Number.isFinite(value))) {
      throw new TypeError('ProfileEdit requires non-empty city labels and unique string or finite number values')
    }
    seen.add(value)
    return { label, value, disabled }
  })
  return { options, key: JSON.stringify(options) }
}

export function ProfileEdit({
  initialProfile,
  cities = noCities,
  loading,
  disabled,
  error,
  title = '编辑个人资料',
  className,
  onSubmit,
  onCancel,
}: ProfileEditProps) {
  // The owner starts another editing session by changing the React key.
  const [initial] = useState<ProfileDraft>(() => ({
    name: initialProfile?.name?.trim() ?? '',
    phone: initialProfile?.phone?.replace(/\D/g, '') ?? '',
    city: initialProfile?.city,
    bio: initialProfile?.bio?.trim() ?? '',
  }))
  const [draft, setDraft] = useState(initial)
  const { options, key } = cityList(cities)
  const { city, phone } = draft
  const name = draft.name.trim()
  const bio = draft.bio.trim()
  const available = (value: ProfileDraft['city']) => value === undefined || cities.some(item => item.value === value && !item.disabled)
  const validCity = available(city)
  const changed = name !== initial.name || phone !== initial.phone || city !== initial.city || bio !== initial.bio
  const locked = Boolean(disabled || loading)
  const required = !name ? '请填写姓名' : !phone ? '请填写手机号' : ''
  const tooLong = draft.name.length > 16 || phone.length > 11 || draft.bio.length > 120
  const canSubmit = !locked && !required && !tooLong && validCity && changed

  function update(part: Partial<ProfileDraft>) {
    if (!locked) { setDraft(current => ({ ...current, ...part })) }
  }

  function submit() {
    if (canSubmit && available(city)) { onSubmit?.({ name, phone, city, bio }) }
  }

  return (
    <View
      key={locked ? 'locked' : 'editable'}
      className={className ? `varo-profile-edit ${className}` : 'varo-profile-edit'}
      style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '12px', lineHeight: 1.5, overflowWrap: 'anywhere' }}
      onTap={stop}
      onInput={stop}
      onChange={stop}
    >
      {title && <Text style={{ fontWeight: 600, fontSize: '18px' }}>{title}</Text>}
      <VInput
        className="varo-profile-edit__name"
        label="姓名"
        ariaLabel="姓名（必填）"
        placeholder="请输入姓名"
        confirmType="next"
        value={draft.name}
        disabled={locked}
        clearable
        maxLength={16}
        onChange={value => update({ name: value })}
      />
      <VInput
        className="varo-profile-edit__phone"
        label="手机号"
        ariaLabel="手机号（必填）"
        type="number"
        placeholder="请输入手机号"
        value={phone}
        disabled={locked}
        clearable
        onChange={value => update({ phone: value.replace(/\D/g, '').slice(0, 11) })}
      />
      <Text style={{ fontSize: '14px', fontWeight: 500 }}>所在城市（选填）</Text>
      <VSelect
        key={key}
        className="varo-profile-edit__city"
        placeholder="搜索城市"
        filterable
        clearable
        disabled={locked}
        options={options}
        value={validCity ? city : undefined}
        onChange={(value) => { if (!Array.isArray(value) && available(value)) { update({ city: value }) } }}
      />
      {!validCity && (
        <VButton
          className="varo-profile-edit__clear-city"
          variant="outline"
          disabled={locked}
          onClick={() => { if (!available(city)) { update({ city: undefined }) } }}
        >
          原城市已失效，点此清除
        </VButton>
      )}
      <VTextarea
        className="varo-profile-edit__bio"
        label="个人简介（选填）"
        placeholder="介绍一下自己"
        rows={3}
        value={draft.bio}
        disabled={locked}
        maxLength={120}
        showWordLimit
        onChange={value => update({ bio: value })}
      />
      {required && <Text style={warning}>{required}</Text>}
      {tooLong && <Text style={warning}>姓名最多 16 字，手机号最多 11 位，简介最多 120 字</Text>}
      {error && <Text className="varo-profile-edit__error" style={warning}>{error}</Text>}
      <View
        key={JSON.stringify([draft.name, phone, city, draft.bio, validCity, error])}
        style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}
      >
        {onCancel && <VButton className="varo-profile-edit__cancel" variant="outline" disabled={locked} onClick={() => onCancel()}>取消</VButton>}
        {onSubmit && (
          <VButton
            className="varo-profile-edit__save"
            style={{ flex: '1 1 112px' }}
            disabled={!canSubmit}
            loading={loading}
            loadingText="保存中…"
            onClick={submit}
          >
            保存资料
          </VButton>
        )}
      </View>
    </View>
  )
}
