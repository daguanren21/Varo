// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { RetailCheckoutProps, RetailCheckoutRequest } from '../src/components/blocks/retail-checkout'
import type { RetailAddressSummary, RetailCartLine } from '../src/lib/retail'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { RetailCheckout } from '../src/components/blocks/retail-checkout'
import { normalizeRetailProduct } from '../src/lib/retail'

function contact(): RetailAddressSummary {
  return { name: '测试收件人', phone: '000-1515-4832', detail: '示例路 9 号', isDefault: true }
}

function line(id: string, { quantity = 1, selected = true, price = 305, stock = 5 } = {}): RetailCartLine {
  const product = normalizeRetailProduct({ id, name: `补给 ${id}`, tags: ['旅行'] })
  return { product: { ...product, price, stock }, quantity, selected }
}

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function label(button: SerializedHostNode) {
  return button.cn!.find(child => text(child))!
}

function checkout() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const handlers = {
    onAddress: vi.fn(),
    onCoupon: vi.fn(),
    onInvoice: vi.fn(),
    onView: vi.fn(),
    onRetry: vi.fn(),
    onSubmit: vi.fn<(request: RetailCheckoutRequest) => void>(),
  }
  const items = [line('茶')]
  const address = contact()
  function render(props: Partial<RetailCheckoutProps> = {}) {
    root.render(
      <View onTap={parent}>
        <RetailCheckout items={items} address={address} {...handlers} {...props} />
      </View>,
    )
  }
  function parts(name: string) {
    const matches: SerializedHostNode[] = []
    function visit(node: SerializedHostNode) {
      if (node.cl?.split(' ').includes(name)) { matches.push(node) }
      else { node.cn?.forEach(visit) }
    }
    root.getSnapshot().cn.forEach(visit)
    return matches
  }
  const part = (name: string) => parts(`varo-retail-checkout__${name}`)[0]
  const content = () => text(parts('varo-retail-checkout')[0])
  const select = () => parts('varo-address-card__select')[0]
  const submit = () => part('submit')
  const total = () => text(parts('varo-price-breakdown__total')[0])
  function tap(...targets: SerializedHostNode[]) {
    for (const node of targets) {
      root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid: node.sid } }, detail: {} })
    }
  }
  return { root, render, parts, part, content, select, submit, total, tap, parent, ...handlers }
}

describe('installed WeChat React retail checkout', () => {
  it('quotes only selected lines, masks contact on the host and submits independent raw snapshots', () => {
    const page = checkout()
    const address = contact()
    const tea = line('茶', { quantity: 2 })
    const water = line('水', { price: 95 })
    const items = [tea, line('包', { selected: false, stock: 0 }), water]
    const quote = { subtotal: 705, shipping: 52, discount: 108, invoice: '个人发票' }
    page.render({ items, address, ...quote, discountLabel: '出行券', buttonText: '确认配送' })
    expect(page.parts('varo-retail-checkout__item').map(text)).toEqual([expect.stringContaining('补给 茶'), expect.stringContaining('补给 水')])
    expect(page.content()).not.toContain('补给 包')
    for (const value of [address.name, address.detail, '****4832', '个人发票', '出行券', '¥7.05', '¥0.52', '-¥1.08']) {
      expect(page.content()).toContain(value)
    }
    expect(JSON.stringify(page.root.getSnapshot())).not.toContain(address.phone)
    expect(page.total()).toContain('¥6.49')
    expect(text(page.submit())).toContain('确认配送')
    page.tap(page.parts('varo-retail-checkout__view')[1], label(page.submit()))
    expect(page.onView).toHaveBeenCalledExactlyOnceWith('水')
    expect(page.parent).not.toHaveBeenCalled()
    const expected = { address, items: [tea, water], quantity: 3, ...quote, total: 649 }
    expect(page.onSubmit).toHaveBeenCalledExactlyOnceWith(expected)
    const first = page.onSubmit.mock.calls[0][0]
    first.address.phone = '已修改'
    first.items[0].product.tags.push('赠品')
    first.items[0].product.price = 0
    first.items[0].quantity = 1
    first.items.pop()
    expect(address).toEqual(contact())
    expect(items).toEqual([line('茶', { quantity: 2 }), line('包', { selected: false, stock: 0 }), line('水', { price: 95 })])
    page.tap(page.submit())
    expect(page.onSubmit).toHaveBeenNthCalledWith(2, expected)
  })

  it('waits for a complete address from the owner without imposing a phone format', () => {
    const page = checkout()
    page.render({ address: null })
    expect(page.content()).toContain('选择收货地址')
    page.tap(page.select(), page.submit())
    expect(page.onAddress).toHaveBeenCalledExactlyOnceWith()
    for (const address of [undefined, { ...contact(), name: ' ' }, { ...contact(), phone: '\t' }, { ...contact(), detail: '' }]) {
      page.render({ address })
      expect(page.submit().p?.disabled).toBe(true)
      page.tap(page.submit())
    }
    expect(page.onSubmit).not.toHaveBeenCalled()
    const address = { ...contact(), phone: 'EXT-7' }
    page.render({ address })
    expect(page.content()).toContain('****')
    expect(JSON.stringify(page.root.getSnapshot())).not.toContain(address.phone)
    page.tap(page.submit())
    expect(page.onSubmit).toHaveBeenCalledExactlyOnceWith({ address, items: [line('茶')], quantity: 1, subtotal: 305, shipping: 0, discount: 0, total: 305 })
  })

  it('rejects a stale product subtotal and an excessive discount but accepts an exactly covered delivery', () => {
    const page = checkout()
    const quote = { subtotal: 305, shipping: 50, discount: 355 }
    page.render({ ...quote, subtotal: 355 })
    const stale = label(page.submit())
    expect(text(page.part('issue'))).not.toBe('')
    page.tap(stale)
    page.render({ ...quote, discount: 356 })
    const excess = label(page.submit())
    expect(page.submit().p?.disabled).toBe(true)
    page.tap(excess)
    page.render(quote)
    expect(page.total()).toContain('¥0.00')
    page.tap(stale, excess)
    expect(page.onSubmit).not.toHaveBeenCalled()
    page.tap(label(page.submit()))
    expect(page.onSubmit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ ...quote, total: 0 }))
  })

  const max = Number.MAX_SAFE_INTEGER
  it.each([
    { reason: 'empty basket', props: { items: [] } },
    { reason: 'no selection', props: { items: [line('茶', { selected: false })] } },
    { reason: 'zero units', props: { items: [line('茶', { quantity: 0 })] } },
    { reason: 'fractional units', props: { items: [line('茶', { quantity: 1.5 })] } },
    { reason: 'sold out among available items', props: { items: [line('茶'), line('水', { stock: 0 })] } },
    { reason: 'insufficient stock', props: { items: [line('茶', { quantity: 3, stock: 2 })] } },
    { reason: 'unsafe stock', props: { items: [line('茶', { stock: max + 1 })] } },
    { reason: 'fractional stock', props: { items: [line('茶', { stock: 1.5 })] } },
    { reason: 'negative price', props: { items: [line('茶', { price: -1 })] } },
    { reason: 'fractional cents with an integral line amount', props: { items: [line('茶', { price: 0.5, quantity: 2 })] } },
    { reason: 'non-finite price', props: { items: [line('茶', { price: Number.NaN })] } },
    { reason: 'unsafe price', props: { items: [line('茶', { price: max + 1 })] } },
    { reason: 'line overflow', props: { items: [line('茶', { price: max, quantity: 2 })] } },
    { reason: 'subtotal overflow', props: { items: [line('茶', { price: max }), line('水', { price: 1 })] } },
    { reason: 'unit count overflow', props: { items: [line('茶', { price: 0, quantity: max, stock: max }), line('水')] } },
    { reason: 'overflow before discount', props: { items: [line('茶', { price: max })], shipping: 1, discount: 1 } },
    { reason: 'negative shipping', props: { shipping: -1 } },
    { reason: 'fractional shipping', props: { shipping: 0.5 } },
    { reason: 'negative discount', props: { discount: -1 } },
    { reason: 'fractional discount', props: { discount: 0.5 } },
    { reason: 'non-finite subtotal', props: { subtotal: Number.NaN } },
  ])('blocks $reason without throwing or accepting a queued tap after correction', ({ props }) => {
    const page = checkout()
    page.render(props)
    const blocked = page.submit()
    expect(blocked.p?.disabled).toBe(true)
    page.tap(blocked)
    page.render()
    page.tap(blocked)
    expect(page.onSubmit).not.toHaveBeenCalled()
    page.tap(page.submit())
    expect(page.onSubmit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ total: 305 }))
  })

  it('retains the last cent at the safe integer boundary', () => {
    const page = checkout()
    const items = [line('茶', { price: (max - 1) / 2, quantity: 2, stock: 2 })]
    page.render({ items, shipping: 1, discount: max - 1 })
    expect(page.total()).toContain('¥0.01')
    page.tap(page.submit())
    expect(page.onSubmit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ subtotal: max - 1, total: 1 }))
  })

  it.each([
    { reason: 'a blank ID', items: [line('  ')] },
    { reason: 'a duplicate ID even on an unselected line', items: [line('茶'), line('茶', { selected: false })] },
  ])('rejects $reason', ({ items }) => {
    const page = checkout()
    expect(() => act(() => page.render({ items }))).toThrow(/id/i)
  })

  it.each([
    { change: 'phone with the same visible suffix', next: { address: { ...contact(), phone: '000-7777-4832' } } },
    { change: 'recipient', next: { address: { ...contact(), name: '另一位收件人' } } },
    { change: 'destination', next: { address: { ...contact(), detail: '示例路 10 号' } } },
    { change: 'default address status', next: { address: { ...contact(), isDefault: false } } },
    { change: 'product at the same price', next: { items: [line('水')] } },
    { change: 'product name', next: { items: [{ ...line('茶'), product: { ...line('茶').product, name: '新茶' } }] } },
    { change: 'product image', next: { items: [{ ...line('茶'), product: { ...line('茶').product, image: '/new.png' } }] } },
    { change: 'stock', next: { items: [line('茶', { stock: 4 })] } },
    { change: 'price', next: { items: [line('茶', { price: 304 })] } },
    { change: 'quantity', next: { items: [line('茶', { quantity: 2 })] } },
    { change: 'shipping', next: { shipping: 20 } },
    { change: 'discount', next: { discount: 20 } },
    { change: 'offsetting shipping and discount', next: { shipping: 20, discount: 20 } },
    { change: 'invoice', next: { invoice: '个人发票' } },
  ])('does not redirect a pending submit after a change of $change', ({ next }) => {
    const page = checkout()
    page.render()
    const old = label(page.submit())
    page.render(next)
    page.tap(old)
    expect(page.onSubmit).not.toHaveBeenCalled()
    page.tap(label(page.submit()))
    expect(page.onSubmit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining(next))
  })

  it.each(['disabled', 'loading', 'submitting'] as const)('locks every action while %s and retires pending submissions', (lock) => {
    const page = checkout()
    const options = { invoice: '个人发票', couponCount: 2 }
    page.render(options)
    const before = label(page.submit())
    page.render({ ...options, [lock]: true })
    const blocked = label(page.submit())
    expect(page.submit().p?.disabled).toBe(true)
    page.tap(before, blocked, page.select(), page.part('coupon'), page.part('invoice'), page.part('view'))
    page.render(options)
    page.tap(before, blocked)
    page.render({ ...options, [lock]: true, error: '报价已过期' })
    page.tap(...page.parts('varo-retail-checkout__retry'))
    for (const handler of [page.onAddress, page.onCoupon, page.onInvoice, page.onView, page.onSubmit, page.onRetry, page.parent]) {
      expect(handler).not.toHaveBeenCalled()
    }
    page.render(options)
    page.tap(page.submit())
    expect(page.onSubmit).toHaveBeenCalledOnce()
  })

  it('keeps edits independent on error and only retries on an explicit tap until the owner clears the error', () => {
    const page = checkout()
    const error = '配送报价已过期'
    const options = { couponCount: 2, invoice: '个人发票' }
    page.render(options)
    const before = label(page.submit())
    page.render({ ...options, error })
    expect(page.content()).toContain(error)
    const blocked = label(page.submit())
    const retry = page.part('retry')
    page.tap(before, blocked, page.select(), page.part('coupon'), page.part('invoice'), page.part('view'))
    expect(page.onAddress).toHaveBeenCalledExactlyOnceWith()
    expect(page.onCoupon).toHaveBeenCalledExactlyOnceWith()
    expect(page.onInvoice).toHaveBeenCalledExactlyOnceWith()
    expect(page.onView).toHaveBeenCalledExactlyOnceWith('茶')
    expect(page.onRetry).not.toHaveBeenCalled()
    page.tap(retry, blocked)
    expect(page.content()).toContain(error)
    page.render(options)
    page.tap(before, blocked, retry)
    expect(page.onRetry).toHaveBeenCalledExactlyOnceWith()
    expect(page.onSubmit).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
    page.tap(page.submit())
    expect(page.onSubmit).toHaveBeenCalledOnce()
  })

  it('does not require edit grants to submit or replay a tap made without submit permission', () => {
    const page = checkout()
    const options = { couponCount: 2, invoice: '个人发票' }
    page.render({ ...options, onSubmit: undefined })
    const denied = page.submit()
    expect(denied.p?.disabled).toBe(true)
    page.tap(denied, page.part('coupon'))
    expect(page.onCoupon).toHaveBeenCalledExactlyOnceWith()
    page.render({ ...options, onAddress: undefined, onCoupon: undefined, onInvoice: undefined, onView: undefined, onRetry: undefined })
    expect(page.content()).toContain(contact().detail)
    expect(page.content()).toContain('补给 茶')
    expect(page.content()).toContain('个人发票')
    for (const action of [page.select(), page.part('coupon'), page.part('invoice'), page.part('view')]) {
      if (action) { expect(action.p?.disabled).toBe(true) }
    }
    page.tap(denied, page.part('item'))
    expect(page.onSubmit).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
    page.tap(page.submit())
    expect(page.onSubmit).toHaveBeenCalledOnce()
  })
})
