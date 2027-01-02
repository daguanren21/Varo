// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { AddressEditValue, VAddressEditProps } from '../src'
import { View } from '@weapp-vite/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VAddressEdit } from '../src'
import { mount } from './host'

const address = { name: ' 李  明 ', phone: ' 000-01 02 ', detail: ' 东区\n A 座 ', isDefault: false }

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 1
}

function find(node: SerializedHostNode, name: string): SerializedHostNode | undefined {
  if (node.cl?.split(' ').includes(`varo-${name}`)) { return node }
  if (!node.cn) { return }
  for (const child of node.cn) {
    const match = find(child, name)
    if (match) { return match }
  }
}

function controls(element: ReactNode) {
  const page = mount(element)
  const editor = () => find(page.nodes()[0], 'address-edit')!
  const part = (name: string) => find(editor(), `address-edit__${name}`)!
  const field = (name: string) => find(part(name), name === 'detail' ? 'textarea__control' : 'input__control')!
  function queued() {
    const inputs = ['name', 'phone', 'detail'].map(field)
    const actions = ['default', 'cancel', 'save', 'delete'].map(part)
    return () => {
      for (const input of inputs) {
        page.dispatch(input, 'input', 'late input')
        page.dispatch(input, 'change', 'late change')
      }
      for (const button of actions) {
        page.dispatch(button)
        page.dispatch(find(button, 'button__label') ?? find(button, 'checkbox__label')!)
      }
    }
  }
  return { ...page, editor, part, field, queued }
}

function editor(initial: Partial<VAddressEditProps> = {}) {
  const parent = vi.fn()
  const onChange = vi.fn()
  const onSave = vi.fn()
  const onCancel = vi.fn()
  const onDelete = vi.fn()
  const render = (props: Partial<VAddressEditProps>) => (
    <View onTap={parent} onInput={parent} onChange={parent}>
      <VAddressEdit
        value={address}
        onChange={onChange}
        onSave={onSave}
        onCancel={onCancel}
        onDelete={onDelete}
        {...props}
      />
    </View>
  )
  const page = controls(render(initial))
  return {
    ...page,
    parent,
    onChange,
    onSave,
    onCancel,
    onDelete,
    update: (props: Partial<VAddressEditProps>) => page.root.render(render(props)),
  }
}

describe('WeChat React address editor', () => {
  it('fits five native levels and labels unlimited text hosts without serializing record metadata', () => {
    const value = { ...address, privateNote: 'owner-only metadata' }
    const page = editor({ addressId: 'private-key', id: 'form', className: 'local', style: 'width:280px', value })
    expect(depth(page.editor())).toBeLessThanOrEqual(5)
    expect(page.editor()).toMatchObject({ p: { id: 'form' }, st: 'width:280px' })
    expect(page.editor().cl).toContain('local')
    expect(JSON.stringify(page.setData.mock.calls)).not.toMatch(/private-key|owner-only metadata/)
    for (const [name, label] of [['name', '收货人'], ['phone', '联系电话'], ['detail', '详细地址']] as const) {
      expect(text(page.part(name))).toContain(label)
      expect(page.field(name).nn).toBe(name === 'detail' ? 'varo-textarea' : 'varo-text-input')
      expect(page.field(name).p?.value).toMatchObject({ text: address[name], ariaLabel: expect.stringContaining(label), maxLength: -1 })
    }
    expect(page.field('phone').p?.value).toMatchObject({ type: 'text', password: false })
    expect(text(page.part('default'))).toContain('默认地址')
    page.dispatch(page.field('name'), 'input', ' 新收件人 ')
    page.dispatch(page.field('name'), 'change', ' 新收件人 ')
    page.dispatch(page.field('phone'), 'confirm', 'forged')
    page.dispatch(page.part('default'))
    expect(page.onChange.mock.calls).toStrictEqual([[{ ...address, name: ' 新收件人 ' }], [{ ...address, isDefault: true }]])
    expect(page.field('name').p?.value).toMatchObject({ text: address.name })
    expect(page.part('default').cl).toContain('varo-checked-false')
    expect(page.onSave).not.toHaveBeenCalled()
    page.dispatch(page.part('save'))
    expect(page.onSave.mock.calls).toStrictEqual([[{ name: '李  明', phone: '000-01 02', detail: '东区\n A 座', isDefault: false }]])
    expect(page.parent).not.toHaveBeenCalled()
  })

  it('keeps keyboard focus and raw accepted drafts through edits, trimming only an explicit save', () => {
    const onSave = vi.fn()
    const onChange = vi.fn()
    function Owner() {
      const [value, setValue] = useState<AddressEditValue>({ name: '', phone: '', detail: '' })
      return <VAddressEdit value={value} onSave={onSave} onChange={(next) => { onChange(next); setValue(next) }} />
    }
    const page = controls(<Owner />)
    const detail = ` ${'示例小区'.repeat(80)}\n 2 号楼 `
    for (const [field, raw] of [['name', ' 孙  文 '], ['phone', ' 00-02-003 '], ['detail', detail]]) {
      const input = page.field(field)
      page.dispatch(input, 'focus')
      page.dispatch(input, 'input', ' ')
      page.dispatch(input, 'input', raw)
      expect(page.field(field).sid).toBe(input.sid)
      expect(page.part(field).cl).toContain('varo-focused-true')
      expect(page.field(field).p?.value).toMatchObject({ text: raw })
      page.dispatch(input, 'blur', raw)
    }
    const draft = { name: ' 孙  文 ', phone: ' 00-02-003 ', detail }
    expect(onChange.mock.calls.at(-1)).toStrictEqual([draft])
    page.dispatch(page.part('default'))
    expect(onChange.mock.calls.at(-1)).toStrictEqual([{ ...draft, isDefault: true }])
    expect(page.part('default').cl).toContain('varo-checked-true')
    expect(page.part('required')).toBeUndefined()
    expect(onSave).not.toHaveBeenCalled()
    page.dispatch(page.part('save'))
    expect(onSave.mock.calls).toStrictEqual([[{ name: '孙  文', phone: '00-02-003', detail: detail.trim(), isDefault: true }]])
    expect(page.field('detail').p?.value).toMatchObject({ text: detail })
  })

  it.each(['name', 'phone', 'detail'])('requires non-whitespace %s before accepting a save', (field) => {
    const page = editor({ value: { ...address, [field]: ' \t\n　' } })
    expect(text(page.part('required'))).toContain(text(page.part(field)))
    expect(text(page.part('required'))).toContain('必填')
    expect(page.part('save').p?.disabled).toBe(true)
    const invalid = page.part('save')
    page.dispatch(invalid)
    page.update({})
    page.dispatch(invalid)
    expect(page.onSave).not.toHaveBeenCalled()
    page.dispatch(page.part('save'))
    expect(page.onSave).toHaveBeenCalledOnce()
  })

  it('supports read-only review with independent actions and no implicit delete, save or parent tap', () => {
    const page = editor({ onChange: undefined, saveText: '确认使用', deleteText: '移除地址', error: '请重试' })
    expect(text(page.part('error'))).toBe('请重试')
    expect(text(page.part('save'))).toBe('确认使用')
    expect(text(page.part('delete'))).toBe('移除地址')
    for (const name of ['name', 'phone', 'detail']) {
      expect(page.field(name).p?.value).toMatchObject({ disabled: true })
      page.dispatch(page.field(name), 'input', 'replacement')
    }
    expect(page.part('default').p?.disabled).toBe(true)
    page.dispatch(page.part('default'))
    page.dispatch(page.part('error'))
    page.dispatch(page.part('delete').cn![0])
    expect(page.onDelete.mock.calls).toEqual([[]])
    expect(page.onCancel).not.toHaveBeenCalled()
    expect(page.onSave).not.toHaveBeenCalled()
    page.dispatch(page.part('cancel').cn![0])
    expect(page.onCancel.mock.calls).toEqual([[]])
    page.dispatch(page.part('save').cn![0])
    expect(page.onSave).toHaveBeenCalledExactlyOnceWith({ name: '李  明', phone: '000-01 02', detail: '东区\n A 座', isDefault: false })
    expect(page.parent).not.toHaveBeenCalled()
    page.update({ onSave: undefined, onDelete: undefined, onCancel: undefined, error: '请重试' })
    for (const name of ['save', 'cancel', 'delete']) { expect(page.part(name)).toBeUndefined() }
    page.dispatch(page.field('phone'), 'input', ' 00-07 ')
    expect(page.onChange).toHaveBeenCalledExactlyOnceWith({ ...address, phone: ' 00-07 ' })
    expect(text(page.part('error'))).toBe('请重试')
  })

  it.each(['busy', 'disabled'] as const)('locks all controls and retires pending events across %s', (lock) => {
    const page = editor()
    const before = page.queued()
    page.update({ [lock]: true })
    const during = page.queued()
    for (const name of ['name', 'phone', 'detail']) { expect(page.field(name).p?.value).toMatchObject({ disabled: true }) }
    for (const name of ['default', 'save', 'cancel', 'delete']) { expect(page.part(name).p?.disabled).toBe(true) }
    before()
    during()
    page.update({})
    before()
    during()
    for (const action of [page.onSave, page.onCancel, page.onChange, page.onDelete, page.parent]) {
      expect(action).not.toHaveBeenCalled()
    }
    page.dispatch(page.part('save'))
    expect(page.onSave).toHaveBeenCalledOnce()
  })

  it.each([
    { addressId: 'replacement' },
    { onSave: undefined },
    { onCancel: undefined },
    { onDelete: undefined },
    { onChange: undefined },
  ])('drops queued edits and actions on a record or permission switch: %o', (change) => {
    const page = editor()
    const before = page.queued()
    page.update(change)
    before()
    page.update({})
    before()
    for (const action of [page.onSave, page.onCancel, page.onChange, page.onDelete, page.parent]) {
      expect(action).not.toHaveBeenCalled()
    }
    page.dispatch(page.field('phone'), 'change', '00-012')
    expect(page.onChange).toHaveBeenCalledExactlyOnceWith({ ...address, phone: '00-012' })
  })

  it('drops late native events after closing and reopening the same record', () => {
    const page = editor({ addressId: 'home' })
    const before = page.queued()
    page.root.render(null)
    page.update({ addressId: 'home' })
    before()
    for (const action of [page.onSave, page.onCancel, page.onChange, page.onDelete, page.parent]) {
      expect(action).not.toHaveBeenCalled()
    }
    page.dispatch(page.part('delete'))
    expect(page.onDelete.mock.calls).toEqual([[]])
  })

  it.each([{ name: '李  明' }, { phone: ' 100-01 02 ' }, { detail: '西区' }, { isDefault: true }])(
    'retires queued save and delete intents when the owner accepts a different draft: %o',
    (edit) => {
      const page = editor()
      const save = page.part('save')
      const remove = page.part('delete').cn![0]
      page.update({ value: { ...address, ...edit } })
      page.dispatch(save)
      page.dispatch(remove)
      page.update({})
      page.dispatch(save)
      page.dispatch(remove)
      expect(page.onSave).not.toHaveBeenCalled()
      expect(page.onDelete).not.toHaveBeenCalled()
      expect(page.parent).not.toHaveBeenCalled()
    },
  )
})
