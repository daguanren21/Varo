// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ComponentProps } from 'react'
import type { MetricCategory, MetricsChartIntent } from '../src/components/blocks/metrics-chart-actions'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { MetricsChart } from '../src/components/blocks/metrics-chart'

const loss = { id: 'private-id', label: '仓库调出', value: -2.5, detail: '调往分店' }
const flat = { id: 'flat', label: '门店', value: 0, detail: '无变化' }
const gain = { id: 'gain', label: '新增', value: 5 }
const items: MetricCategory[] = [loss, flat, gain]

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function chart() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const outside = vi.fn()
  const onIntent = vi.fn<(intent: MetricsChartIntent) => void>()
  const block = () => root.getSnapshot().cn[0].cn![0]
  function parts(name: string) {
    const nodes = [block()]
    for (const node of nodes) { if (node.cn) { nodes.push(...node.cn) } }
    return nodes.filter(node => node.cl?.split(' ').includes(`varo-metrics-chart__${name}`))
  }
  function show(props: Partial<ComponentProps<typeof MetricsChart>> = {}) {
    root.render(<View onTap={outside}><MetricsChart items={items} unit="kg" onIntent={onIntent} {...props} /></View>)
    return parts('select')
  }
  function tap(...targets: SerializedHostNode[]) {
    for (const { sid } of targets) { root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid } }, detail: {} }) }
  }
  return { show, block, parts, tap, outside, onIntent }
}

it('keeps signed quantities and directions readable alongside proportional bars at stock template depth', () => {
  const { show, block, parts } = chart()
  const buttons = show({ title: '库存变化', selectedId: flat.id })
  expect(block().cl).toContain('varo-metrics-chart')
  expect(depth(block())).toBeLessThanOrEqual(4)
  expect(text(block())).toContain('库存变化')
  expect(text(block())).not.toContain(loss.id)
  const rows = parts('item').map(text)
  expect(rows).toEqual(['仓库调出: -2.5 kg', '门店: 0 kg', '新增: 5 kg'].map(value => expect.stringContaining(value)))
  expect(rows).toEqual(['负值', '零值', '正值'].map(direction => expect.stringContaining(direction)))
  expect(parts('bar').map(node => node.st)).toEqual(['50%', '0%', '100%'].map(width => expect.stringContaining(`width:${width}`)))
  for (const [index, button] of buttons.entries()) {
    expect(button.nn).toBe('button')
    expect(button.st).toContain('min-height:44px')
    expect(text(button)).toContain(items[index].label)
  }
  expect(buttons[1].p?.disabled).toBe(true)
  expect(text(parts('detail')[0])).toContain('门店: 0 kg')
  expect(text(parts('detail')[0])).toContain(flat.detail)
})

it('requests selection once without taking ownership and preserves detail during refresh and errors', () => {
  const { show, parts, tap, onIntent, outside, block } = chart()
  const [select, current, disabled] = show({ selectedId: flat.id, items: [loss, flat, { ...gain, disabled: true }], error: '刷新失败' })
  expect(parts('error').map(text)).toEqual(['刷新失败'])
  tap(current, disabled, select.cn![0])
  expect(onIntent.mock.calls).toEqual([[{ action: 'select', id: loss.id }]])
  expect(text(parts('detail')[0])).toContain(flat.detail)
  const pending = show({ selectedId: loss.id, loading: true, busy: true, error: '刷新失败' })
  expect(parts('item')).toHaveLength(3)
  expect(text(parts('detail')[0])).toContain(loss.detail)
  expect(text(block())).toContain('正在加载图表')
  expect(text(block())).toContain('正在切换分类')
  expect(parts('error').map(text)).toEqual(['刷新失败'])
  tap(...pending)
  expect(show({ selectedId: loss.id, onIntent: undefined })).toEqual([])
  expect(text(parts('detail')[0])).toContain(loss.detail)
  show({ selectedId: loss.id, items: [flat] })
  expect(parts('detail')).toEqual([])
  expect(onIntent).toHaveBeenCalledTimes(1)
  expect(outside).not.toHaveBeenCalled()
})

it.each([
  ['refresh', { loading: true }],
  ['pending', { busy: true }],
  ['disabled', { disabled: true }],
  ['category disabled', { items: [{ ...loss, disabled: true }, flat, gain] }],
  ['permission revoked', { onIntent: undefined }],
  ['selection of another category', { selectedId: gain.id }],
  ['unit change', { unit: 'g' }],
  ['replacement under the same ID', { items: [{ ...loss, detail: '调往新仓' }, flat, gain] }],
  ['a new maximum in a different category', { items: [loss, flat, { ...gain, value: 10 }] }],
  ['reordering', { items: [gain, flat, loss] }],
] satisfies [string, Partial<ComponentProps<typeof MetricsChart>>][])('retires old native taps across %s and restoration', (_, change) => {
  const { show, tap, onIntent, outside } = chart()
  const [before] = show()
  const during = show(change)
  tap(before, before.cn![0])
  const [after] = show()
  tap(before, ...during.filter(button => text(button).includes(loss.label)))
  expect(onIntent).not.toHaveBeenCalled()
  expect(outside).not.toHaveBeenCalled()
  tap(after)
  expect(onIntent.mock.calls).toEqual([[{ action: 'select', id: loss.id }]])
})

it('accepts twelve all-zero categories, rejects a thirteenth as a group and distinguishes an empty result', () => {
  const { show, parts, block } = chart()
  const dozen = Array.from({ length: 12 }, (_, index) => ({ ...flat, id: String(index), label: `站点 ${index}` }))
  expect(show({ items: dozen })).toHaveLength(12)
  expect(parts('bar').map(bar => bar.st)).toEqual(dozen.map(() => expect.stringContaining('width:0%')))
  expect(show({ items: [...dozen, loss], selectedId: loss.id })).toEqual([])
  expect(text(parts('error')[0])).toContain('at most 12')
  expect(parts('item')).toEqual([])
  expect(parts('detail')).toEqual([])
  show({ items: [] })
  expect(parts('error')).toEqual([])
  expect(text(block())).toContain('暂无图表数据')
})

it.each([
  { unit: undefined },
  { unit: '  ' },
  { items: [loss, loss] },
  { items: [loss, { ...flat, label: ' ' }] },
  { items: [loss, { ...flat, value: Number.NaN }] },
  { items: [loss, { ...flat, value: Number.POSITIVE_INFINITY }] },
])('rejects invalid input case %# without exposing stale rows or details', (invalid) => {
  const { show, parts, tap, onIntent } = chart()
  const [previous] = show()
  expect(show({ ...invalid, selectedId: loss.id, error: '刷新失败' })).toEqual([])
  expect(parts('error').map(text)).toEqual(['刷新失败', expect.stringContaining('Chart configuration rejected')])
  expect(parts('item')).toEqual([])
  expect(parts('detail')).toEqual([])
  tap(previous)
  expect(onIntent).not.toHaveBeenCalled()
})
