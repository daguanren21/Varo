// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { RetailProductAction, RetailProductDetailProps } from '../src/components/blocks/retail-product-detail'
import { createReactMiniProgramRoot, Text } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { RetailProductDetail } from '../src/components/blocks/retail-product-detail'
import { normalizeRetailProduct } from '../src/lib/retail'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function label(button: SerializedHostNode) {
  return button.cn!.at(-1)!
}

function detail() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const product = normalizeRetailProduct({ id: 'tea', name: '冷泡茶', price: 605, linePrice: 800, stock: 5, tags: ['无糖'] })
  const onQuantityChange = vi.fn<(quantity: number) => void>()
  const onAdd = vi.fn<(action: RetailProductAction) => void>()
  const onBuy = vi.fn<(action: RetailProductAction) => void>()
  const onCart = vi.fn()
  const onBack = vi.fn()
  function render(props: Partial<RetailProductDetailProps> = {}) {
    root.render(
      <RetailProductDetail
        product={product}
        quantity={1}
        onQuantityChange={onQuantityChange}
        onAdd={onAdd}
        onBuy={onBuy}
        onCart={onCart}
        onBack={onBack}
        {...props}
      />,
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
  const part = (name: string) => parts(`varo-retail-product-detail__${name}`)[0]
  const quantity = (control = 'input') => part('quantity').cn!.find(node => node.cl?.split(' ').includes(`varo-input-number__${control}`))!
  const actions = () => parts('varo-goods-nav__action')
  const cart = () => parts('varo-goods-nav__option')[0]
  const content = () => text(parts('varo-retail-product-detail')[0])
  function tap(...targets: SerializedHostNode[]) {
    for (const node of targets) {
      root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid: node.sid } }, detail: {} })
    }
  }
  function input(node: SerializedHostNode, value: string) {
    root.dispatchEvent({ type: 'input', currentTarget: { dataset: { sid: node.sid } }, detail: { value } })
  }
  return { render, product, parts, part, quantity, actions, cart, content, tap, input, onQuantityChange, onAdd, onBuy, onBack, onCart }
}

describe('installed WeChat React retail product detail', () => {
  it('renders cents and owner content without an image and respects an explicit gallery override', () => {
    const page = detail()
    page.render({ titleAction: <Text>收藏</Text>, children: <Text>评价</Text>, error: '请重新选择' })
    for (const value of ['冷泡茶', '收藏', '评价', '请重新选择']) { expect(page.content()).toContain(value) }
    expect(page.parts('varo-price').map(text)).toEqual(['¥6.05', '¥8.00'])
    expect(page.parts('varo-product-gallery')).toEqual([])
    const product = { ...page.product, image: '/tea.png' }
    page.render({ product })
    expect(page.parts('varo-image__img').map(node => node.p?.value)).toMatchObject([{ src: product.image }])
    page.render({ product, images: [{ id: 'front', src: '/front.png' }, { id: 'back', src: '/back.png' }] })
    expect(page.parts('varo-image__img').map(node => node.p?.value)).toMatchObject([{ src: '/front.png' }, { src: '/back.png' }])
    page.render({ product, images: [] })
    expect(page.parts('varo-product-gallery')).toEqual([])
  })

  it('uses only the accepted quantity and isolates each purchase snapshot down to product tags', () => {
    const page = detail()
    const counts = { inCart: 2, cartCount: 9 }
    page.render(counts)
    expect(text(page.cart())).toContain('9')
    expect(text(page.actions()[1])).toBe('立即购买')
    page.tap(page.quantity('plus'))
    expect(page.onQuantityChange).toHaveBeenCalledExactlyOnceWith(2)
    expect(page.quantity().p?.value).toBe('1')
    page.tap(label(page.actions()[0]))
    expect(page.onAdd).toHaveBeenCalledExactlyOnceWith({ product: page.product, quantity: 1 })
    const added = page.onAdd.mock.calls[0][0]
    expect(added.product).not.toBe(page.product)
    expect(added.product.tags).not.toBe(page.product.tags)
    added.product.tags.push('已添加')
    added.product.price = 0
    page.tap(label(page.actions()[1]))
    expect(page.onBuy).toHaveBeenCalledExactlyOnceWith({ product: page.product, quantity: 1 })
    const bought = page.onBuy.mock.calls[0][0]
    expect(bought.product).not.toBe(page.product)
    expect(bought.product.tags).not.toBe(page.product.tags)
    page.render({ ...counts, quantity: 3 })
    expect(page.quantity().p?.value).toBe('3')
    expect(page.quantity('plus').p?.disabled).toBe(true)
    page.tap(page.quantity('plus'), ...page.actions().map(label))
    expect(page.onQuantityChange).toHaveBeenCalledOnce()
    for (const handler of [page.onAdd, page.onBuy]) {
      expect(handler).toHaveBeenNthCalledWith(2, { product: page.product, quantity: 3 })
    }
    expect(bought.quantity).toBe(1)
  })

  it('keeps pending typing through owner edits but retires it when the product changes', () => {
    const page = detail()
    page.render()
    const field = page.quantity()
    page.input(field, '2')
    page.render({ quantity: 2 })
    page.input(field, '3')
    expect(page.onQuantityChange.mock.calls).toEqual([[2], [3]])
    page.render({ product: { ...page.product, id: 'water' }, quantity: 2 })
    page.input(field, '4')
    page.input(page.quantity(), '5')
    expect(page.onQuantityChange.mock.calls).toEqual([[2], [3], [5]])
  })

  it('distinguishes sold out from a full cart and disables both purchases until stock returns', () => {
    const page = detail()
    page.render({ product: { ...page.product, stock: 0 } })
    expect(page.content()).toContain('售罄')
    const soldOut = page.actions()
    expect(soldOut.map(button => button.p?.disabled)).toEqual([true, true])
    page.tap(...soldOut.map(label))
    expect(page.part('quantity')).toBeUndefined()
    page.render({ inCart: page.product.stock })
    expect(page.content()).toContain('上限')
    expect(page.content()).not.toContain('售罄')
    expect(page.part('quantity')).toBeUndefined()
    const capped = page.actions()
    expect(capped.map(button => button.p?.disabled)).toEqual([true, true])
    page.tap(...capped.map(label))
    page.render()
    page.tap(...soldOut.map(label), ...capped.map(label))
    expect(page.onAdd).not.toHaveBeenCalled()
    expect(page.onBuy).not.toHaveBeenCalled()
    expect(page.quantity().p?.value).toBe('1')
  })

  it.each([
    [-1, 1],
    [0, 1],
    [2.5, 1],
    [Number.MAX_SAFE_INTEGER + 1, 1],
    [4, 3],
  ])('requires owner acceptance before replacing invalid quantity %s with %i', (quantity, corrected) => {
    const page = detail()
    page.render({ inCart: 2, quantity })
    expect(page.content()).toContain(`购买数量 ${quantity} 无效`)
    expect(page.part('quantity')).toBeUndefined()
    expect(page.actions().map(button => button.p?.disabled)).toEqual([true, true])
    expect(page.onQuantityChange).not.toHaveBeenCalled()
    const correct = label(page.part('correct'))
    page.tap(...page.actions().map(label), correct, ...page.actions().map(label))
    expect(page.onQuantityChange).toHaveBeenCalledExactlyOnceWith(corrected)
    expect(page.onAdd).not.toHaveBeenCalled()
    expect(page.onBuy).not.toHaveBeenCalled()
    page.render({ inCart: 2, quantity: corrected })
    expect(page.quantity().p?.value).toBe(String(corrected))
    page.tap(correct, ...page.actions().map(label))
    expect(page.onQuantityChange).toHaveBeenCalledOnce()
    for (const handler of [page.onAdd, page.onBuy]) {
      expect(handler).toHaveBeenCalledExactlyOnceWith({ product: page.product, quantity: corrected })
    }
  })

  it('does not reuse an obsolete or locked correction after the remaining stock changes', () => {
    const page = detail()
    page.render({ quantity: 6 })
    const previous = label(page.part('correct'))
    page.render({ quantity: 6, inCart: 2 })
    page.tap(previous)
    page.render({ quantity: 6, inCart: 2, busy: true })
    const blocked = label(page.part('correct'))
    page.tap(blocked)
    page.render({ quantity: 6, inCart: 2 })
    page.tap(blocked, label(page.part('correct')))
    expect(page.onQuantityChange).toHaveBeenCalledExactlyOnceWith(3)
  })

  it('hides ungranted routes, keeps a read-only quantity and never redirects a removed action', () => {
    const page = detail()
    page.render({ onCart: undefined, onBack: undefined, onQuantityChange: undefined, onAdd: undefined, buyText: '加入并查看' })
    expect(page.cart()).toBeUndefined()
    expect(page.part('back')).toBeUndefined()
    expect(page.quantity().p?.disabled).toBe(true)
    expect(page.quantity('plus').p?.disabled).toBe(true)
    expect(page.actions().map(text)).toEqual(['加入并查看'])
    const buy = label(page.actions()[0])
    page.tap(buy)
    page.render({ onBuy: undefined })
    expect(page.actions()).toHaveLength(1)
    const add = label(page.actions()[0])
    page.tap(buy, add)
    page.render({ onAdd: undefined, onBuy: undefined })
    expect(page.actions()).toEqual([])
    page.tap(buy, add)
    expect(page.onBuy).toHaveBeenCalledExactlyOnceWith({ product: page.product, quantity: 1 })
    expect(page.onAdd).toHaveBeenCalledExactlyOnceWith({ product: page.product, quantity: 1 })
  })

  it.each([
    { stock: 4 },
    { price: 607 },
    { id: 'coffee' },
    { name: '新茶' },
    { image: '/new.png' },
  ])('retires queued purchase labels after a product change %j', (change) => {
    const page = detail()
    page.render()
    const previous = page.actions().map(label)
    const product = { ...page.product, ...change }
    page.render({ product })
    page.tap(...previous, ...page.actions().map(label))
    for (const handler of [page.onAdd, page.onBuy]) {
      expect(handler).toHaveBeenCalledExactlyOnceWith({ product, quantity: 1 })
    }
  })

  it('retires queued purchase labels even when the new quantity and remaining stock still permit checkout', () => {
    const page = detail()
    page.render()
    const single = page.actions().map(label)
    page.render({ quantity: 2 })
    page.tap(...single)
    const pair = page.actions().map(label)
    page.render({ quantity: 2, inCart: 1 })
    page.tap(...pair, ...page.actions().map(label))
    for (const handler of [page.onAdd, page.onBuy]) {
      expect(handler).toHaveBeenCalledExactlyOnceWith({ product: page.product, quantity: 2 })
    }
  })

  it('honors pending cart taps independently of quantity edits and purchase locks', () => {
    const page = detail()
    page.render()
    const cart = label(page.cart())
    const single = label(page.actions()[0])
    page.render({ quantity: 2 })
    page.tap(cart, single)
    const pair = label(page.actions()[1])
    page.render({ quantity: 2, busy: true })
    page.tap(cart, pair)
    expect(page.onCart).toHaveBeenCalledTimes(2)
    expect(page.onAdd).not.toHaveBeenCalled()
    expect(page.onBuy).not.toHaveBeenCalled()
    page.render({ onCart: undefined })
    page.render()
    page.tap(cart)
    expect(page.onCart).toHaveBeenCalledTimes(2)
  })

  it.each(['busy', 'disabled', 'loading'] as const)('locks edits and purchases across %s but leaves back and cart available', (lock) => {
    const page = detail()
    page.render()
    const before = page.actions().map(label)
    const field = page.quantity()
    page.render({ [lock]: true })
    const blocked = page.actions().map(label)
    expect(page.actions().map(button => button.p?.disabled)).toEqual([true, true])
    expect(page.quantity().p?.disabled).toBe(true)
    page.tap(...before, ...blocked, page.quantity('plus'), label(page.part('back')), label(page.cart()))
    page.input(page.quantity(), '3')
    expect(page.onBack).toHaveBeenCalledExactlyOnceWith()
    expect(page.onCart).toHaveBeenCalledExactlyOnceWith()
    page.render()
    page.input(field, '2')
    page.tap(...before, ...blocked)
    expect(page.onQuantityChange).not.toHaveBeenCalled()
    expect(page.onAdd).not.toHaveBeenCalled()
    expect(page.onBuy).not.toHaveBeenCalled()
    page.tap(...page.actions().map(label))
    expect(page.onAdd).toHaveBeenCalledOnce()
    expect(page.onBuy).toHaveBeenCalledOnce()
  })

  it.each([
    { id: '  ' },
    { stock: -1 },
    { stock: 2.5 },
    { stock: Number.MAX_SAFE_INTEGER + 1 },
    { price: -1 },
    { price: 1.5 },
    { price: Number.MAX_SAFE_INTEGER + 1 },
    { linePrice: -1 },
    { linePrice: Number.MAX_SAFE_INTEGER + 1 },
  ])('rejects malformed product data %j', (change) => {
    const page = detail()
    expect(() => act(() => page.render({ product: { ...page.product, ...change } }))).toThrow(/RetailProductDetail requires/)
  })
})
