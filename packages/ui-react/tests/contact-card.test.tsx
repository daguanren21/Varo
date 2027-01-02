// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { VContactCardProps } from '../src'
import { View } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VContactCard } from '../src'
import { mount } from './host'

const contact = { contactId: 'private-contact-17', name: '𠮷野', description: '仅查看', statusLabel: '待确认' }

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function card(initial: Partial<VContactCardProps> = {}) {
  const parent = vi.fn()
  const onDetail = vi.fn()
  const render = (props: Partial<VContactCardProps>) => (
    <View onTap={parent}>
      <VContactCard {...contact} onDetail={onDetail} {...props} />
    </View>
  )
  const page = mount(render(initial))
  const row = () => page.nodes()[0].cn![0]
  const part = (name: string, node = row()) => node.cn!.find(child => child.cl?.split(' ').includes(`varo-contact-card__${name}`))!
  const field = (name: string) => part(name, part('info'))
  function queued() {
    const button = part('detail')
    const label = button.cn![0]
    return () => {
      page.dispatch(button)
      page.dispatch(label)
    }
  }
  return { ...page, row, part, field, queued, parent, onDetail, update: (props: Partial<VContactCardProps>) => page.root.render(render(props)) }
}

describe('WeChat React contact card', () => {
  it('renders only supplied display fields and no action without a detail grant', () => {
    const page = card({ id: 'summary', className: 'trip', style: 'width:280px', onDetail: undefined, detailText: '查看资料' })
    expect(page.row()).toMatchObject({ p: { id: 'summary' }, st: 'width:280px' })
    expect(page.row().cl?.split(' ')).toEqual(expect.arrayContaining(['varo-contact-card', 'trip']))
    expect(text(page.field('name'))).toBe(contact.name)
    expect(text(page.field('description'))).toBe(contact.description)
    expect(text(page.field('status'))).toBe(contact.statusLabel)
    expect(page.part('detail')).toBeUndefined()
    expect(JSON.stringify(page.row())).not.toContain(contact.contactId)
    expect(text(page.row())).not.toContain('查看资料')
    page.dispatch(page.field('name'))
    page.dispatch(page.part('avatar'))
    page.update({ onDetail: undefined, description: undefined, statusLabel: undefined, selected: true })
    expect(text(page.part('info'))).toBe(`${contact.name}已展开`)
    expect(page.part('detail')).toBeUndefined()
    expect(page.parent).not.toHaveBeenCalled()
  })

  it('keeps a whole Unicode initial beneath a safe avatar and drops unsafe sources', () => {
    const avatar = 'https://cdn.example.org/contact.png'
    const page = card({ avatar })
    expect(page.part('avatar').cn![1].st).toContain(`background-image:url("${avatar}")`)
    expect(text(page.part('avatar'))).toBe('𠮷')
    for (const src of ['https://cdn.example.org/a");color:red;/*', 'http://cdn.example.org/contact.png', undefined]) {
      page.update({ name: '  𠮷野 ', avatar: src })
      expect(page.part('avatar').cn).toHaveLength(1)
      expect(text(page.part('avatar'))).toBe('𠮷')
    }
  })

  it('leaves a host level for the block, including text nodes, long labels and feedback', () => {
    const long = 'unbroken'.repeat(30)
    const page = card({
      avatar: 'https://cdn.example.org/contact.png',
      name: long,
      statusLabel: long,
      description: long,
      error: long,
      detailText: long,
      selected: true,
      busy: true,
    })
    expect(depth(page.nodes()[0])).toBeLessThanOrEqual(4)
    for (const field of ['name', 'status', 'description', 'error']) { expect(text(page.field(field))).toBe(long) }
    expect(text(page.field('busy'))).toBe('处理中')
    expect(text(page.field('selected'))).toBe('已展开')
    expect(text(page.part('detail'))).toBe(long)
  })

  it('keeps errors informational and sends only the private id on a nested detail tap', () => {
    const page = card({ error: '请重试' })
    expect(JSON.stringify(page.row())).not.toContain(contact.contactId)
    expect(text(page.field('error'))).toBe('请重试')
    expect(page.part('detail').nn).toBe('button')
    expect(text(page.part('detail'))).toBe('详情')
    page.dispatch(page.row())
    page.dispatch(page.field('status'))
    page.dispatch(page.part('detail').cn![0])
    expect(page.onDetail.mock.calls).toEqual([[contact.contactId]])
    expect(page.field('selected')).toBeUndefined()
    expect(page.parent).not.toHaveBeenCalled()
  })

  it.each(['selected', 'busy', 'disabled'] as const)('blocks queued and live taps during %s and after restoration', (lock) => {
    const page = card()
    const before = page.queued()
    page.update({ [lock]: true })
    expect(page.part('detail').p?.disabled).toBe(true)
    const during = page.queued()
    before()
    during()
    page.update({})
    before()
    during()
    expect(page.onDetail).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
    page.dispatch(page.part('detail'))
    expect(page.onDetail).toHaveBeenCalledExactlyOnceWith(contact.contactId)
  })

  it.each([
    { contactId: 'private-contact-18' },
    { name: '小林' },
    { avatar: 'https://cdn.example.org/new.png' },
    { description: '可整理' },
    { statusLabel: '协作中' },
    { error: '未更新' },
    { detailText: '查看资料' },
    { onDetail: undefined },
  ])('retires button and label taps across replacement and restoration: %j', (change) => {
    const page = card()
    const before = page.queued()
    page.update(change)
    before()
    const replacement = page.part('detail') && page.queued()
    page.update({})
    before()
    replacement?.()
    expect(page.onDetail).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
    page.dispatch(page.part('detail').cn![0])
    expect(page.onDetail).toHaveBeenCalledExactlyOnceWith(contact.contactId)
  })

  it.each(['contactId', 'name'] as const)('rejects blank %s even without a detail action', (key) => {
    expect(() => act(() => { mount(<VContactCard {...contact} {...{ [key]: '  ' }} />) })).toThrow(key)
  })
})
