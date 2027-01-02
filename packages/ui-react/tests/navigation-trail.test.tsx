// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import { Text } from '@weapp-vite/react'
import { describe, expect, it, vi } from 'vitest'
import { VBreadcrumb, VIndicator } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function activeIndex(indicator: SerializedHostNode) {
  return indicator.cn?.findIndex(button => button.cn![0].cl?.includes('varo-active-true')) ?? -1
}

describe('WeChat React breadcrumb', () => {
  it('selects normalized ancestors but not disabled items, chevrons or the current label', () => {
    const select = vi.fn()
    const items = ['Home', { label: 'Orders', value: 0 }, { label: 'Private', disabled: true }, 'Delivery'] as const
    const page = mount(<VBreadcrumb items={items} onSelect={select} />)
    const [home, orders, locked, current] = page.nodes()[0].cn!
    expect([home, orders, locked, current].map(text)).toEqual(['Home', 'Orders', 'Private', 'Delivery'])
    page.dispatch(home.cn![1])
    page.dispatch(locked.cn![0])
    page.dispatch(current)
    page.dispatch(home.cn![0])
    page.dispatch(orders.cn![0])
    expect(select.mock.calls).toEqual([[{ index: 0, item: { label: 'Home' } }], [{ index: 1, item: items[1] }]])
  })

  it('places a custom separator only between labels and retires the last action on shrink', () => {
    const select = vi.fn()
    const props = { separator: <Text> / </Text>, onSelect: select }
    const page = mount(<VBreadcrumb {...props} items={['Home', 'Orders', 'Delivery']} />)
    expect(depth(page.nodes()[0])).toBeLessThanOrEqual(4)
    expect(text(page.nodes()[0])).toBe('Home / Orders / Delivery')
    page.dispatch(page.nodes()[0].cn![0].cn![0])
    page.root.render(<VBreadcrumb {...props} items={['Home']} />)
    expect(text(page.nodes()[0])).toBe('Home')
    page.dispatch(page.nodes()[0].cn![0])
    expect(select).toHaveBeenCalledExactlyOnceWith({ index: 0, item: { label: 'Home' } })
  })
})

describe('WeChat React indicator', () => {
  it('changes once per new position and silently bounds the uncontrolled index across total changes', () => {
    const change = vi.fn()
    const indicator = (total: number) => <VIndicator total={total} defaultCurrent={2} onChange={change} />
    const page = mount(indicator(4))
    const row = () => page.nodes()[0]
    expect(activeIndex(row())).toBe(2)
    page.dispatch(row().cn![2])
    page.dispatch(row().cn![3].cn![0])
    page.dispatch(row().cn![3])
    expect(activeIndex(row())).toBe(3)
    page.root.render(indicator(2))
    expect(row().cn).toHaveLength(2)
    expect(activeIndex(row())).toBe(1)
    page.dispatch(row().cn![1])
    page.root.render(indicator(4))
    expect(activeIndex(row())).toBe(1)
    page.root.render(indicator(0))
    expect(row().cn ?? []).toHaveLength(0)
    page.root.render(indicator(4))
    expect(activeIndex(row())).toBe(0)
    expect(change).toHaveBeenCalledExactlyOnceWith(3)
  })

  it('keeps the controlled position after refusal and ignores disabled and repeated current taps', () => {
    const change = vi.fn()
    const indicator = (current: number, disabled = false) => (
      <VIndicator total={3} current={current} defaultCurrent={1} type="line" onChange={change} disabled={disabled} />
    )
    const page = mount(indicator(0))
    const row = () => page.nodes()[0]
    page.dispatch(row().cn![2])
    expect(activeIndex(row())).toBe(0)
    page.dispatch(row().cn![0])
    page.root.render(indicator(2))
    expect(activeIndex(row())).toBe(2)
    page.dispatch(row().cn![2])
    page.root.render(indicator(2, true))
    page.dispatch(row().cn![0])
    expect(activeIndex(row())).toBe(2)
    expect(change).toHaveBeenCalledExactlyOnceWith(2)
  })
})
