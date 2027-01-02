// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { VAddressCardProps } from '../src'
import { View } from '@weapp-vite/react'
import { describe, expect, it, vi } from 'vitest'
import { VAddressCard } from '../src'
import { mount } from './host'

const address = { name: '示例收件人', phone: '000-000 04-27', detail: '示例自提点 A' }

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function find(node: SerializedHostNode, part: string): SerializedHostNode | undefined {
  if (node.cl?.split(' ').includes(`varo-address-card__${part}`)) { return node }
  if (!node.cn) { return }
  for (const child of node.cn) {
    const match = find(child, part)
    if (match) { return match }
  }
}

function card(initial: VAddressCardProps = {}) {
  const parent = vi.fn()
  const onSelect = vi.fn()
  const onEdit = vi.fn()
  const render = (props: VAddressCardProps) => (
    <View onTap={parent}>
      <VAddressCard {...address} onSelect={onSelect} onEdit={onEdit} {...props} />
    </View>
  )
  const page = mount(render(initial))
  const part = (name: string) => find(page.nodes()[0], name)!
  function queued() {
    const taps = [part('select'), part('detail'), part('edit'), part('edit').cn![0]]
    return () => { for (const tap of taps) { page.dispatch(tap) } }
  }
  return { ...page, parent, onSelect, onEdit, part, queued, update: (props: VAddressCardProps) => page.root.render(render(props)) }
}

describe('WeChat React address card', () => {
  it('renders a static summary by default and never sends the original phone to the host', () => {
    const page = mount(<VAddressCard {...address} id="home" className="delivery" style="width:280px" isDefault selected />)
    const row = page.nodes()[0]
    expect(row).toMatchObject({ p: { id: 'home' }, st: 'width:280px' })
    expect(row.cl?.split(' ')).toEqual(expect.arrayContaining(['varo-address-card', 'delivery', 'varo-selected-true']))
    expect(find(row, 'summary')?.nn).toBe('view')
    expect(find(row, 'select')).toBeUndefined()
    expect(find(row, 'edit')).toBeUndefined()
    expect(text(find(row, 'name')!)).toBe(address.name)
    expect(text(find(row, 'phone')!)).toBe('****0427')
    expect(text(find(row, 'detail')!)).toBe(address.detail)
    expect(text(row)).toContain('默认')
    expect(text(row)).toContain('已选中')
    expect(JSON.stringify(row)).not.toContain(address.phone)
    expect(JSON.stringify(page.setData.mock.calls)).not.toContain(address.phone)
  })

  it.each([
    ['00000', '****0000'],
    ['0(00) 12-34', '****1234'],
    ['3210', '****'],
    ['3-2-1', '****'],
    ['private', '****'],
  ])('masks %s by digit count and reveals original formatting only on explicit opt-out', (phone, masked) => {
    const page = card({ phone })
    expect(text(page.part('phone'))).toBe(masked)
    expect(JSON.stringify(page.nodes())).not.toContain(phone)
    expect(JSON.stringify(page.setData.mock.calls)).not.toContain(phone)
    page.update({ phone, maskPhone: false })
    expect(text(page.part('phone'))).toBe(phone)
    page.update({ phone, maskPhone: true })
    expect(text(page.part('phone'))).toBe(masked)
    expect(JSON.stringify(page.nodes())).not.toContain(phone)
  })

  it('invites selection for a blank address and avoids repeating identical action and placeholder text', () => {
    const onSelect = vi.fn()
    const page = mount(<VAddressCard name=" " phone=" " detail=" " onSelect={onSelect} />)
    const row = () => page.nodes()[0]
    expect(text(find(row(), 'select')!)).toBe('选择收货地址')
    expect(find(row(), 'phone')).toBeUndefined()
    page.dispatch(find(row(), 'placeholder')!)
    expect(onSelect.mock.calls).toEqual([[]])
    page.root.render(<VAddressCard placeholder="指定自提点" actionText="指定自提点" onSelect={onSelect} />)
    expect(text(row())).toBe('指定自提点')
    page.root.render(<VAddressCard />)
    expect(find(row(), 'select')).toBeUndefined()
    expect(text(row())).toBe('选择收货地址')
  })

  it('fits stock depth and keeps long, identical labels on independent native targets', () => {
    const label = 'sample'.repeat(30)
    const page = card({ name: label, detail: label, actionText: label, editText: label, selected: true, isDefault: true })
    expect(depth(page.nodes()[0].cn![0])).toBeLessThanOrEqual(4)
    expect(page.part('select').nn).toBe('button')
    expect(page.part('edit').nn).toBe('button')
    for (const part of ['name', 'detail', 'action', 'edit']) { expect(text(page.part(part))).toBe(label) }
    page.dispatch(page.part('detail'))
    page.dispatch(page.part('select').cn![0])
    page.dispatch(page.part('edit').cn![0])
    page.dispatch(page.nodes()[0].cn![0])
    expect(page.onSelect.mock.calls).toEqual([[], []])
    expect(page.onEdit.mock.calls).toEqual([[]])
    expect(page.parent).not.toHaveBeenCalled()
    expect(text(page.part('selected'))).toBe('已选中')
  })

  it('allows editing a static summary without turning the summary into a button', () => {
    const page = card({ onSelect: undefined })
    expect(page.part('select')).toBeUndefined()
    page.dispatch(page.part('detail'))
    page.dispatch(page.part('edit'))
    expect(page.onEdit.mock.calls).toEqual([[]])
    expect(page.onSelect).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
  })

  it.each(['busy', 'disabled'] as const)('blocks both actions during and across %s', (lock) => {
    const page = card()
    const before = page.queued()
    page.update({ [lock]: true })
    expect(page.part('select').p?.disabled).toBe(true)
    expect(page.part('edit').p?.disabled).toBe(true)
    const during = page.queued()
    during()
    page.update({})
    before()
    during()
    expect(page.onSelect).not.toHaveBeenCalled()
    expect(page.onEdit).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
    page.dispatch(page.part('phone'))
    page.dispatch(page.part('edit'))
    expect(page.onSelect).toHaveBeenCalledOnce()
    expect(page.onEdit).toHaveBeenCalledOnce()
  })

  it.each([
    { id: 'office' },
    { name: '示例代收人' },
    { phone: '000-001 04-27' },
    { detail: '示例自提点 B' },
    { isDefault: true },
    { selected: true },
    { onEdit: undefined },
    { onSelect: undefined },
  ])('rejects queued targets across address and permission changes: %j', (change) => {
    const page = card()
    const before = page.queued()
    page.update(change)
    before()
    page.update({})
    before()
    expect(page.onSelect).not.toHaveBeenCalled()
    expect(page.onEdit).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
    page.dispatch(page.part('select'))
    page.dispatch(page.part('edit'))
    expect(page.onSelect.mock.calls).toEqual([[]])
    expect(page.onEdit.mock.calls).toEqual([[]])
  })
})
