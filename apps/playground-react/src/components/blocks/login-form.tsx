// Generated from registry/blocks/login-form/react.tsx; edit the Registry source.
import type { HostEventHandler } from '@weapp-vite/react'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { VButton } from '@varo-ui/react'
import { VInput } from '@varo-ui/react'
import { VSwitch } from '@varo-ui/react'

export interface LoginCredentials {
  phone: string
  password: string
  remember: boolean
}

export interface LoginFormProps {
  initialPhone?: string
  initialRemember?: boolean
  title?: string
  description?: string
  error?: string
  className?: string
  submitText?: string
  loading?: boolean
  disabled?: boolean
  onSubmit?: (credentials: LoginCredentials) => void
  onForgotPassword?: () => void
}

const stop: HostEventHandler = event => event.stopPropagation()
// Catch input host events at the boundary even when a locked field has no handlers.
const boundary = {
  onTap: stop,
  onInput: stop,
  onChange: stop,
  onFocus: stop,
  onBlur: stop,
  onConfirm: stop,
  onKeyboardHeightChange: stop,
}
const layout = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: '14px',
  minWidth: 0,
  fontSize: '14px',
  lineHeight: 1.5,
  overflowWrap: 'anywhere',
  color: 'var(--varo-ui-text)',
}
const options = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }
const action = { minHeight: '44px', minWidth: 0, padding: '0 4px', whiteSpace: 'normal' }

export function LoginForm({
  initialPhone = '',
  initialRemember = true,
  title = '欢迎回来',
  description = '使用手机号和密码登录你的账户',
  error,
  className,
  submitText = '登录',
  loading,
  disabled,
  onSubmit,
  onForgotPassword,
}: LoginFormProps) {
  const [draft, setDraft] = useState(() => ({
    phone: initialPhone,
    password: '',
    remember: initialRemember,
    revision: 0,
    confirmation: 0,
  }))
  const [session, setSession] = useState(0)
  const phone = draft.phone.trim()
  const locked = Boolean(loading || disabled)
  const canSubmit = !locked && !!phone && draft.password.length > 0 && !!onSubmit

  function edit(change: Partial<LoginCredentials>) {
    if (locked) { return }
    setDraft((current) => {
      const revision = current.revision + 1
      // An existing password confirmation belongs to the phone and preference
      // it was entered with. Keep the native field focused while typing in it.
      const confirmation = change.password === undefined ? revision : current.confirmation
      return { ...current, ...change, revision, confirmation }
    })
  }

  // Retire queued native input and change events without putting credentials in a React key.
  function clearPassword() {
    edit({ password: '' })
    setSession(current => current + 1)
  }

  function submit() {
    if (!canSubmit) { return }
    clearPassword()
    onSubmit?.({ phone, password: draft.password, remember: draft.remember })
  }

  function recover() {
    if (locked || !onForgotPassword) { return }
    clearPassword()
    onForgotPassword()
  }

  return (
    <View
      key={`${session}:${locked}`}
      {...boundary}
      className={className ? `varo-login-form ${className}` : 'varo-login-form'}
      style={layout}
    >
      {title && <Text style={{ fontWeight: 600, fontSize: '20px' }}>{title}</Text>}
      {description && <Text style={{ color: 'var(--varo-ui-text-regular)' }}>{description}</Text>}
      <VInput
        className="varo-login-form__phone"
        label="手机号"
        ariaLabel="手机号"
        placeholder="请输入手机号"
        clearable
        value={draft.phone}
        disabled={locked}
        confirmType="next"
        onChange={value => edit({ phone: value })}
      />
      <VInput
        key={`password:${draft.confirmation}:${!!onSubmit}`}
        className="varo-login-form__password"
        label="密码"
        ariaLabel="密码"
        type="password"
        placeholder="请输入密码"
        value={draft.password}
        disabled={locked}
        confirmType="done"
        onChange={value => edit({ password: value })}
        onConfirm={(event) => {
          event.stopPropagation()
          if (event.detail.value === draft.password) { submit() }
        }}
      />
      {error && <Text className="varo-login-form__error" style={{ color: 'var(--varo-ui-danger-text)' }}>{error}</Text>}
      <View key={`options:${draft.revision}`} style={options}>
        <VSwitch
          className="varo-login-form__remember"
          label="记住我"
          checked={draft.remember}
          style={{ width: 'auto', minHeight: '44px' }}
          disabled={locked}
          onChange={remember => edit({ remember })}
        />
        {onForgotPassword && (
          <VButton className="varo-login-form__forgot" variant="text" disabled={locked} style={action} onClick={recover}>
            忘记密码？
          </VButton>
        )}
      </View>
      <VButton
        key={`submit:${draft.revision}:${!!onSubmit}:${submitText}`}
        className="varo-login-form__submit"
        block
        size="lg"
        loading={loading}
        loadingText="登录中…"
        disabled={!canSubmit}
        onClick={submit}
      >
        {submitText}
      </VButton>
    </View>
  )
}
