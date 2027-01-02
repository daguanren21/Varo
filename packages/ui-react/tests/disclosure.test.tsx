// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import { Text } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VCollapse, VCollapseItem, VMenu, VMenuItem } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

describe('WeChat React collapse', () => {
  it('retains open panels when the change handler consumes the emitted array', () => {
    const page = mount(
      <VCollapse onChange={(next) => { if (Array.isArray(next)) { next.pop() } }}>
        <VCollapseItem value="a" title="A">Details</VCollapseItem>
      </VCollapse>,
    )
    page.dispatch(page.nodes()[0].cn![0].cn![0])
    expect(text(page.nodes()[0])).toBe('ADetails')
  })

  it('toggles independent panels, keeps disabled items inert and fits native text depth', () => {
    const change = vi.fn()
    const page = mount(
      <VCollapse defaultValue={['a']} onChange={change}>
        <VCollapseItem value="a" title={<Text>Delivery</Text>}><Text>Two days</Text></VCollapseItem>
        <VCollapseItem value="b" title="Returns">Free</VCollapseItem>
        <VCollapseItem value="c" title="Payment" disabled>Locked</VCollapseItem>
      </VCollapse>,
    )
    const root = () => page.nodes()[0]
    const tap = (index: number) => page.dispatch(root().cn![index].cn![0])
    expect(depth(root())).toBeLessThanOrEqual(4)
    tap(2)
    tap(1)
    expect(root().cn!.map(text)).toEqual(['DeliveryTwo days', 'ReturnsFree', 'Payment'])
    tap(0)
    expect(root().cn!.map(text)).toEqual(['Delivery', 'ReturnsFree', 'Payment'])
    expect(change.mock.calls).toEqual([[['a', 'b']], [['b']]])
  })

  it('switches a single panel and honors the non-collapsible and disabled guards', () => {
    const change = vi.fn()
    const panels = (collapsible: boolean, disabled = false) => (
      <VCollapse accordion defaultValue="a" collapsible={collapsible} disabled={disabled} onChange={change}>
        <VCollapseItem value="a" title="A">First</VCollapseItem>
        <VCollapseItem value="b" title="B">Second</VCollapseItem>
      </VCollapse>
    )
    const page = mount(panels(false))
    const tap = (index: number) => page.dispatch(page.nodes()[0].cn![index].cn![0])
    tap(0)
    tap(1)
    expect(text(page.nodes()[0])).toBe('ABSecond')
    page.root.render(panels(true, true))
    tap(0)
    tap(1)
    page.root.render(panels(true))
    tap(1)
    expect(text(page.nodes()[0])).toBe('AB')
    expect(change.mock.calls).toEqual([['b'], [undefined]])
  })

  it('waits for controlled updates, including an explicit cleared accordion value', () => {
    const change = vi.fn()
    const panels = (value?: string) => (
      <VCollapse accordion value={value} defaultValue="a" onChange={change}>
        <VCollapseItem value="a" title="A">First</VCollapseItem>
      </VCollapse>
    )
    const page = mount(panels())
    const tap = () => page.dispatch(page.nodes()[0].cn![0].cn![0])
    tap()
    expect(text(page.nodes()[0])).toBe('A')
    page.root.render(panels('a'))
    tap()
    expect(text(page.nodes()[0])).toBe('AFirst')
    page.root.render(panels())
    expect(text(page.nodes()[0])).toBe('A')
    expect(change.mock.calls).toEqual([['a'], [undefined]])
  })
})

const options = [
  { text: 'Numeric', value: 0 },
  { text: 'String', value: '0' },
  { text: 'Locked', value: 'locked', disabled: true },
] as const

function mountMenu(element: ReactNode) {
  const page = mount(element)
  const panel = () => page.nodes()[0].cn!.find(node => node.cl === 'varo-menu__popup')
  return {
    page,
    panel,
    toggle: (title: string) => page.dispatch(page.nodes()[0].cn!.find(node => text(node) === title)!),
    select: (label: string) => page.dispatch(panel()!.cn!.find(node => text(node) === label)!),
    selected: () => panel()!.cn!.filter(node => node.cl?.includes('varo-active-true')).map(text),
  }
}

describe('WeChat React menu', () => {
  it('switches typed siblings in one change, closes by title and blocks a disabled sibling', () => {
    const change = vi.fn()
    const open = vi.fn()
    const close = vi.fn()
    const menu = mountMenu(
      <VMenu defaultActiveName={0} onActiveNameChange={change} onOpen={open} onClose={close}>
        <VMenuItem name={0} title="First" options={options} />
        <VMenuItem name="0" title="Second"><Text>Custom panel</Text></VMenuItem>
        <VMenuItem name="" title="Third" disabled options={options} />
      </VMenu>,
    )
    expect(text(menu.panel()!)).toBe('NumericStringLocked')
    menu.toggle('Third')
    menu.toggle('Second')
    expect(text(menu.panel()!)).toBe('Custom panel')
    menu.toggle('Second')
    expect(menu.panel()).toBeUndefined()
    expect(change.mock.calls).toEqual([['0'], [null]])
    expect(close.mock.calls).toEqual([[0], ['0']])
    expect(open).toHaveBeenCalledExactlyOnceWith('0')
  })

  it('retains local selection after closing, distinguishes zero from its string, and emits repeated selects only', () => {
    const change = vi.fn()
    const select = vi.fn()
    const close = vi.fn()
    const menu = mountMenu(
      <VMenu defaultActiveName={0} onClose={close}>
        <VMenuItem name={0} title="Sort" options={options} defaultValue="0" onChange={change} onSelect={select} />
      </VMenu>,
    )
    expect(depth(menu.page.nodes()[0])).toBeLessThanOrEqual(4)
    menu.select('Locked')
    expect(menu.selected()).toEqual(['String'])
    menu.select('Numeric')
    expect(menu.panel()).toBeUndefined()
    menu.toggle('Sort')
    expect(menu.selected()).toEqual(['Numeric'])
    menu.select('Numeric')
    expect(menu.panel()).toBeUndefined()
    expect(change).toHaveBeenCalledExactlyOnceWith(0)
    expect(select.mock.calls).toEqual([[0, options[0]], [0, options[0]]])
    expect(close.mock.calls).toEqual([[0], [0]])
  })

  it('keeps controlled null closed and leaves both selection and visibility to the caller', () => {
    const active = vi.fn()
    const change = vi.fn()
    const select = vi.fn()
    const render = (name: number | null, value: string | number, disabled = false, itemDisabled = false) => (
      <VMenu activeName={name} defaultActiveName={0} onActiveNameChange={active} disabled={disabled}>
        <VMenuItem name={0} title="Sort" options={options} value={value} disabled={itemDisabled} onChange={change} onSelect={select} />
      </VMenu>
    )
    const menu = mountMenu(render(null, 0))
    menu.toggle('Sort')
    expect(menu.panel()).toBeUndefined()
    menu.page.root.render(render(0, 0))
    menu.select('String')
    expect(menu.selected()).toEqual(['Numeric'])
    menu.page.root.render(render(0, '0', true))
    expect(menu.selected()).toEqual(['String'])
    menu.toggle('Sort')
    menu.select('Numeric')
    menu.page.root.render(render(0, '0', false, true))
    menu.toggle('Sort')
    menu.select('Numeric')
    expect(active.mock.calls).toEqual([[0], [null]])
    expect(change).toHaveBeenCalledExactlyOnceWith('0')
    expect(select).toHaveBeenCalledExactlyOnceWith('0', options[1])
  })
})

it('rejects disclosure items without the matching root', () => {
  expect(() => act(() => { mount(<VCollapseItem value="a" />) })).toThrow('VCollapseItem must be used inside VCollapse')
  expect(() => act(() => { mount(<VMenuItem name={0} />) })).toThrow('VMenuItem must be used inside VMenu')
})
