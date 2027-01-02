// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { AddressListItem, VAddressListProps } from '../src'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VAddressList } from '../src'
import { mount } from './host'

const home = { id: 'private-home-42', name: '小林', phone: '000-101 02-34', detail: '示例路 1 号', isDefault: true, actionText: '送到家' }
const office = { id: 'private-office-78', name: '小周', phone: '(3)-2-1', detail: '示例楼 2 层' }
const items: readonly AddressListItem[] = [home, office]

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function findAll(node: SerializedHostNode, matches: (child: SerializedHostNode) => boolean) {
  const found: SerializedHostNode[] = []
  function visit(child: SerializedHostNode) {
    if (matches(child)) { found.push(child) }
    child.cn?.forEach(visit)
  }
  visit(node)
  return found
}

function book(initial: Partial<VAddressListProps> = {}) {
  const onSelect = vi.fn()
  const onEdit = vi.fn()
  const onAdd = vi.fn()
  const onRetry = vi.fn()
  const render = (props: Partial<VAddressListProps>) => (
    <VAddressList items={items} onSelect={onSelect} onEdit={onEdit} onAdd={onAdd} onRetry={onRetry} {...props} />
  )
  const page = mount(render(initial))
  const list = () => page.nodes()[0]
  const byClass = (name: string, node = list()) => findAll(node, child => !!child.cl?.split(' ').includes(name))
  const rows = () => byClass('varo-address-card')
  const part = (name: string, index = 0) => byClass(`varo-address-card__${name}`, rows()[index])[0]
  const add = () => byClass('varo-address-list__add')[0]
  const retry = () => byClass('varo-address-list__retry')[0]
  const buttons = (node = list()) => findAll(node, child => child.nn === 'button')
  function tap(...targets: SerializedHostNode[]) {
    for (const target of targets) { page.dispatch(target) }
  }
  const update = (props: Partial<VAddressListProps>) => page.root.render(render(props))
  return { ...page, list, byClass, rows, part, add, retry, buttons, tap, update, onSelect, onEdit, onAdd, onRetry }
}

describe('WeChat React address list', () => {
  it('keeps business IDs and unmasked phones out of host snapshots and patches', () => {
    const page = book({ id: 'delivery', className: 'saved', style: 'width:300px', selectedId: home.id, busyId: office.id })
    expect(page.list()).toMatchObject({ p: { id: 'delivery' }, st: 'width:300px' })
    expect(page.list().cl?.split(' ')).toEqual(expect.arrayContaining(['varo-address-list', 'saved']))
    expect(depth(page.list())).toBeLessThanOrEqual(5)
    expect(text(page.part('phone'))).toBe('****0234')
    expect(text(page.part('phone', 1))).toBe('****')
    page.update({ selectedId: office.id, items: [office, home] })
    const host = JSON.stringify([page.nodes(), page.setData.mock.calls])
    for (const item of items) {
      expect(host).not.toContain(item.id)
      expect(host).not.toContain(item.phone)
    }
    page.update({ maskPhone: false })
    expect(page.byClass('varo-address-card__phone').map(text)).toEqual([home.phone, office.phone])
    page.update({})
    expect(text(page.part('phone'))).toBe('****0234')
  })

  it('renders a static address book without handlers and never treats the default as a selection', () => {
    const page = book({ onSelect: undefined, onEdit: undefined, onAdd: undefined, onRetry: undefined })
    expect(page.buttons()).toEqual([])
    expect(page.byClass('varo-address-card__name').map(text)).toEqual([home.name, office.name])
    expect(text(page.part('default'))).toBe('默认')
    expect(page.byClass('varo-address-card__selected')).toEqual([])
    expect(text(page.list())).not.toContain(home.actionText)
  })

  it('emits only the tapped ID, including reselection, and follows owner selection across reorder and removal', () => {
    const page = book({ editText: '修改' })
    expect(text(page.part('select'))).toContain(home.actionText)
    expect(text(page.part('edit', 1))).toBe('修改')
    page.tap(page.part('edit', 1).cn![0])
    expect(page.onEdit.mock.calls).toEqual([[office.id]])
    expect(page.onSelect).not.toHaveBeenCalled()
    page.tap(page.part('detail', 1))
    expect(page.byClass('varo-address-card__selected')).toEqual([])
    page.update({ items: [office, home], selectedId: office.id })
    expect(text(page.part('selected'))).toBe('已选中')
    expect(page.part('selected', 1)).toBeUndefined()
    page.tap(page.part('select'), page.part('detail', 1))
    expect(page.onSelect.mock.calls).toEqual([[office.id], [office.id], [home.id]])
    expect(page.onEdit.mock.calls).toEqual([[office.id]])
    expect(page.part('selected')).toBeDefined()
    page.update({ items: [home], selectedId: office.id })
    expect(page.byClass('varo-address-card__selected')).toEqual([])
  })

  it('omits only the denied action per address and never makes an edit-only summary selectable', () => {
    const page = book({ items: [{ ...home, selectDisabled: true }, { ...office, editDisabled: true }] })
    expect(page.part('select')).toBeUndefined()
    expect(page.part('edit', 1)).toBeUndefined()
    page.tap(page.part('detail'), page.part('edit'), page.part('select', 1))
    expect(page.onSelect.mock.calls).toEqual([[office.id]])
    expect(page.onEdit.mock.calls).toEqual([[home.id]])
  })

  it('offers add on an empty list and discards taps from a revoked add permission', () => {
    const empty = { items: [], emptyText: '还没有地址', addText: '新建地址' }
    const page = book(empty)
    expect(page.rows()).toEqual([])
    expect(text(page.byClass('varo-empty')[0])).toContain(empty.emptyText)
    expect(depth(page.list())).toBeLessThanOrEqual(5)
    const add = page.add()
    expect(text(add)).toBe(empty.addText)
    page.update({ ...empty, onAdd: undefined })
    expect(page.add()).toBeUndefined()
    page.update(empty)
    page.tap(add)
    expect(page.onAdd).not.toHaveBeenCalled()
    page.tap(page.add())
    expect(page.onAdd.mock.calls).toEqual([[]])
    page.update({})
    expect(page.byClass('varo-empty')).toEqual([])
  })

  it('retains failed data but accepts only a current, authorized retry', () => {
    const error = '地址同步失败'
    const page = book()
    expect(page.retry()).toBeUndefined()
    const before = page.buttons()
    page.update({ error })
    expect(text(page.list())).toContain(error)
    expect(page.byClass('varo-address-card__detail').map(text)).toEqual([home.detail, office.detail])
    expect(depth(page.list())).toBeLessThanOrEqual(5)
    const retry = page.retry()
    page.tap(...before, ...page.buttons())
    expect(page.onRetry.mock.calls).toEqual([[]])
    page.update({ error, onRetry: undefined })
    expect(page.retry()).toBeUndefined()
    page.update({ error })
    page.tap(retry)
    const restored = page.retry()
    page.update({})
    expect(page.retry()).toBeUndefined()
    page.tap(restored, ...before)
    expect(page.onRetry.mock.calls).toEqual([[]])
    expect(page.onSelect).not.toHaveBeenCalled()
    expect(page.onEdit).not.toHaveBeenCalled()
    expect(page.onAdd).not.toHaveBeenCalled()
  })

  it.each(['loading', 'disabled'] as const)('locks all actions, including retry, during and across %s', (lock) => {
    const page = book()
    for (const error of [undefined, '读取失败']) {
      page.update({ error })
      const before = page.buttons()
      page.update({ error, [lock]: true })
      const during = page.buttons()
      for (const button of during) { expect(button.p?.disabled).toBe(true) }
      page.tap(...before, ...during)
      page.update({ error })
      page.tap(...before, ...during)
    }
    expect(page.onSelect).not.toHaveBeenCalled()
    expect(page.onEdit).not.toHaveBeenCalled()
    expect(page.onAdd).not.toHaveBeenCalled()
    expect(page.onRetry).not.toHaveBeenCalled()
    page.tap(page.retry())
    expect(page.onRetry.mock.calls).toEqual([[]])
  })

  it.each([{ busyId: home.id }, { items: [{ ...home, disabled: true }, office] }])('locks only the affected row: %j', (lock) => {
    const page = book()
    const before = page.buttons(page.rows()[0])
    page.update(lock)
    const blocked = page.buttons(page.rows()[0])
    for (const button of blocked) { expect(button.p?.disabled).toBe(true) }
    page.tap(...blocked, page.part('detail'), page.part('select', 1), page.part('edit', 1), page.add())
    page.update({})
    page.tap(...before, ...blocked)
    expect(page.onSelect.mock.calls).toEqual([[office.id]])
    expect(page.onEdit.mock.calls).toEqual([[office.id]])
    expect(page.onAdd.mock.calls).toEqual([[]])
  })

  it.each([
    { items: [{ ...home, id: 'replacement' }, office] },
    { items: [{ ...home, phone: '000-999 02-34' }, office] },
    { items: [{ ...home, detail: '示例路 3 号' }, office] },
    { items: [{ ...home, actionText: '改送这里' }, office] },
    { items: [{ ...home, selectDisabled: true }, office] },
    { items: [{ ...home, editDisabled: true }, office] },
    { onSelect: undefined },
    { onEdit: undefined },
    { selectedId: office.id },
    { maskPhone: false },
    { editText: '修改' },
  ])('never redirects queued row or child taps after replacement and restoration: %j', (change) => {
    const page = book()
    const old = [page.part('select'), page.part('detail'), page.part('edit'), page.part('edit').cn![0]]
    page.update(change)
    page.tap(...old)
    page.update({})
    page.tap(...old)
    expect(page.onSelect).not.toHaveBeenCalled()
    expect(page.onEdit).not.toHaveBeenCalled()
    page.tap(page.part('select'), page.part('edit'))
    expect(page.onSelect.mock.calls).toEqual([[home.id]])
    expect(page.onEdit.mock.calls).toEqual([[home.id]])
  })

  it.each([
    { id: home.id },
    { id: '  ' },
    { name: '\t' },
    { phone: '  ' },
    { detail: ' ' },
    { isDefault: true },
  ])('rejects invalid address data even on a disabled row with no handlers: %j', (invalid) => {
    const disabled = { ...office, disabled: true, ...invalid }
    expect(() => act(() => { mount(<VAddressList items={[home, disabled]} />) })).toThrow()
  })
})
