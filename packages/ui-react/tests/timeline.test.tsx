// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { TimelineItem, TimelineStatus, VTimelineProps } from '../src'
import { View } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VButton, VTimeline } from '../src'
import { mount } from './host'

const first = { id: ' private:step/1 ', title: '核对配送', detail: '配送范围\n  仅限自提', status: 'error', timeLabel: '稍后' } satisfies TimelineItem
const second = { id: 'private:step/2', title: '清点物品' }
const items = [first, second]

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function timeline(initial: Partial<VTimelineProps> = {}) {
  const outside = vi.fn()
  const onSelect = vi.fn()
  const render = (props: Partial<VTimelineProps>) => (
    <View onTap={outside}>
      <VTimeline items={items} onSelect={onSelect} {...props} />
    </View>
  )
  const page = mount(render(initial))
  const list = () => page.nodes()[0].cn![0]
  function parts(name: string) {
    const nodes = [list()]
    for (const node of nodes) { if (node.cn) { nodes.push(...node.cn) } }
    return nodes.filter(node => node.cl?.split(' ').includes(`varo-timeline__${name}`))
  }
  const part = (name: string, index = 0) => parts(name)[index]
  const update = (props: Partial<VTimelineProps>) => page.root.render(render(props))
  function tap(...targets: SerializedHostNode[]) {
    for (const target of targets) { page.dispatch(target) }
  }
  return { ...page, list, parts, part, update, tap, outside, onSelect }
}

describe('WeChat React timeline', () => {
  it('preserves order, multiline text and supplied times without inventing missing values', () => {
    const title = '较长的标题\n  与原文一致'
    const page = timeline({
      id: 'process',
      className: ['compact', { current: true }],
      style: 'width:280px',
      title: '试算过程',
      onSelect: undefined,
      items: [first, second, { id: '3', title, status: 'active', statusLabel: '  ' }, { id: '4', title, status: 'complete' }],
    })
    expect(page.list()).toMatchObject({ p: { id: 'process' }, st: 'width:280px' })
    expect(page.list().cl?.split(' ')).toEqual(expect.arrayContaining(['varo-timeline', 'compact', 'current']))
    expect(text(page.part('heading'))).toBe('试算过程')
    expect(page.parts('title').map(text)).toEqual([first.title, second.title, title, title])
    expect(page.parts('time').map(text)).toEqual([first.timeLabel])
    expect(page.parts('detail').map(text)).toEqual([first.detail])
    expect(page.parts('status').map(text)).toEqual(['失败', '待处理', '进行中', '已完成'])
    const statuses: TimelineStatus[] = ['error', 'pending', 'active', 'complete']
    for (const [index, status] of statuses.entries()) {
      expect(page.part('item', index).cl?.split(' ')).toContain(`varo-status-${status}`)
      expect(page.part('summary', index).nn).toBe('view')
    }
    expect(page.parts('marker')).toHaveLength(4)
    expect(page.parts('line')).toHaveLength(3)
    page.tap(page.list(), page.part('item'), page.part('title'))
    expect(page.outside).not.toHaveBeenCalled()
  })

  it('keeps typed actions outside selectable summaries and leaves action locks to the caller', () => {
    const rows = items.map(item => ({ ...item, actionLabel: `查看${item.title}` }))
    const outside = vi.fn()
    const onSelect = vi.fn()
    const request = vi.fn()
    const render = (loading: boolean) => (
      <View onTap={outside}>
        <VTimeline
          items={rows}
          error="未能更新"
          loading={loading}
          onSelect={onSelect}
          renderAction={(item, index) => <VButton onClick={() => request(item, index)}>{item.actionLabel}</VButton>}
        />
      </View>
    )
    const page = mount(render(false))
    const list = () => page.nodes()[0].cn![0]
    const buttons = () => list().cn!.find(node => node.cl?.includes('varo-timeline__item'))!.cn!.filter(node => node.nn === 'button')
    expect(text(list())).toContain('未能更新')
    expect(depth(list())).toBeLessThanOrEqual(4)
    const [summary, action] = buttons()
    expect(text(action)).toBe(rows[0].actionLabel)
    page.dispatch(action.cn![0])
    expect(onSelect).not.toHaveBeenCalled()
    page.dispatch(summary.cn![0])
    expect(onSelect.mock.calls).toEqual([[first.id]])
    page.root.render(render(true))
    const [locked, current] = buttons()
    page.dispatch(locked)
    page.dispatch(current)
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(request.mock.calls).toEqual([[rows[0], 0], [rows[0], 0]])
    expect(outside).not.toHaveBeenCalled()
  })

  it('selects original IDs in the current order without exposing them to host snapshots or patches', () => {
    const page = timeline()
    page.tap(page.part('summary'), page.part('detail'), page.part('status', 1))
    page.update({ items: [second, { ...first, statusLabel: '需核对\n地址' }] })
    expect(page.parts('title').map(text)).toEqual([second.title, first.title])
    expect(text(page.part('status', 1))).toBe('需核对\n地址')
    page.tap(page.part('title'))
    expect(page.onSelect.mock.calls).toEqual([[first.id], [first.id], [second.id], [second.id]])
    expect(page.outside).not.toHaveBeenCalled()
    const host = JSON.stringify([page.nodes(), page.setData.mock.calls])
    for (const { id } of items) { expect(host).not.toContain(id.trim()) }
  })

  it('shows empty guidance only without data, loading or an error', () => {
    const empty = { items: [], emptyText: '还没有记录' }
    const page = timeline(empty)
    expect(text(page.list())).toBe(empty.emptyText)
    page.update({ ...empty, loading: true })
    expect(text(page.part('loading'))).toBeTruthy()
    expect(page.part('empty')).toBeUndefined()
    page.update({ ...empty, error: '加载失败' })
    expect(text(page.list())).toBe('加载失败')
    page.update({})
    expect(page.part('empty')).toBeUndefined()
    expect(page.parts('item')).toHaveLength(2)
  })

  it.each(['loading', 'disabled'] as const)('blocks current and queued summary taps across %s and unmount', (lock) => {
    const page = timeline()
    const before = [...page.parts('summary'), ...page.parts('title')]
    page.update({ [lock]: true })
    const blocked = page.parts('summary')
    expect(blocked.map(node => node.p?.disabled)).toEqual([true, true])
    page.tap(...before, ...blocked, page.part('title'))
    page.update({})
    page.tap(...before, ...blocked, page.part('title', 1))
    const current = page.part('summary')
    page.root.render(null)
    page.tap(current)
    expect(page.onSelect.mock.calls).toEqual([[second.id]])
    expect(page.outside).not.toHaveBeenCalled()
  })

  it.each(['busy', 'disabled'] as const)('locks only the %s entry, discarding taps across unlock', (lock) => {
    const page = timeline()
    const before = page.part('summary')
    page.update({ items: [{ ...first, [lock]: true }, second] })
    const blocked = page.part('summary')
    expect(blocked.p?.disabled).toBe(true)
    if (lock === 'busy') { expect(text(page.part('busy'))).toBeTruthy() }
    page.tap(before, blocked, page.part('detail'), page.part('summary', 1))
    page.update({})
    page.tap(before, blocked, page.part('summary'))
    expect(page.onSelect.mock.calls).toEqual([[second.id], [first.id]])
    expect(page.outside).not.toHaveBeenCalled()
  })

  it.each<Partial<VTimelineProps>>([
    { items: [second, first] },
    { items: [{ ...first, id: 'new' }] },
    { items: [{ ...first, title: '新标题' }] },
    { items: [{ ...first, status: 'complete' }] },
    { items: [{ ...first, detail: '新说明' }] },
    { items: [{ ...first, statusLabel: '已解决' }] },
    { items: [{ ...first, timeLabel: '现在' }] },
    { onSelect: undefined },
  ])('discards queued summary and nested taps after replacement or lost permission: %j', (change) => {
    const page = timeline()
    const before = [page.part('summary'), page.part('title'), page.part('detail')]
    page.update(change)
    page.tap(...before)
    page.update({})
    page.tap(...before, page.part('summary'))
    expect(page.onSelect.mock.calls).toEqual([[first.id]])
    expect(page.outside).not.toHaveBeenCalled()
  })

  it.each([{ id: ' ' }, { id: first.id }, { title: '\t' }])('rejects invalid data even in static disabled rows: %j', (invalid) => {
    const row = { ...second, ...invalid, disabled: true }
    expect(() => act(() => { mount(<VTimeline items={[first, row]} />) })).toThrow(/VTimeline/)
  })

  it.each(['unknown', 'constructor', '__proto__', null])('rejects an unknown status: %j', (status) => {
    // @ts-expect-error Untyped consumers must also receive a runtime error.
    const row: TimelineItem = { ...second, status }
    expect(() => act(() => { mount(<VTimeline items={[row]} loading />) })).toThrow(/status/)
  })
})
