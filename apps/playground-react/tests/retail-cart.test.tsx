// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { RetailCartCheckout, RetailCartProps } from '../src/components/blocks/retail-cart'
import type { RetailCartLine } from '../src/lib/retail'
import { createReactMiniProgramRoot, Text } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { RetailCart } from '../src/components/blocks/retail-cart'
import { normalizeRetailProduct } from '../src/lib/retail'

function line(id: string, { quantity = 1, selected = true, price = 305, stock = 5 } = {}): RetailCartLine {
  return {
    product: normalizeRetailProduct({ id, name: `补给 ${id}`, price, stock, tags: ['旅行'] }),
    quantity,
    selected,
  }
}

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function label(button: SerializedHostNode) {
  return button.cn!.find(child => text(child))!
}

function cart() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const handlers = {
    onCheckout: vi.fn<(payload: RetailCartCheckout) => void>(),
    onSelectAll: vi.fn(),
    onSelect: vi.fn(),
    onQuantityChange: vi.fn(),
    onRemove: vi.fn(),
    onView: vi.fn(),
    onContinue: vi.fn(),
  }
  function render(items: readonly RetailCartLine[], props: Omit<RetailCartProps, 'items'> = {}) {
    root.render(<RetailCart items={items} {...handlers} {...props} />)
  }
  function parts(name: string, within?: SerializedHostNode) {
    const matches: SerializedHostNode[] = []
    function visit(node: SerializedHostNode) {
      if (node.cl?.split(' ').includes(name)) { matches.push(node) }
      else { node.cn?.forEach(visit) }
    }
    const nodes = within ? within.cn! : root.getSnapshot().cn
    nodes.forEach(visit)
    return matches
  }
  const part = (name: string) => parts(name)[0]
  const row = (name: string) => parts('varo-cart-item').find(item => text(item).includes(name))!
  const action = (name: string, control: string) => parts(`varo-cart-item__${control}`, row(name))[0]
  const all = () => part('varo-retail-cart__all')
  const submit = () => part('varo-submit-bar__button')
  const amount = () => text(part('varo-submit-bar__amount'))
  const content = () => text(part('varo-retail-cart'))
  function tap(...targets: SerializedHostNode[]) {
    for (const node of targets) {
      root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid: node.sid } }, detail: {} })
    }
  }
  return { render, part, row, action, all, submit, amount, content, tap, ...handlers }
}

describe('installed WeChat React retail cart', () => {
  it('excludes unavailable selections and waits for the owner to accept each recovery before checkout', () => {
    const page = cart()
    const tea = line('茶', { quantity: 2 })
    const sold = line('水', { stock: 0 })
    const short = line('饼干', { stock: 2, quantity: 3, price: 95 })
    page.render([sold, tea, short])
    expect(text(page.row('水'))).toContain('已售罄')
    expect(text(page.row('饼干'))).toContain('库存不足')
    expect(page.amount()).toContain('¥6.10')
    expect(page.submit().p?.disabled).toBe(true)
    page.tap(page.action('水', 'select'), label(page.action('饼干', 'correct')), page.submit())
    expect(page.onSelect).toHaveBeenCalledExactlyOnceWith({ productId: '水', selected: false })
    expect(page.onQuantityChange).toHaveBeenCalledExactlyOnceWith({ productId: '饼干', quantity: 2 })
    const skipped = { ...sold, selected: false }
    page.render([skipped, tea, short])
    page.tap(page.action('水', 'select'), page.submit())
    expect(page.onSelect).toHaveBeenCalledOnce()
    expect(page.onCheckout).not.toHaveBeenCalled()
    expect(page.amount()).toContain('¥6.10')
    const corrected = { ...short, quantity: 2 }
    page.render([skipped, tea, corrected])
    expect(page.amount()).toContain('¥8.00')
    page.tap(label(page.submit()))
    expect(page.onCheckout).toHaveBeenCalledExactlyOnceWith({ items: [tea, corrected], quantity: 4, subtotal: 800, discount: 0, total: 800 })
  })

  it('selects every eligible ID in display order, ignoring unavailable rows in both directions', () => {
    const page = cart()
    const water = line('water')
    const bag = line('bag', { selected: false })
    const sold = line('tea', { stock: 0 })
    const short = line('map', { stock: 1, quantity: 2, selected: false })
    page.render([water, sold, bag, short])
    const partial = label(page.all())
    expect(page.all().cl).toContain('varo-state-indeterminate')
    page.tap(partial)
    const productIds = ['water', 'bag']
    expect(page.onSelectAll).toHaveBeenCalledExactlyOnceWith({ productIds, selected: true })
    expect(page.all().cl).toContain('varo-state-indeterminate')
    page.render([water, sold, { ...bag, selected: true }, short])
    expect(page.all().cl).toContain('varo-state-checked')
    page.tap(partial, label(page.all()), page.submit())
    expect(page.onSelectAll.mock.calls).toEqual([[{ productIds, selected: true }], [{ productIds, selected: false }]])
    expect(page.onSelect).not.toHaveBeenCalled()
    expect(page.onCheckout).not.toHaveBeenCalled()
    page.render([short, sold])
    expect(page.all().p?.disabled).toBe(true)
    page.tap(page.all(), page.action('map', 'select'))
    expect(page.onSelectAll).toHaveBeenCalledTimes(2)
    expect(page.onSelect).not.toHaveBeenCalled()
  })

  it('retires bulk taps when the eligible set or its order changes without a change in checked state', () => {
    const page = cart()
    page.render([line('a,b'), line('c')])
    const previous = label(page.all())
    const a = line('a')
    const bc = line('b,c')
    page.render([a, bc])
    page.tap(previous)
    const ordered = label(page.all())
    page.render([bc, a])
    page.tap(ordered)
    const both = label(page.all())
    page.render([bc, line('a', { stock: 0 })])
    page.tap(both, label(page.all()))
    expect(page.onSelectAll).toHaveBeenCalledExactlyOnceWith({ productIds: ['b,c'], selected: false })
  })

  it('submits only accepted units and gives each checkout a detached snapshot including product tags', () => {
    const page = cart()
    const tea = line('茶', { quantity: 2 })
    const water = line('水', { price: 95 })
    const items = [tea, line('包', { selected: false }), water]
    page.render(items, { discount: 106, buttonText: '确认清单', tip: '不含运费', children: <Text>自提</Text> })
    expect(page.content()).toContain('自提')
    expect(page.content()).toContain('不含运费')
    expect(text(page.submit())).toBe('确认清单')
    expect(page.amount()).toContain('¥5.99')
    page.tap(page.action('包', 'select'), page.action('水', 'remove'), label(page.submit()))
    expect(page.onSelect).toHaveBeenCalledExactlyOnceWith({ productId: '包', selected: true })
    expect(page.onRemove).toHaveBeenCalledExactlyOnceWith('水')
    const expected = { items: [tea, water], quantity: 3, subtotal: 705, discount: 106, total: 599 }
    expect(page.onCheckout).toHaveBeenCalledExactlyOnceWith(expected)
    const first = page.onCheckout.mock.calls[0][0]
    first.items[0].product.tags.push('赠品')
    first.items[0].product.price = 0
    first.items[0].quantity = 4
    first.items.pop()
    expect(tea).toEqual(line('茶', { quantity: 2 }))
    expect(items).toEqual([tea, line('包', { selected: false }), water])
    page.tap(label(page.submit()))
    expect(page.onCheckout).toHaveBeenNthCalledWith(2, expected)
  })

  it('distinguishes an excessive discount, no selection and a fully covered payable cart', () => {
    const page = cart()
    const tea = line('茶')
    page.render([{ ...tea, selected: false }])
    expect(page.amount()).toContain('¥0.00')
    expect(page.submit().p?.disabled).toBe(true)
    page.tap(page.submit())
    page.render([tea], { discount: 306 })
    expect(page.content()).toContain('优惠金额超过')
    expect(page.submit().p?.disabled).toBe(true)
    const denied = label(page.submit())
    page.tap(denied)
    page.render([tea], { discount: 305 })
    expect(page.amount()).toContain('¥0.00')
    page.tap(denied, label(page.submit()))
    expect(page.onCheckout).toHaveBeenCalledExactlyOnceWith({ items: [tea], quantity: 1, subtotal: 305, discount: 305, total: 0 })
  })

  it.each([
    { change: 'item', item: line('水'), discount: 0 },
    { change: 'title', item: { ...line('茶'), product: { ...line('茶').product, name: '新茶' } }, discount: 0 },
    { change: 'image', item: { ...line('茶'), product: { ...line('茶').product, image: '/new.png' } }, discount: 0 },
    { change: 'stock', item: line('茶', { stock: 4 }), discount: 0 },
    { change: 'quantity', item: line('茶', { quantity: 2 }), discount: 0 },
    { change: 'price', item: line('茶', { price: 307 }), discount: 0 },
    { change: 'discount', item: line('茶'), discount: 1 },
  ])('does not redirect a queued checkout tap after a change of $change', ({ item, discount }) => {
    const page = cart()
    page.render([line('茶')])
    const previous = label(page.submit())
    page.render([item], { discount })
    page.tap(previous)
    expect(page.onCheckout).not.toHaveBeenCalled()
    page.tap(label(page.submit()))
    expect(page.onCheckout).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ items: [item], discount }))
  })

  it.each(['busy', 'loading', 'disabled'] as const)('locks the whole cart during %s and retires queued actions on release', (lock) => {
    const page = cart()
    const items = [line('茶')]
    const targets = () => [
      label(page.submit()),
      label(page.all()),
      page.action('茶', 'select'),
      page.part('varo-input-number__plus'),
      page.action('茶', 'view'),
      page.action('茶', 'remove'),
    ]
    page.render(items)
    const previous = targets()
    page.render(items, { [lock]: true })
    const blocked = targets()
    expect(page.submit().p?.disabled).toBe(true)
    expect(page.all().p?.disabled).toBe(true)
    page.tap(...previous, ...blocked)
    page.render(items)
    page.tap(...previous, ...blocked)
    for (const handler of [page.onCheckout, page.onSelectAll, page.onSelect, page.onQuantityChange, page.onView, page.onRemove]) {
      expect(handler).not.toHaveBeenCalled()
    }
    page.tap(label(page.submit()), label(page.all()))
    expect(page.onCheckout).toHaveBeenCalledOnce()
    expect(page.onSelectAll).toHaveBeenCalledOnce()
  })

  it('keeps the cart editable on error without turning edits into checkout or navigation', () => {
    const page = cart()
    const items = [line('茶')]
    page.render(items, { error: '请重新确认' })
    expect(page.content()).toContain('请重新确认')
    const blocked = label(page.submit())
    page.tap(blocked, page.all(), page.action('茶', 'select'), page.part('varo-input-number__plus'), page.action('茶', 'remove'))
    expect(page.onSelectAll).toHaveBeenCalledExactlyOnceWith({ productIds: ['茶'], selected: false })
    expect(page.onSelect).toHaveBeenCalledExactlyOnceWith({ productId: '茶', selected: false })
    expect(page.onQuantityChange).toHaveBeenCalledExactlyOnceWith({ productId: '茶', quantity: 2 })
    expect(page.onRemove).toHaveBeenCalledExactlyOnceWith('茶')
    expect(page.onView).not.toHaveBeenCalled()
    page.tap(page.action('茶', 'view'))
    expect(page.onView).toHaveBeenCalledExactlyOnceWith('茶')
    page.render(items)
    page.tap(blocked)
    expect(page.onCheckout).not.toHaveBeenCalled()
  })

  it('keeps row and cart permissions independent and never replays a previously unavailable action', () => {
    const page = cart()
    const items = [line('茶')]
    page.render(items, { onCheckout: undefined, onSelectAll: undefined })
    const blocked = [page.submit(), page.all()]
    for (const node of blocked) { expect(node.p?.disabled).toBe(true) }
    page.tap(page.action('茶', 'select'), page.part('varo-input-number__plus'))
    page.render(items, { onSelect: undefined, onQuantityChange: undefined, onView: undefined, onRemove: undefined })
    expect(page.part('varo-cart-item__remove')).toBeUndefined()
    expect(page.content()).toContain('茶')
    const readOnly = [page.action('茶', 'select'), page.part('varo-input-number__plus')]
    for (const node of readOnly) { expect(node.p?.disabled).toBe(true) }
    page.tap(...blocked, page.all(), page.submit())
    expect(page.onCheckout).toHaveBeenCalledOnce()
    expect(page.onSelectAll).toHaveBeenCalledExactlyOnceWith({ productIds: ['茶'], selected: false })
    page.render(items)
    page.tap(...readOnly)
    expect(page.onSelect).toHaveBeenCalledExactlyOnceWith({ productId: '茶', selected: false })
    expect(page.onQuantityChange).toHaveBeenCalledExactlyOnceWith({ productId: '茶', quantity: 2 })
  })

  it('keeps an empty summary inert while allowing the owner to offer continued shopping', () => {
    const page = cart()
    page.render([])
    expect(page.amount()).toContain('¥0.00')
    expect(page.submit().p?.disabled).toBe(true)
    expect(page.all().p?.disabled).toBe(true)
    const shop = label(page.part('varo-retail-cart__continue'))
    page.tap(page.submit(), page.all(), shop)
    page.render([], { busy: true })
    page.tap(page.part('varo-retail-cart__continue'))
    page.render([], { onContinue: undefined })
    expect(page.part('varo-retail-cart__continue')).toBeUndefined()
    page.tap(shop)
    expect(page.onContinue).toHaveBeenCalledExactlyOnceWith()
    expect(page.onCheckout).not.toHaveBeenCalled()
    expect(page.onSelectAll).not.toHaveBeenCalled()
  })

  const max = Number.MAX_SAFE_INTEGER
  it('prevents overflowing selection and correction without blocking deselection or a safe checkout', () => {
    const page = cart()
    const full = line('大额', { price: max })
    const extra = line('配件', { price: 1, selected: false })
    page.render([full, extra])
    page.tap(page.all(), page.action('配件', 'select'), page.submit())
    expect(page.onSelectAll).not.toHaveBeenCalled()
    expect(page.onSelect).not.toHaveBeenCalled()
    expect(page.onCheckout).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ items: [full], total: max }))
    const short = line('缺货', { price: 1, quantity: 3, stock: 2 })
    page.render([full, short])
    page.tap(page.action('缺货', 'correct'), page.action('缺货', 'select'))
    expect(page.onQuantityChange).not.toHaveBeenCalled()
    expect(page.onSelect).toHaveBeenCalledExactlyOnceWith({ productId: '缺货', selected: false })
    page.render([{ ...full, selected: false }, short])
    page.tap(page.action('缺货', 'correct'))
    expect(page.onQuantityChange).toHaveBeenCalledExactlyOnceWith({ productId: '缺货', quantity: 2 })
  })

  it.each([
    line('大额', { price: max - 1 }),
    line('大单', { price: 0, quantity: max - 1, stock: max }),
  ])('bounds quantity changes by remaining cart capacity for $product.id', (large) => {
    const page = cart()
    const extra = line('配件', { price: 1 })
    page.render([large, extra])
    const plus = () => page.action('配件', 'quantity').cn![2]
    page.tap(plus())
    expect(page.onQuantityChange).not.toHaveBeenCalled()
    page.render([extra])
    page.tap(plus())
    expect(page.onQuantityChange).toHaveBeenCalledExactlyOnceWith({ productId: '配件', quantity: 2 })
  })

  it('keeps cents exact near the safe integer limit, including a one-cent balance', () => {
    const page = cart()
    const items = [line('茶', { price: (max - 1) / 2, quantity: 2 })]
    page.render(items)
    expect(page.amount()).toContain('¥90071992547409.90')
    page.render(items, { discount: max - 2 })
    expect(page.amount()).toContain('¥0.01')
    page.tap(page.submit())
    expect(page.onCheckout).toHaveBeenCalledExactlyOnceWith({ items, quantity: 2, subtotal: max - 1, discount: max - 2, total: 1 })
  })

  it.each([
    { reason: 'blank ID', items: [line('  ')] },
    { reason: 'duplicate ID across availability states', items: [line('茶'), line('茶', { stock: 0 })] },
    { reason: 'zero units', items: [line('茶', { quantity: 0 })] },
    { reason: 'fractional units', items: [line('茶', { quantity: 1.5 })] },
    { reason: 'unsafe stock', items: [line('茶', { stock: max + 1 })] },
    { reason: 'fractional cents', items: [line('茶', { price: 0.5 })] },
    { reason: 'negative cents', items: [line('茶', { price: -1 })] },
    { reason: 'overflow on an unselected line', items: [line('茶', { price: max, quantity: 2, selected: false })] },
    { reason: 'subtotal overflow', items: [line('茶', { price: max }), line('水', { price: 1 })] },
    { reason: 'unit count overflow', items: [line('茶', { price: 0, quantity: max, stock: max }), line('水')] },
  ])('rejects $reason', ({ items }) => {
    const page = cart()
    expect(() => act(() => page.render(items))).toThrow(/RetailCart|VCartItem/)
  })

  it.each([-1, 0.5, max + 1])('rejects malformed cents rather than treating discount %s as a recoverable excess', (discount) => {
    const page = cart()
    expect(() => act(() => page.render([line('茶')], { discount }))).toThrow(/discount/)
  })
})
