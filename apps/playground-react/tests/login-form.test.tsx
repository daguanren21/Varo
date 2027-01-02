// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { LoginCredentials, LoginFormProps } from '../src/components/blocks/login-form'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { LoginForm } from '../src/components/blocks/login-form'

const phone = '00000000000'
const password = '  synthetic-only  '
function text(node: SerializedHostNode): string { return node.v ?? node.cn?.map(text).join('') ?? '' }
function depth(node: SerializedHostNode): number { return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0 }

function find(node: SerializedHostNode, name: string): SerializedHostNode | undefined {
  if (node.cl?.split(' ').includes(name)) { return node }
  if (node.cn) {
    for (const child of node.cn) {
      const match = find(child, name)
      if (match) { return match }
    }
  }
}

function login() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const capture = { onTap: parent, onInput: parent, onChange: parent, onBlur: parent, onFocus: parent, onConfirm: parent, onKeyboardHeightChange: parent }
  const onSubmit = vi.fn<(value: LoginCredentials) => void>()
  const onForgotPassword = vi.fn<() => void>()
  function render(props: LoginFormProps = {}, key = 'first') {
    root.render(
      <View {...capture}>
        <LoginForm key={key} onSubmit={onSubmit} onForgotPassword={onForgotPassword} {...props} />
      </View>,
    )
  }
  function fields() {
    const panel = root.getSnapshot().cn[0].cn![0]
    const part = (name: string) => find(panel, `varo-login-form__${name}`)
    return {
      panel,
      phone: find(part('phone')!, 'varo-input__control')!,
      password: find(part('password')!, 'varo-input__control')!,
      remember: part('remember')!,
      forgot: part('forgot'),
      submit: part('submit')!,
      error: part('error'),
    }
  }
  function send({ sid }: SerializedHostNode, type: 'tap' | 'input' | 'change' | 'confirm' | 'focus' | 'blur' | 'keyboardheightchange', value?: string) {
    root.dispatchEvent({ type, currentTarget: { dataset: { sid } }, detail: { value } })
  }
  function input(field: SerializedHostNode, value: string) { send(field, 'input', value) }
  function tap(...items: SerializedHostNode[]) { for (const item of items) { send(item, 'tap') } }
  return { render, fields, input, send, tap, parent, onSubmit, onForgotPassword }
}

it('isolates native events, masks only the password and trims only the submitted phone', () => {
  const { render, fields, input, send, tap, parent, onSubmit, onForgotPassword } = login()
  render({ title: '演练', description: '仅用示例值', error: '请重试', className: 'example-form' })
  const first = fields()
  expect(first.panel.cl?.split(' ')).toEqual(expect.arrayContaining(['varo-login-form', 'example-form']))
  expect(text(first.panel)).toMatch(/演练.*仅用示例值/s)
  expect(text(first.error!)).toBe('请重试')
  expect(text(first.remember)).toBe('记住我')
  expect(first.remember.cl).toContain('varo-state-checked')
  expect(text(first.forgot!)).toBe('忘记密码？')
  expect(text(first.submit)).toBe('登录')
  expect(first.phone.p?.value).toMatchObject({ type: 'text', password: false, text: '' })
  const raw = `  ${phone}  `
  tap(first.panel)
  input(first.phone, raw)
  input(first.password, 'retired')
  expect(fields().password.p?.value).toMatchObject({ text: '' })
  input(fields().password, password)
  send(fields().password, 'change', password)
  tap(fields().remember.cn![0])
  const ready = fields()
  expect(depth(ready.panel)).toBeLessThanOrEqual(4)
  expect(ready.phone.p?.value).toMatchObject({ text: raw })
  expect(ready.password.nn).toBe('varo-text-input')
  expect(ready.password.p?.value).toMatchObject({ type: 'text', password: true, text: password })
  expect(text(ready.panel)).not.toContain(password.trim())
  const outsidePassword = JSON.stringify(ready.panel, function (key, value) {
    return this === ready.password.p?.value && key === 'text' ? undefined : value
  })
  expect(outsidePassword).not.toContain(password.trim())
  expect(ready.remember.cl).toContain('varo-state-unchecked')
  expect(ready.submit.p?.disabled).toBe(false)
  tap(ready.submit.cn![0])
  expect(onSubmit.mock.calls).toEqual([[{ phone, password, remember: false }]])
  const submitted = onSubmit.mock.calls[0][0]
  submitted.phone = 'changed'
  submitted.remember = true
  input(ready.password, 'late-input')
  send(ready.password, 'change', password)
  const cleared = fields()
  expect(cleared.phone.p?.value).toMatchObject({ text: raw })
  expect(cleared.remember.cl).toContain('varo-state-unchecked')
  expect(cleared.password.p?.value).toMatchObject({ text: '', password: true })
  expect(cleared.submit.p?.disabled).toBe(true)
  input(cleared.password, '   ')
  tap(ready.submit)
  expect(onSubmit).toHaveBeenCalledOnce()
  tap(fields().submit)
  expect(onSubmit.mock.calls[1]).toEqual([{ phone, password: '   ', remember: false }])
  expect(onSubmit.mock.calls[1][0]).not.toBe(submitted)
  expect(onSubmit).toHaveBeenCalledTimes(2)
  expect(onForgotPassword).not.toHaveBeenCalled()
  expect(parent).not.toHaveBeenCalled()
})

it('requires a nonblank phone, a nonempty password and an active submit handler for both actions', () => {
  const { render, fields, input, send, tap, onSubmit } = login()
  const props = { initialPhone: phone, onForgotPassword: undefined, submitText: '提交示例' }
  render(props)
  expect(fields().forgot).toBeUndefined()
  expect(text(fields().submit)).toBe('提交示例')
  expect(fields().submit.p?.disabled).toBe(true)
  tap(fields().submit)
  send(fields().password, 'confirm', '')
  input(fields().phone, '   ')
  input(fields().password, password)
  expect(fields().submit.p?.disabled).toBe(true)
  tap(fields().submit)
  send(fields().password, 'confirm', password)
  input(fields().phone, phone)
  const active = fields()
  expect(active.submit.p?.disabled).toBe(false)
  render({ ...props, onSubmit: undefined })
  const unowned = fields()
  expect(unowned.submit.p?.disabled).toBe(true)
  tap(unowned.submit)
  send(unowned.password, 'confirm', password)
  render(props)
  tap(active.submit, unowned.submit)
  send(active.password, 'confirm', password)
  send(unowned.password, 'confirm', password)
  expect(onSubmit).not.toHaveBeenCalled()
  expect(fields().password.p?.value).toMatchObject({ text: password })
  expect(fields().submit.p?.disabled).toBe(false)
  send(fields().password, 'confirm', password)
  expect(onSubmit.mock.calls).toEqual([[{ phone, password, remember: true }]])
})

it('accepts only a matching current password confirmation, never a phone confirm or retired keyboard event', () => {
  const { render, fields, input, send, onSubmit } = login()
  render({ initialPhone: phone, initialRemember: false })
  input(fields().password, 'earlier')
  input(fields().password, password)
  const ready = fields()
  send(ready.phone, 'confirm', phone)
  send(ready.password, 'confirm', 'earlier')
  send(ready.password, 'confirm', password.trim())
  expect(onSubmit).not.toHaveBeenCalled()
  send(ready.password, 'confirm', password)
  expect(onSubmit.mock.calls).toEqual([[{ phone, password, remember: false }]])
  expect(fields().password.p?.value).toMatchObject({ text: '' })
  input(fields().password, password)
  send(ready.password, 'confirm', password)
  expect(onSubmit).toHaveBeenCalledOnce()
  expect(fields().password.p?.value).toMatchObject({ text: password })
})

it('rejects confirmations queued for a different phone or remember preference, even after restoration', () => {
  const { render, fields, send, input, tap, onSubmit } = login()
  render()
  input(fields().password, password)
  const missingPhone = fields()
  input(missingPhone.phone, phone)
  send(missingPhone.password, 'confirm', password)
  expect(onSubmit).not.toHaveBeenCalled()
  const current = fields()
  input(current.phone, '001')
  input(current.phone, phone)
  send(current.password, 'confirm', password)
  expect(onSubmit).not.toHaveBeenCalled()
  const checked = fields()
  tap(checked.remember)
  send(checked.password, 'confirm', password)
  expect(onSubmit).not.toHaveBeenCalled()
  send(fields().password, 'confirm', password)
  expect(onSubmit.mock.calls).toEqual([[{ phone, password, remember: false }]])
})

it('does not revive a queued confirmation when text is erased before changing the phone and retyped afterwards', () => {
  const { render, fields, input, send, onSubmit } = login()
  render({ initialPhone: phone })
  input(fields().password, password)
  const previous = fields().password
  input(previous, '')
  input(fields().phone, '0002')
  input(fields().password, password)
  send(previous, 'confirm', password)
  expect(onSubmit).not.toHaveBeenCalled()
  send(fields().password, 'confirm', password)
  expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ phone: '0002', password, remember: true })
})

it('keeps the focused field when optional recovery changes and uses the latest submit callback', () => {
  const { render, fields, send, input, onSubmit } = login()
  render({ initialPhone: phone })
  const original = fields()
  send(original.password, 'focus')
  input(original.password, 'a')
  const replacement = vi.fn()
  render({ onForgotPassword: undefined, onSubmit: replacement })
  expect(fields().password.sid).toBe(original.password.sid)
  expect(fields().phone.sid).toBe(original.phone.sid)
  input(original.password, password)
  send(original.password, 'confirm', password)
  expect(onSubmit).not.toHaveBeenCalled()
  expect(replacement).toHaveBeenCalledExactlyOnceWith({ phone, password, remember: true })
})

it.each([false, true])('isolates keyboard events on both native inputs when disabled=%s', (disabled) => {
  const { render, fields, send, parent } = login()
  render({ disabled })
  for (const input of [fields().phone, fields().password]) {
    for (const event of ['focus', 'keyboardheightchange', 'blur', 'confirm'] as const) {
      send(input, event, 'demo')
    }
  }
  expect(parent.mock.calls.map(([event]) => event.type)).toEqual([])
})

it('retires submit and recovery taps on edits, and recovery clears the password without forwarding data', () => {
  const { render, fields, input, send, tap, onSubmit, onForgotPassword, parent } = login()
  render({ initialPhone: phone })
  input(fields().password, password)
  const beforePhone = fields()
  input(beforePhone.phone, '0001')
  input(beforePhone.phone, phone)
  tap(beforePhone.submit, beforePhone.forgot!)
  const beforePassword = fields()
  input(beforePassword.password, 'replacement')
  tap(beforePassword.submit, beforePassword.forgot!)
  const beforeToggle = fields()
  tap(beforeToggle.remember, beforeToggle.submit, beforeToggle.forgot!)
  const previousRecovery = fields().forgot!
  render({ onForgotPassword: undefined })
  expect(fields().forgot).toBeUndefined()
  render()
  tap(previousRecovery)
  expect(onForgotPassword).not.toHaveBeenCalled()
  const current = fields()
  expect(current.password.p?.value).toMatchObject({ text: 'replacement' })
  tap(current.forgot!.cn![0], current.forgot!)
  input(current.password, 'late')
  send(current.password, 'change', 'replacement')
  send(current.password, 'confirm', 'replacement')
  expect(onForgotPassword.mock.calls).toEqual([[]])
  expect(onSubmit).not.toHaveBeenCalled()
  expect(fields().password.p?.value).toMatchObject({ text: '' })
  expect(fields().submit.p?.disabled).toBe(true)
  expect(fields().phone.p?.value).toMatchObject({ text: phone })
  expect(fields().remember.cl).toContain('varo-state-unchecked')
  expect(parent).not.toHaveBeenCalled()
})

it('keeps the mounted draft through a parent error, then retires all old controls for a new identity', () => {
  const { render, fields, input, send, tap, onSubmit, onForgotPassword } = login()
  render()
  input(fields().phone, phone)
  input(fields().password, password)
  const next = { initialPhone: '0002', initialRemember: false, error: '稍后再试' }
  render(next)
  const before = fields()
  expect(text(before.error!)).toBe(next.error)
  expect(before.phone.p?.value).toMatchObject({ text: phone })
  expect(before.password.p?.value).toMatchObject({ text: password })
  expect(before.remember.cl).toContain('varo-state-checked')
  render(next, 'second')
  expect(fields().password.p?.value).toMatchObject({ text: '' })
  input(fields().password, 'new-draft')
  input(before.phone, '0003')
  input(before.password, 'old-draft')
  send(before.password, 'confirm', 'new-draft')
  tap(before.remember, before.submit, before.forgot!)
  expect(onSubmit).not.toHaveBeenCalled()
  expect(onForgotPassword).not.toHaveBeenCalled()
  tap(fields().submit)
  expect(onSubmit.mock.calls).toEqual([[{ phone: next.initialPhone, password: 'new-draft', remember: false }]])
})

it.each(['loading', 'disabled'] as const)('locks every control during %s and rejects queued events after unlock', (lock) => {
  const { render, fields, input, send, tap, onSubmit, onForgotPassword, parent } = login()
  render({ initialPhone: phone })
  input(fields().password, password)
  const before = fields()
  render({ [lock]: true })
  const locked = fields()
  expect(depth(locked.panel)).toBeLessThanOrEqual(4)
  expect(locked.phone.p?.value).toMatchObject({ disabled: true })
  expect(locked.password.p?.value).toMatchObject({ disabled: true, password: true })
  for (const action of [locked.submit, locked.forgot!, locked.remember]) { expect(action.p?.disabled).toBe(true) }
  function replay(page: typeof locked) {
    send(page.password, 'confirm', password)
    tap(page.submit, page.forgot!, page.remember)
    input(page.phone, '0004')
    send(page.password, 'change', 'blocked')
  }
  replay(locked)
  render()
  replay(before)
  replay(locked)
  expect(onSubmit).not.toHaveBeenCalled()
  expect(onForgotPassword).not.toHaveBeenCalled()
  const current = fields()
  expect(current.phone.p?.value).toMatchObject({ text: phone, disabled: false })
  expect(current.password.p?.value).toMatchObject({ text: password, disabled: false })
  expect(current.remember.cl).toContain('varo-state-checked')
  input(current.password, 'unlocked')
  tap(fields().remember)
  tap(fields().submit)
  expect(onSubmit.mock.calls).toEqual([[{ phone, password: 'unlocked', remember: false }]])
  expect(parent).not.toHaveBeenCalled()
})
