// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { VCartItemProps } from '../src'
import { View } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VCartItem } from '../src'
import { mount } from './host'

const line = {
  productId: 'map',
  title: 'City map',
  description: 'Waterproof',
  src: '/map.png',
  cents: 1299,
  quantity: 2,
  stock: 5,
  selected: false,
}

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function find(node: SerializedHostNode, name: string): SerializedHostNode | undefined {
  if (node.cl?.split(' ').includes(`varo-cart-item__${name}`)) { return node }
  if (!node.cn) { return }
  for (const child of node.cn) {
    const match = find(child, name)
    if (match) { return match }
  }
}

function cart(initial: Partial<VCartItemProps> = {}) {
  const parent = vi.fn()
  const onSelect = vi.fn()
  const onQuantityChange = vi.fn()
  const onRemove = vi.fn()
  const onView = vi.fn()
  const render = (props: Partial<VCartItemProps>) => (
    <View onTap={parent}>
      <VCartItem
        {...line}
        onSelect={onSelect}
        onQuantityChange={onQuantityChange}
        onView={onView}
        onRemove={onRemove}
        {...props}
      />
    </View>
  )
  const page = mount(render(initial))
  const part = (name: string) => find(page.nodes()[0], name)!
  const controls = () => part('quantity').cn!
  function queuedEvents() {
    const [minus, input, plus] = controls()
    const taps = [minus, plus, part('select').cn![0], part('title'), part('remove')?.cn![0]]
    return () => {
      for (const tap of taps) { if (tap) { page.dispatch(tap) } }
      page.dispatch(input, 'input', '4')
      page.dispatch(input, 'change', '3')
    }
  }
  return {
    ...page,
    parent,
    onSelect,
    onQuantityChange,
    onView,
    onRemove,
    part,
    controls,
    queuedEvents,
    update: (props: Partial<VCartItemProps>) => page.root.render(render(props)),
  }
}

describe('WeChat React cart item', () => {
  it('fits the default host depth with a thumbnail, a long price and stock recovery', () => {
    const view = vi.fn()
    const page = mount(<VCartItem {...line} id="row" className="wide" style="margin:0" onView={view} />)
    const row = () => page.nodes()[0]
    expect(row()).toMatchObject({ p: { id: 'row' }, st: 'margin:0' })
    expect(row().cl).toContain('wide')
    expect(depth(row())).toBeLessThanOrEqual(4)
    expect(text(find(row(), 'select')!)).toContain(line.title)
    const image = find(row(), 'view')!.cn![0].cn![0]
    expect(image.p?.value).toMatchObject({ src: line.src, alt: '', mode: 'aspectFill' })
    page.dispatch(image, 'error')
    expect(text(find(row(), 'view')!)).toContain('暂无图片')
    page.root.render(<VCartItem {...line} stock={1} quantity={Number.MAX_SAFE_INTEGER} cents={1} onView={view} onRemove={vi.fn()} />)
    expect(depth(row())).toBeLessThanOrEqual(4)
    expect(text(find(row(), 'total')!)).toBe('¥90071992547409.91')
    expect(find(row(), 'correct')!.p?.disabled).toBe(true)
  })

  it('isolates detail, selection, removal and quantity requests from each other and their owner', () => {
    const page = cart()
    page.dispatch(page.part('title'))
    page.dispatch(page.part('view').cn![0].cn![0])
    page.dispatch(page.part('select').cn![0])
    page.dispatch(page.part('remove').cn![0])
    page.dispatch(page.part('total'))
    page.dispatch(page.controls()[2])
    expect(page.onView.mock.calls).toEqual([[], []])
    expect(page.onRemove.mock.calls).toEqual([[]])
    expect(page.onSelect).toHaveBeenCalledExactlyOnceWith(true)
    expect(page.onQuantityChange).toHaveBeenCalledExactlyOnceWith(3)
    expect(page.parent).not.toHaveBeenCalled()
    expect(page.part('select').cl).toContain('varo-state-unchecked')
    expect(page.controls()[1].p?.value).toBe('2')
    expect(text(page.part('unit'))).toBe('单价 ¥12.99')
    expect(text(page.part('total'))).toBe('¥25.98')
  })

  it('preserves pending typing when live stock changes but retires a step that became unavailable', () => {
    const page = cart()
    const [, input, plus] = page.controls()
    page.update({ stock: 2 })
    page.dispatch(input, 'input', '1')
    page.update({ stock: 4 })
    page.dispatch(plus)
    page.dispatch(input, 'input', '9')
    expect(page.onQuantityChange.mock.calls).toEqual([[1], [4]])
  })

  it('keeps typing on the same host through accepted edits and constrains requests to whole units in stock', () => {
    const page = cart({ quantity: 1, stock: 12 })
    const [minus, input] = page.controls()
    page.dispatch(minus)
    page.dispatch(input, 'input', '0')
    page.dispatch(input, 'input', '1.6')
    page.update({ quantity: 2, stock: 12 })
    page.dispatch(input, 'input', '24')
    page.update({ quantity: 12, stock: 12, cents: 0 })
    page.dispatch(page.controls()[2])
    expect(page.onQuantityChange.mock.calls).toEqual([[2], [12]])
    expect(page.controls()[1].p?.value).toBe('12')
    expect(text(page.part('total'))).toBe('¥0.00')
  })

  it('does not propose a quantity that overflows the line amount', () => {
    const page = cart({ quantity: 1, cents: Number.MAX_SAFE_INTEGER })
    page.dispatch(page.controls()[2])
    page.dispatch(page.controls()[1], 'input', '3')
    expect(page.onQuantityChange).not.toHaveBeenCalled()
    page.update({ quantity: 1, cents: Math.floor(Number.MAX_SAFE_INTEGER / 2) })
    page.dispatch(page.controls()[1], 'input', '3')
    expect(page.onQuantityChange).toHaveBeenCalledExactlyOnceWith(2)
  })

  it.each([0, 1])('preserves unavailable units at stock %i and only allows deselection', (stock) => {
    const page = cart({ stock, selected: true })
    expect(text(page.part('status'))).toContain(stock ? '库存不足' : '已售罄')
    expect(text(page.part('status'))).toContain('2 件')
    expect(text(page.part('select'))).toContain(`取消选择：${line.title}`)
    expect(page.part('quantity')).toBeUndefined()
    expect(text(page.part('total'))).toBe('¥25.98')
    page.dispatch(page.part('select'))
    page.update({ stock, selected: false })
    expect(page.part('select').p?.disabled).toBe(true)
    page.dispatch(page.part('select'))
    expect(page.onSelect).toHaveBeenCalledExactlyOnceWith(false)
    if (stock) {
      expect(text(page.part('correct'))).toBe('改为 1 件')
      page.dispatch(page.part('correct').cn![0])
      expect(page.onQuantityChange).toHaveBeenCalledExactlyOnceWith(stock)
    }
    else {
      expect(page.part('correct')).toBeUndefined()
      expect(page.onQuantityChange).not.toHaveBeenCalled()
    }
    page.dispatch(page.part('remove'))
    expect(page.onRemove).toHaveBeenCalledOnce()
    expect(page.parent).not.toHaveBeenCalled()
  })

  it.each(['disabled', 'busy', 'missing handlers'] as const)('retires queued taps and edits during and across %s', (lock) => {
    const page = cart()
    const before = page.queuedEvents()
    page.update(lock === 'missing handlers'
      ? { onSelect: undefined, onQuantityChange: undefined, onView: undefined, onRemove: undefined }
      : { [lock]: true })
    if (lock === 'missing handlers') {
      expect(page.part('remove')).toBeUndefined()
      expect(page.part('view')).toBeUndefined()
      expect(text(page.part('title'))).toBe(line.title)
    }
    else {
      expect(page.part('remove').p?.disabled).toBe(true)
      expect(page.part('view').p?.disabled).toBe(true)
    }
    for (const node of [page.part('select'), ...page.controls()]) { expect(node.p?.disabled).toBe(true) }
    const during = page.queuedEvents()
    during()
    page.update({})
    before()
    during()
    for (const action of [page.parent, page.onQuantityChange, page.onSelect, page.onView, page.onRemove]) {
      expect(action).not.toHaveBeenCalled()
    }
    page.dispatch(page.controls()[2])
    expect(page.onQuantityChange).toHaveBeenCalledExactlyOnceWith(3)
  })

  it('discards queued actions when another product occupies the same row', () => {
    const page = cart()
    const before = page.queuedEvents()
    page.update({ productId: 'folding-map' })
    before()
    for (const action of [page.onSelect, page.onView, page.onRemove, page.onQuantityChange]) {
      expect(action).not.toHaveBeenCalled()
    }
    page.dispatch(page.part('title'))
    expect(page.onView).toHaveBeenCalledOnce()
  })

  it('retires old stock edits, toggles and corrections without silently accepting an updated limit', () => {
    const page = cart()
    const input = page.controls()[1]
    const select = page.part('select')
    page.update({ quantity: 4, stock: 1 })
    const first = page.part('correct')
    page.update({ quantity: 4, stock: 2 })
    page.dispatch(first)
    const next = page.part('correct')
    page.update({ quantity: 4, stock: 2, busy: true })
    const locked = page.part('correct')
    page.dispatch(locked)
    page.update({ quantity: 4, stock: 2 })
    page.dispatch(locked)
    page.dispatch(next)
    page.update({})
    page.dispatch(select)
    page.dispatch(input, 'input', '3')
    expect(page.onSelect).not.toHaveBeenCalled()
    expect(page.onQuantityChange).not.toHaveBeenCalled()
  })

  it.each([
    { productId: '  ' },
    { quantity: 0 },
    { quantity: 1.2 },
    { quantity: Number.MAX_SAFE_INTEGER + 1, cents: 0 },
    { stock: -1 },
    { stock: 1.5 },
    { stock: Number.MAX_SAFE_INTEGER + 1 },
    { cents: -1 },
    { cents: NaN },
    { cents: 1.5 },
    { cents: Number.MAX_SAFE_INTEGER, stock: 0 },
  ])('rejects invalid identity, units or line arithmetic %j', (invalid) => {
    expect(() => act(() => { mount(<VCartItem {...line} {...invalid} />) })).toThrow(/productId|safe integer/i)
  })
})
