// @vitest-environment node
import type { ReactMiniProgramRoot, SerializedHostNode } from '@weapp-vite/react'
import type { VirtualListItem, VVirtualListProps } from '../src'
import { Buffer } from 'node:buffer'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VVirtualList } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

const items = Array.from({ length: 10000 }, (_, id) => ({ id }))
const sample = items.slice(0, 10)
const renderItem = ({ id }: VirtualListItem) => <Text>{`${typeof id}:${id}`}</Text>

interface VirtualPage {
  nodes: () => SerializedHostNode[]
  root: ReactMiniProgramRoot
}

function viewport(page: VirtualPage) {
  const container = () => page.nodes()[0]
  const area = () => container().cn![0]
  const rows = () => area().cn!.filter(node => node.cl === 'varo-virtual-list__row')
  const native = (type: string, detail: Record<string, unknown>, node = area()) => {
    page.root.dispatchEvent({ type, currentTarget: { dataset: { sid: node.sid } }, detail })
  }
  const scroll = (scrollTop: unknown, node?: SerializedHostNode) => native('scroll', { scrollTop }, node)
  const lower = (node?: SerializedHostNode) => native('scrolltolower', { direction: 'bottom' }, node)
  return { container, area, rows, scroll, lower }
}

describe('WeChat React virtual list', () => {
  it('bounds 10k fixed rows and both spacers across jumps, partial rows and overscroll', () => {
    const change = vi.fn()
    const render = vi.fn(renderItem)
    const page = mount(
      <VVirtualList items={items} height={60} itemHeight={20} overscan={1} renderItem={render} onIndexChange={change} />,
    )
    const { area, rows, scroll } = viewport(page)
    expect(area().nn).toBe('varo-scroll-view')
    expect(area().st).toContain('height:60px')
    expect(rows().map(text)).toEqual(['number:0', 'number:1', 'number:2', 'number:3'])
    const second = rows()[1].sid
    scroll(40)
    expect(rows()[0].sid).toBe(second)
    expect(rows().map(text)).toEqual(['number:1', 'number:2', 'number:3', 'number:4', 'number:5'])
    scroll(199801)
    expect(rows().map(text)).toEqual(['number:9989', 'number:9990', 'number:9991', 'number:9992', 'number:9993', 'number:9994'])
    expect(area().cn![0].st).toContain('height:199780px')
    expect(area().cn!.at(-1)?.st).toContain('height:100px')
    scroll(1e6)
    expect(area().cn![0].st).toContain('height:199920px')
    expect(area().cn!.at(-1)?.st).toContain('height:0px')
    expect(rows().map(text)).toEqual(['number:9996', 'number:9997', 'number:9998', 'number:9999'])
    scroll(Number.NaN)
    scroll('0')
    scroll(Infinity)
    scroll(-20)
    scroll(0)
    expect(change.mock.calls).toEqual([[2], [9990], [9997], [0]])
    expect(render.mock.calls.length).toBeLessThan(30)
  })

  it('sends only window changes for a 10k pixel-by-pixel scroll and reanchors from the last native pixel', () => {
    const change = vi.fn()
    const render = vi.fn(renderItem)
    const list = (sizes?: Map<number, number>) => (
      <VVirtualList
        items={items}
        height={240}
        itemHeight={48}
        measuredHeights={sizes}
        defaultScrollToIndex={8000}
        renderItem={render}
        onIndexChange={change}
      />
    )
    const page = mount(list())
    const { area, rows, scroll } = viewport(page)
    const native = area()
    const start = 8000 * 48
    scroll(start + 1, native)
    page.setData.mockClear()
    render.mockClear()

    for (let px = 2; px < 48; px++) { scroll(start + px, native) }
    expect(page.setData).not.toHaveBeenCalled()
    expect(render).not.toHaveBeenCalled()
    expect(change).not.toHaveBeenCalled()

    // Three first-row crossings and three partially exposed trailing rows.
    for (let px = 48; px <= 179; px++) { scroll(start + px, native) }
    expect(change.mock.calls).toEqual([[8001], [8002], [8003]])
    expect(render.mock.calls.map(([item]) => item.id)).toEqual([8008, 8009, 8010])
    expect(page.setData.mock.calls.length).toBeLessThanOrEqual(6)
    const patches = page.setData.mock.calls.map(([patch]) => JSON.stringify(patch))
    expect(patches.reduce((bytes, patch) => bytes + Buffer.byteLength(patch), 0)).toBeLessThan(12 * 1024)
    expect(patches.at(-1)).toContain('number:8010')
    const expected = Array.from({ length: 10 }, (_, i) => `number:${8001 + i}`)
    expect(rows().map(text)).toEqual(expected)
    expect(area().cn![0].st).toBe('height:384048px')
    expect(area().cn!.at(-1)?.st).toBe('height:95472px')

    // The first row is 35px into item 8003, not the last published window boundary.
    page.root.render(list(new Map([[0, 72], [8003, 96]])))
    expect(area().p?.value).toMatchObject({ scrollTop: start + 179 + 24 })
    expect(rows().map(text)).toEqual(expected.slice(0, -1))
    expect(rows()[2].st).toBe('height:96px')
    expect(area().cn![0].st).toBe('height:384072px')
    expect(area().cn!.at(-1)?.st).toBe('height:95520px')
  })

  it('uses indexed variable offsets without remeasuring on scroll and accepts controlled crossings', () => {
    const height = vi.fn(({ id }: { id: number }) => id % 2 ? 40 : 20)
    function Controlled({ disabled = false, size = 60 }: { disabled?: boolean, size?: number }) {
      const [index, setIndex] = useState(0)
      return (
        <VVirtualList
          items={items}
          height={size}
          itemHeight={height}
          overscan={0}
          renderItem={renderItem}
          disabled={disabled}
          scrollToIndex={index}
          onIndexChange={setIndex}
        />
      )
    }
    const page = mount(<Controlled />)
    const { area, rows, scroll } = viewport(page)
    height.mockClear()
    scroll(240000)
    expect(rows().map(text)).toEqual(['number:8000', 'number:8001'])
    expect(area().cn![0].st).toContain('height:240000px')
    scroll(240019)
    expect(rows().map(text)).toEqual(['number:8000', 'number:8001', 'number:8002'])
    scroll(240020)
    expect(rows().map(text)).toEqual(['number:8001', 'number:8002'])
    expect(rows()[0].st).toContain('height:40px')
    const native = area()
    scroll(22)
    expect(area().sid).toBe(native.sid)
    expect(area().cn![0].st).toContain('height:20px')
    expect(rows().map(text)).toEqual(['number:1', 'number:2', 'number:3'])
    page.setData.mockClear()
    scroll(25)
    scroll(39.5)
    expect(page.setData).not.toHaveBeenCalled()
    page.root.render(<Controlled disabled />)
    expect(area().cn![0].st).toContain('margin-top:-19.5px')
    scroll(0, native)
    page.root.render(<Controlled />)
    expect(area().p?.value).toMatchObject({ scrollTop: 39.5 })
    scroll(38)
    page.root.render(<Controlled size={40} />)
    expect(area().p?.value).toMatchObject({ scrollTop: 38 })
    expect(rows().map(text)).toEqual(['number:1', 'number:2'])
    expect(height).not.toHaveBeenCalled()
  })

  it('keeps the typed ID and within-row offset through new measurements and prepends, then clamps on removal', () => {
    const initial = [{ id: 0 }, { id: '0' }, ...sample.slice(2)]
    const load = vi.fn()
    const list = (data: VirtualListItem[], sizes?: Map<string | number, number>) => (
      <VVirtualList
        items={data}
        height={40}
        itemHeight={20}
        measuredHeights={sizes}
        defaultScrollToIndex={1}
        overscan={0}
        onLoad={load}
        renderItem={renderItem}
        emptyText="Empty"
      />
    )
    const page = mount(list(initial))
    const { area, container, rows, scroll, lower } = viewport(page)
    expect(area().p?.value).toMatchObject({ scrollTop: 20 })
    scroll(27)
    const stale = area()
    page.root.render(list(initial, new Map([[0, 55]])))
    expect(area().p?.value).toMatchObject({ scrollTop: 62 })
    expect(text(rows()[0])).toBe('string:0')
    const sizes = new Map<string | number, number>([[0, 55], ['0', 5]])
    page.root.render(list(initial, sizes))
    expect(area().p?.value).toMatchObject({ scrollTop: 59 })
    page.root.render(list([{ id: -1 }, ...initial], sizes))
    scroll(0, stale)
    lower(stale)
    expect(load).not.toHaveBeenCalled()
    expect(area().p?.value).toMatchObject({ scrollTop: 79 })
    expect(text(rows()[0])).toBe('string:0')
    page.root.render(list(items.slice(10, 13)))
    expect(area().p?.value).toMatchObject({ scrollTop: 20 })
    expect(rows().map(text)).toEqual(['number:11', 'number:12'])
    page.root.render(list([]))
    expect(text(container())).toContain('Empty')
    expect(area().p?.value).toMatchObject({ scrollTop: 0 })
  })

  it('restores refused native positions and retires stale events after external jumps or disabling', () => {
    const change = vi.fn()
    const list = (index: number, disabled = false) => (
      <VVirtualList
        items={sample}
        height={40}
        itemHeight={20}
        scrollToIndex={index}
        disabled={disabled}
        onIndexChange={change}
        renderItem={renderItem}
      />
    )
    const page = mount(list(3))
    const { area, scroll } = viewport(page)
    scroll(64)
    scroll(65)
    scroll(100)
    expect(area().p?.value).toMatchObject({ scrollTop: 65 })
    const stale = area()
    page.root.render(list(500))
    scroll(0, stale)
    expect(area().p?.value).toMatchObject({ scrollTop: 160 })
    const last = area()
    page.root.render(list(500, true))
    scroll(0, last)
    page.root.render(list(-1))
    expect(area().p?.value).toMatchObject({ scrollTop: 0 })
    expect(change.mock.calls).toEqual([[5]])
  })

  it('loads at the exact lower edge even if neither visible boundary changes', () => {
    const load = vi.fn()
    const page = mount(<VVirtualList items={sample} height={45} itemHeight={20} renderItem={renderItem} onLoad={load} />)
    const { scroll, lower } = viewport(page)
    scroll(151)
    expect(load).not.toHaveBeenCalled()
    page.setData.mockClear()
    scroll(155)
    expect(load).toHaveBeenCalledTimes(1)
    lower()
    scroll(160)
    expect(load).toHaveBeenCalledTimes(1)
    expect(page.setData).not.toHaveBeenCalled()
  })

  it('shares load requests across end events and taps, and permits only explicit retries after failure', () => {
    const load = vi.fn()
    const retry = vi.fn()
    const list = (props: Partial<VVirtualListProps> = {}) => (
      <VVirtualList
        items={sample}
        height={40}
        itemHeight={20}
        onLoad={load}
        onRetry={retry}
        renderItem={renderItem}
        loadingText="Fetching"
        retryText="Again"
        finishedText="All done"
        {...props}
      />
    )
    const page = mount(list())
    const { area, container, scroll, lower } = viewport(page)
    const button = () => container().cn!.at(-1)!
    const old = button()
    scroll(160)
    lower()
    page.dispatch(old)
    expect(load).toHaveBeenCalledTimes(1)
    page.root.render(list({ loading: true }))
    lower()
    expect(text(container())).toContain('Fetching')
    page.root.render(list({ errorText: 'Offline' }))
    expect(text(container())).toContain('OfflineAgain')
    lower()
    page.dispatch(old)
    expect(retry).not.toHaveBeenCalled()
    page.dispatch(button())
    page.dispatch(button())
    expect(retry).toHaveBeenCalledTimes(1)
    page.root.render(list({ disabled: true }))
    page.dispatch(button())
    page.root.render(list({ finished: true }))
    lower()
    expect(text(container())).toContain('All done')
    expect(load).toHaveBeenCalledTimes(1)
    page.root.render(list())
    lower()
    lower()
    expect(load).toHaveBeenCalledTimes(2)
    page.root.render(list({ items: items.slice(0, 20) }))
    page.dispatch(button())
    lower()
    const detached = area()
    page.root.render(null)
    lower(detached)
    expect(load).toHaveBeenCalledTimes(3)
  })
})
