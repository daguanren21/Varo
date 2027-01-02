// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VButton, VFavorite, VPrice, VProductCard, VTag } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

describe('WeChat React product card', () => {
  it('keeps the original price and cart control outside the product tap region', () => {
    const open = vi.fn()
    const add = vi.fn()
    const page = mount(
      <VProductCard
        title="Day pack"
        tag={<VTag>Sale</VTag>}
        description="12 L"
        cents={1299}
        symbol="$"
        priceTag={<VPrice price="24.9" symbol="$" line />}
        extra={<VButton onClick={add}>Add</VButton>}
        onClick={open}
      />,
    )
    const [summary, offer, extra] = page.nodes()[0].cn!
    expect(text(summary)).toBe('Day packSale12 L')
    expect(text(offer)).toBe('$12.99$24.90')
    page.dispatch(offer.cn![1])
    page.dispatch(extra.cn![0].cn![0])
    expect(add).toHaveBeenCalledOnce()
    expect(open).not.toHaveBeenCalled()
    page.dispatch(summary.cn![0].cn![0])
    expect(open).toHaveBeenCalledOnce()
  })

  it('retires old detail taps across a permission change without resetting the favorite action', () => {
    const view = vi.fn()
    const render = (allowed: boolean) => (
      <VProductCard title="Map" onClick={allowed ? view : undefined} extra={<VFavorite />} />
    )
    const page = mount(render(true))
    const summary = () => page.nodes()[0].cn![0]
    const favorite = () => page.nodes()[0].cn![1].cn![0]
    const original = summary()
    page.dispatch(favorite())
    expect(view).not.toHaveBeenCalled()
    page.root.render(render(false))
    const blocked = summary()
    page.root.render(render(true))
    page.dispatch(original)
    page.dispatch(blocked)
    expect(view).not.toHaveBeenCalled()
    expect(text(favorite())).toBe('已收藏')
    page.dispatch(summary())
    expect(view).toHaveBeenCalledOnce()
  })

  it('keeps a failed thumbnail selectable and replaces it when a different product is rendered', () => {
    const open = vi.fn()
    const page = mount(<VProductCard title="Cable" src="/broken.png" onClick={open} />)
    const image = () => page.nodes()[0].cn![0].cn![0]
    page.dispatch(image().cn![0], 'error')
    expect(text(image())).toBe('暂无图片')
    page.dispatch(image())
    expect(open).toHaveBeenCalledOnce()
    page.root.render(<VProductCard title="Map" src="/map.png" />)
    expect(image().cn![0].p?.value).toMatchObject({ src: '/map.png', mode: 'aspectFill', alt: 'Map' })
    page.dispatch(image().cn![0])
    expect(open).toHaveBeenCalledOnce()
  })

  it('distinguishes free products from unpriced ones and rejects competing units', () => {
    const page = mount(<VProductCard title="Map" cents={0} symbol="" priceTag="Free" />)
    expect(text(page.nodes()[0])).toBe('Map0.00Free')
    page.root.render(<VProductCard title="Map" price="999.995" thousands />)
    expect(text(page.nodes()[0])).toBe('Map¥1,000.00')
    page.root.render(<VProductCard title="Map" />)
    expect(text(page.nodes()[0])).toBe('Map')
    // @ts-expect-error Price and cents cannot describe the same purchase.
    expect(() => act(() => { mount(<VProductCard title="Map" price={0} cents={0} />) })).toThrow(/exactly one/)
  })
})
