// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ProfileDraft, ProfileEditProps } from '../src/components/blocks/profile-edit'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { act } from 'react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { ProfileEdit } from '../src/components/blocks/profile-edit'

const cities = [
  { label: '杭州', value: 0 },
  { label: '苏州', value: '0' },
  { label: '上海', value: '' },
  { label: '南京', value: 'nj', disabled: true },
]
const initial = Object.freeze({ name: '示例旅客', phone: '00000000000', city: 0, bio: '散步', note: 'private:do-not-copy' })
function text(node: SerializedHostNode): string { return node.v ?? node.cn?.map(text).join('') ?? '' }
function depth(node: SerializedHostNode): number { return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0 }

function editor() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const onCancel = vi.fn()
  const onSubmit = vi.fn<(value: ProfileDraft) => void>()
  function render(props: ProfileEditProps = {}, key = 'first') {
    root.render(
      <View onTap={parent} onInput={parent} onChange={parent}>
        <ProfileEdit key={key} initialProfile={initial} cities={cities} onSubmit={onSubmit} onCancel={onCancel} {...props} />
      </View>,
    )
  }
  function fields() {
    const panel = root.getSnapshot().cn[0].cn![0]
    const nodes = [panel]
    for (const node of nodes) { if (node.cn) { nodes.push(...node.cn) } }
    const parts = (name: string) => nodes.filter(item => item.cl?.split(' ').includes(`varo-${name}`))
    const part = (name: string) => parts(name)[0]
    const [name, phone] = parts('input__control')
    return {
      panel,
      name,
      phone,
      bio: part('textarea__control'),
      city: part('select__filter-input'),
      options: parts('select__option'),
      clear: part('select__clear'),
      clearInvalid: part('profile-edit__clear-city'),
      submit: part('profile-edit__save'),
      cancel: part('profile-edit__cancel'),
    }
  }
  function send({ sid }: SerializedHostNode, type: 'tap' | 'input' | 'change', value?: string) {
    root.dispatchEvent({ type, currentTarget: { dataset: { sid } }, detail: { value } })
  }
  function input(field: SerializedHostNode, value: string) { send(field, 'input', value) }
  function tap(...items: SerializedHostNode[]) { for (const item of items) { send(item, 'tap') } }
  return { render, fields, input, send, tap, onCancel, onSubmit, parent }
}

it('isolates form events, filters city labels and submits only a fresh normalized draft', () => {
  const { render, fields, input, send, tap, parent, onSubmit } = editor()
  render()
  const first = fields()
  expect(first.city.p?.value).toBe('杭州')
  expect(first.submit.p?.disabled).toBe(true)
  expect(JSON.stringify(first.panel)).not.toContain(initial.note)
  input(first.name, '  小林  ')
  input(first.phone, '00-123')
  send(first.phone, 'change', '00-123')
  input(first.bio, '  徒步\n露营  ')
  tap(first.city)
  expect(depth(fields().panel)).toBeLessThanOrEqual(4)
  tap(fields().options[3])
  expect(fields().city.p?.value).toBe('杭州')
  input(fields().city, '无匹配')
  expect(text(fields().panel)).toContain('暂无匹配项')
  input(fields().city, '苏')
  expect(fields().options.map(text)).toEqual(['苏州'])
  tap(fields().options[0])
  const next = fields()
  expect(next.city.p?.value).toBe('苏州')
  expect(next.name.sid).toBe(first.name.sid)
  expect(next.phone.p?.value).toMatchObject({ text: '00123' })
  tap(next.submit.cn![0])
  expect(onSubmit.mock.calls).toEqual([[{ name: '小林', phone: '00123', city: '0', bio: '徒步\n露营' }]])
  onSubmit.mock.calls[0][0].name = '不应影响输入框'
  expect(fields().name.p?.value).toMatchObject({ text: '  小林  ' })
  expect(parent).not.toHaveBeenCalled()
})

it('rejects blank, non-digit and unchanged values and limits native edits without splitting a surrogate pair', () => {
  const { render, fields, input, tap, onSubmit } = editor()
  render()
  input(fields().name, '  ')
  expect(text(fields().panel)).toContain('请填写姓名')
  tap(fields().submit)
  input(fields().name, ` ${initial.name} `)
  expect(fields().submit.p?.disabled).toBe(true)
  input(fields().phone, 'abc')
  expect(text(fields().panel)).toContain('请填写手机号')
  tap(fields().submit)
  expect(onSubmit).not.toHaveBeenCalled()
  input(fields().phone, '00123456789012')
  input(fields().name, `${'李'.repeat(15)}𠮷`)
  input(fields().bio, `${'远'.repeat(119)}𠮷`)
  tap(fields().submit)
  expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ name: '李'.repeat(15), phone: '00123456789', bio: '远'.repeat(119), city: 0 })
})

it('counts digits rather than separators when a formatted phone is pasted', () => {
  const { render, fields, input, tap, onSubmit } = editor()
  render()
  input(fields().phone, '000-0000-0042')
  tap(fields().submit)
  expect(onSubmit.mock.calls[0][0].phone).toBe('00000000042')
})

it('does not clear a revoked city using a tap queued before a lock', () => {
  const { render, fields, tap, onSubmit } = editor()
  const props = { cities: cities.slice(1) }
  render(props)
  const before = fields()
  render({ ...props, loading: true })
  const pending = fields()
  render(props)
  tap(before.clearInvalid, pending.clearInvalid)
  tap(fields().submit)
  expect(onSubmit).not.toHaveBeenCalled()
  expect(fields().clearInvalid).toBeDefined()
  tap(fields().clearInvalid)
  tap(fields().submit)
  expect(onSubmit.mock.calls.map(([draft]) => draft.city)).toEqual([undefined])
})

it('preserves a draft across parent renders and errors, but a new identity retires queued saves and inputs', () => {
  const { render, fields, input, tap, onSubmit, onCancel } = editor()
  render()
  input(fields().name, '甲')
  const earlier = fields()
  input(earlier.name, '乙')
  input(earlier.name, '甲')
  tap(earlier.submit, earlier.cancel)
  const retry = { initialProfile: { name: '其他用户' }, error: '请稍后重试' }
  render(retry)
  expect(text(fields().panel)).toContain(retry.error)
  expect(fields().name.p?.value).toMatchObject({ text: '甲' })
  const current = fields()
  tap(current.cancel)
  expect(onCancel).toHaveBeenCalledOnce()
  render(retry, 'second')
  input(earlier.name, '丙')
  tap(current.submit, current.submit.cn![0])
  expect(fields().name.p?.value).toMatchObject({ text: '其他用户' })
  expect(fields().submit.p?.disabled).toBe(true)
  expect(onSubmit).not.toHaveBeenCalled()
})

it.each(['disabled', 'loading'] as const)('blocks input, cancellation, selection and late events across %s', (lock) => {
  const { render, fields, input, tap, onSubmit, onCancel } = editor()
  render()
  input(fields().bio, '保留')
  tap(fields().city)
  const before = fields()
  render({ [lock]: true })
  const locked = fields()
  expect(locked.options).toEqual([])
  input(locked.name, '不可变')
  tap(locked.cancel, locked.submit, before.options[1])
  render()
  tap(before.submit, before.cancel, locked.submit, locked.cancel, before.options[1])
  input(before.bio, '晚到的输入')
  const current = fields()
  expect(current.options).toEqual([])
  tap(current.submit)
  expect(onCancel).not.toHaveBeenCalled()
  expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ name: initial.name, phone: initial.phone, city: 0, bio: '保留' })
})

it('requires explicit recovery after a selected city disappears or is disabled; blank IDs remain distinct from clear', () => {
  const { render, fields, tap, input, onSubmit } = editor()
  render()
  input(fields().name, '小林')
  const valid = fields()
  render({ cities: cities.slice(1) })
  tap(valid.submit, fields().submit)
  expect(fields().submit.p?.disabled).toBe(true)
  render({ cities: [{ ...cities[0], disabled: true }, cities[2]] })
  tap(fields().submit)
  expect(onSubmit).not.toHaveBeenCalled()
  tap(fields().clearInvalid)
  tap(fields().city)
  tap(fields().options[1])
  expect(fields().city.p?.value).toBe('上海')
  tap(fields().submit)
  tap(fields().clear)
  tap(fields().submit)
  expect(onSubmit.mock.calls.map(([draft]) => draft.city)).toEqual(['', undefined])
})

it('rechecks the live city grant at submission and on a same-array render', () => {
  const { render, fields, input, tap, onSubmit } = editor()
  const options = [{ value: 0, label: '杭州', disabled: false }]
  render({ cities: options })
  input(fields().name, '小林')
  options[0].disabled = true
  tap(fields().submit)
  expect(onSubmit).not.toHaveBeenCalled()
  render({ cities: options })
  expect(fields().submit.p?.disabled).toBe(true)
  expect(fields().clearInvalid).toBeDefined()
  options[0].disabled = false
  render({ cities: options })
  expect(fields().submit.p?.disabled).toBe(false)
  options.length = 0
  render({ cities: options })
  expect(fields().clearInvalid).toBeDefined()
  tap(fields().submit)
  expect(onSubmit).not.toHaveBeenCalled()
})

it('does not apply an earlier city clear after selecting another typed value', () => {
  const { render, fields, tap, onSubmit } = editor()
  render()
  const previous = fields().clear
  tap(fields().city)
  tap(fields().options[1])
  tap(previous)
  expect(fields().city.p?.value).toBe('苏州')
  tap(fields().submit)
  expect(onSubmit.mock.calls[0][0].city).toBe('0')
})

it('refuses ambiguous city identities instead of selecting the wrong label', () => {
  const { render } = editor()
  expect(() => act(() => render({ cities: [cities[0], { label: '温州', value: 0 }] }))).toThrow(/unique/)
})
