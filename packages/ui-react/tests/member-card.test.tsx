// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { MemberCardMetric, VMemberCardProps } from '../src'
import { View } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VMemberCard } from '../src'
import { mount } from './host'

const points = { id: 'points', label: '积分', value: 0 }
const balance = { id: 'balance', label: '余额', value: '¥12.30' }
const metrics: readonly MemberCardMetric[] = [points, balance]
const member = { memberId: 'member-42', name: '𠮷野', level: '金卡', description: '旅行会员', metrics }

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function card(initial: Partial<VMemberCardProps> = {}) {
  const parent = vi.fn()
  const onSettings = vi.fn()
  const onMetric = vi.fn()
  const render = (props: Partial<VMemberCardProps>) => (
    <View onTap={parent}>
      <VMemberCard {...member} onSettings={onSettings} onMetric={onMetric} {...props} />
    </View>
  )
  const page = mount(render(initial))
  const row = () => page.nodes()[0].cn![0]
  const part = (name: string, node = row()) => node.cn!.find(child => child.cl?.split(' ').includes(`varo-member-card__${name}`))!
  const shortcuts = () => row().cn!.filter(child => child.cl?.split(' ').includes('varo-member-card__metric'))
  function queued() {
    const targets = [part('settings'), ...shortcuts()]
    return () => {
      for (const target of targets) {
        page.dispatch(target)
        for (const child of target.cn!) { page.dispatch(child) }
      }
    }
  }
  return { ...page, row, part, shortcuts, parent, onSettings, onMetric, queued, update: (props: Partial<VMemberCardProps>) => page.root.render(render(props)) }
}

describe('WeChat React member card', () => {
  it('shows a read-only identity and exact values without navigation handlers', () => {
    const page = card({ id: 'profile', className: 'trip', style: 'width:280px', onMetric: undefined, onSettings: undefined })
    expect(page.row()).toMatchObject({ p: { id: 'profile' }, st: 'width:280px' })
    expect(page.row().cl?.split(' ')).toEqual(expect.arrayContaining(['varo-member-card', 'trip']))
    expect(text(page.part('name', page.part('info')))).toBe(member.name)
    expect(text(page.part('level', page.part('info')))).toBe(member.level)
    expect(text(page.part('description', page.part('info')))).toBe(member.description)
    expect(page.part('settings')).toBeUndefined()
    expect(page.shortcuts().map(node => node.nn)).toEqual(['view', 'view'])
    expect(page.shortcuts().map(node => node.cn!.map(text))).toEqual([['0', '积分'], ['¥12.30', '余额']])
    page.dispatch(page.shortcuts()[0].cn![0])
    page.dispatch(page.part('avatar'))
    expect(page.parent).not.toHaveBeenCalled()
    page.update({ onMetric: undefined, onSettings: undefined, metrics: undefined, level: undefined, description: undefined })
    expect(text(page.part('info'))).toBe(member.name)
    expect(page.part('separator')).toBeUndefined()
    expect(page.shortcuts()).toEqual([])
  })

  it('keeps the first full code point under an HTTPS avatar and removes unsafe image styles', () => {
    const avatar = 'https://cdn.example.org/member.png'
    const page = card({ avatar })
    expect(page.part('avatar').cn![1].st).toContain(`background-image:url("${avatar}")`)
    expect(text(page.part('avatar'))).toBe('𠮷')
    for (const src of ['http://cdn.example.org/member.png', 'https://cdn.example.org/a");color:red;/*', undefined]) {
      page.update({ avatar: src, name: '  𠮷野' })
      expect(text(page.part('avatar'))).toBe('𠮷')
      expect(page.part('avatar').cn).toHaveLength(1)
    }
  })

  it('leaves one host level for a wrapping block even with long content and every action', () => {
    const long = 'unbroken'.repeat(30)
    const page = card({
      avatar: 'https://cdn.example.org/me.png',
      name: long,
      description: long,
      level: long,
      settingsText: long,
      metrics: [{ ...points, value: Number.MAX_SAFE_INTEGER }, { ...balance, label: long, value: long }],
    })
    expect(depth(page.row())).toBeLessThanOrEqual(3)
    for (const field of ['name', 'level', 'description']) { expect(text(page.part(field, page.part('info')))).toBe(long) }
    expect(text(page.part('settings'))).toBe(long)
    expect(page.shortcuts().map(node => node.cn!.map(text))).toEqual([[String(Number.MAX_SAFE_INTEGER), '积分'], [long, long]])
  })

  it('sends only the tapped intent, including a zero balance, without leaking taps to a parent', () => {
    const page = card()
    expect(page.part('settings').nn).toBe('button')
    expect(page.shortcuts().map(node => node.nn)).toEqual(['button', 'button'])
    page.dispatch(page.part('settings').cn![0])
    page.dispatch(page.shortcuts()[0].cn![0])
    page.dispatch(page.shortcuts()[1].cn![1])
    page.dispatch(page.part('level', page.part('info')))
    page.dispatch(page.row())
    expect(page.onSettings.mock.calls).toEqual([[]])
    expect(page.onMetric.mock.calls).toEqual([[points.id], [balance.id]])
    expect(page.parent).not.toHaveBeenCalled()
  })

  it.each(['busy', 'disabled'] as const)('rejects taps queued before and during %s after unlocking', (lock) => {
    const page = card()
    const before = page.queued()
    page.update({ [lock]: true })
    for (const button of [page.part('settings'), ...page.shortcuts()]) { expect(button.p?.disabled).toBe(true) }
    const during = page.queued()
    during()
    page.update({})
    before()
    during()
    expect(page.onSettings).not.toHaveBeenCalled()
    expect(page.onMetric).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
    page.dispatch(page.part('settings'))
    page.dispatch(page.shortcuts()[0])
    expect(page.onSettings).toHaveBeenCalledTimes(1)
    expect(page.onMetric).toHaveBeenCalledExactlyOnceWith(points.id)
  })

  it('retires only the affected controls across independent permission changes', () => {
    const page = card()
    const settings = page.part('settings')
    const [oldPoints, oldBalance] = page.shortcuts()
    page.update({ settingsDisabled: true, metrics: [{ ...points, disabled: true }, balance] })
    expect(page.part('settings').p?.disabled).toBe(true)
    expect(page.shortcuts()[0].p?.disabled).toBe(true)
    const blocked = page.shortcuts()[0].cn![1]
    page.dispatch(blocked)
    page.dispatch(page.part('settings'))
    page.dispatch(oldBalance)
    page.update({})
    page.dispatch(oldPoints)
    page.dispatch(settings)
    page.dispatch(blocked)
    expect(page.onMetric.mock.calls).toEqual([[balance.id]])
    expect(page.onSettings).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
  })

  it.each([
    { memberId: 'member-43' },
    { name: '林溪' },
    { level: '银卡' },
    { description: '新会员' },
    { avatar: 'https://cdn.example.org/new.png' },
    { onMetric: undefined, onSettings: undefined },
  ])('rejects queued control and child taps across replacement and restoration: %j', (change) => {
    const page = card()
    const before = page.queued()
    page.update(change)
    before()
    page.update({})
    before()
    expect(page.onSettings).not.toHaveBeenCalled()
    expect(page.onMetric).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
  })

  it.each([
    { metrics: [{ ...points, id: 'miles' }, balance] },
    { metrics: [{ ...points, label: '里程' }, balance] },
    { metrics: [{ ...points, value: 7 }, balance] },
    { metrics: [balance, points] },
    { metrics: [balance] },
    { onMetric: undefined },
  ])('does not redirect a pending metric tap to a new snapshot: %j', (change) => {
    const page = card()
    const settings = page.part('settings')
    const old = page.shortcuts()[0]
    page.update(change)
    page.dispatch(old)
    page.dispatch(settings)
    page.update({})
    page.dispatch(old.cn![0])
    expect(page.onMetric).not.toHaveBeenCalled()
    expect(page.onSettings).toHaveBeenCalledTimes(1)
    expect(page.parent).not.toHaveBeenCalled()
  })

  it.each([
    { memberId: '  ' },
    { name: '\t' },
    { metrics: [{ ...points, id: ' ' }] },
    { metrics: [{ ...points, label: '' }] },
    { metrics: [points, { ...balance, id: points.id }] },
    { metrics: [points, { ...balance, label: points.label }] },
    ...[-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1].map(value => ({ metrics: [{ ...points, value }] })),
  ])('rejects invalid member and metric data even without handlers: %j', (invalid) => {
    expect(() => act(() => { mount(<VMemberCard {...member} {...invalid} />) })).toThrow(/memberId|name|metric/i)
  })
})
