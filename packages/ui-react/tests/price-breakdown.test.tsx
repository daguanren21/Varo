// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VPriceBreakdown } from '../src'
import { mount } from './host'

const items = [
  { id: 'goods', label: 'Goods', amount: 1299 },
  { id: 'discount', label: 'Discount', amount: -105 },
] as const

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function receipt(element: ReactNode) {
  const page = mount(element)
  const parts = () => page.nodes()[0].cn!
  const toggle = () => parts().find(node => node.cl === 'varo-price-breakdown__header')?.cn?.find(node => node.nn === 'button')
  const lines = () => parts().filter(node => !node.cn?.some(child => child.nn === 'button')).map(text)
  return { ...page, parts, toggle, lines }
}

describe('WeChat React price breakdown', () => {
  it('displays signed rows in order without replacing an explicit zero total with their sum', () => {
    const change = vi.fn()
    const page = receipt(
      <VPriceBreakdown items={items} totalCents={0} title="Receipt" id="order" style="color:red" onExpandedChange={change} />,
    )
    expect(page.nodes()[0].p?.id).toBe('order')
    expect(page.nodes()[0].st).toBe('color:red')
    expect(page.lines()).toEqual(['Receipt', 'Goods¥12.99', 'Discount-¥1.05', '合计¥0.00'])
    expect(page.toggle()).toBeUndefined()
    for (const part of page.parts()) { page.dispatch(part) }
    expect(change).not.toHaveBeenCalled()
  })

  it('groups both signed safe integer limits without losing the last cent', () => {
    const page = receipt(
      <VPriceBreakdown
        items={[{ id: 'credit', label: 'Credit', amount: Number.MAX_SAFE_INTEGER }]}
        totalCents={Number.MIN_SAFE_INTEGER}
        totalLabel="Balance"
        symbol="$"
        thousands
      />,
    )
    expect(page.lines()).toEqual(['Credit$90,071,992,547,409.91', 'Balance-$90,071,992,547,409.91'])
  })

  it('collapses only the rows, ignores a retired tap and reopens from the current native button', () => {
    const change = vi.fn()
    const page = receipt(<VPriceBreakdown items={items} totalCents={25} collapsible onExpandedChange={change} />)
    expect(depth(page.nodes()[0])).toBeLessThanOrEqual(4)
    const expanded = ['Goods¥12.99', 'Discount-¥1.05', '合计¥0.25']
    expect(page.lines()).toEqual(expanded)
    const collapse = page.toggle()!
    expect(text(collapse)).toBe('收起明细')
    for (const part of page.parts()) {
      if (part.nn !== 'button') { page.dispatch(part) }
    }
    expect(change).not.toHaveBeenCalled()
    page.dispatch(collapse)
    expect(page.lines()).toEqual(['合计¥0.25'])
    const expand = page.toggle()!
    expect(text(expand)).toBe('展开明细')
    page.dispatch(collapse)
    expect(change).toHaveBeenCalledExactlyOnceWith(false)
    expect(page.lines()).toEqual(['合计¥0.25'])
    page.dispatch(expand.cn![0])
    expect(page.lines()).toEqual(expanded)
    expect(text(page.toggle()!)).toBe('收起明细')
    expect(change.mock.calls).toEqual([[false], [true]])
  })

  it('waits for controlled acceptance after a rejected request and never echoes parent updates', () => {
    const change = vi.fn()
    const render = (expanded: boolean, totalCents: number) => (
      <VPriceBreakdown
        items={items}
        totalCents={totalCents}
        collapsible
        expanded={expanded}
        expandText="Show"
        collapseText="Hide"
        onExpandedChange={change}
      />
    )
    const page = receipt(render(false, 50))
    expect(text(page.toggle()!)).toBe('Show')
    page.dispatch(page.toggle()!)
    expect(change).toHaveBeenCalledExactlyOnceWith(true)
    expect(page.lines()).toEqual(['合计¥0.50'])
    page.root.render(render(false, 0))
    expect(page.lines()).toEqual(['合计¥0.00'])
    page.dispatch(page.toggle()!)
    page.root.render(render(true, 0))
    expect(text(page.toggle()!)).toBe('Hide')
    expect(change.mock.calls).toEqual([[true], [true]])
    page.dispatch(page.toggle()!)
    expect(page.lines()).toEqual(['Goods¥12.99', 'Discount-¥1.05', '合计¥0.00'])
    page.root.render(render(false, 0))
    expect(page.lines()).toEqual(['合计¥0.00'])
    expect(change.mock.calls).toEqual([[true], [true], [false]])
  })

  it('blocks disabled taps and removes the toggle when the last row disappears', () => {
    const change = vi.fn()
    const render = (disabled: boolean, empty = false) => (
      <VPriceBreakdown
        items={empty ? [] : items}
        totalCents={100}
        collapsible
        defaultExpanded={false}
        disabled={disabled}
        onExpandedChange={change}
      />
    )
    const page = receipt(render(true))
    const blocked = page.toggle()!
    expect(blocked.p?.disabled).toBe(true)
    page.dispatch(blocked)
    page.dispatch(blocked.cn![0])
    expect(page.lines()).toEqual(['合计¥1.00'])
    expect(change).not.toHaveBeenCalled()
    page.root.render(render(false))
    page.dispatch(page.toggle()!)
    expect(page.lines()).toEqual(['Goods¥12.99', 'Discount-¥1.05', '合计¥1.00'])
    const collapse = page.toggle()!
    page.root.render(render(false, true))
    expect(page.toggle()).toBeUndefined()
    expect(page.lines()).toEqual(['合计¥1.00'])
    page.dispatch(collapse)
    expect(change).toHaveBeenCalledExactlyOnceWith(true)
  })

  it.each(['', '  ', 'goods'])('rejects a blank or duplicate ID %j even in a collapsed row', (id) => {
    const rows = [items[0], { ...items[1], id }]
    expect(() => act(() => {
      mount(<VPriceBreakdown items={rows} totalCents={0} collapsible defaultExpanded={false} />)
    })).toThrow(/id/i)
  })

  it.each([-1.5, Number.MAX_SAFE_INTEGER + 1, Number.MIN_SAFE_INTEGER - 1])('rejects invalid cents %s in hidden rows and totals', (amount) => {
    const rows = [items[0], { ...items[1], amount }]
    expect(() => act(() => {
      mount(<VPriceBreakdown items={rows} totalCents={0} collapsible expanded={false} />)
    })).toThrow(/amount|cents/i)
    expect(() => act(() => { mount(<VPriceBreakdown items={[]} totalCents={amount} />) })).toThrow(/cents/i)
  })

  it('requires an independent total even when every row is valid', () => {
    // @ts-expect-error The component cannot infer the payable amount from the visible rows.
    expect(() => act(() => { mount(<VPriceBreakdown items={items} />) })).toThrow(/cents/i)
  })
})
