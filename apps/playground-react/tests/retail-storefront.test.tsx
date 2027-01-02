// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { RetailCategoryOption, RetailCategoryProps } from '../src/components/blocks/retail-category'
import type { RetailHomeProps } from '../src/components/blocks/retail-home'
import { createReactMiniProgramRoot, Text, View } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { RetailCategory } from '../src/components/blocks/retail-category'
import { RetailHome } from '../src/components/blocks/retail-home'
import { normalizeRetailProduct } from '../src/lib/retail'

const categories: readonly RetailCategoryOption[] = [
  { id: 'drinks', label: '饮品' },
  { id: 'food', label: '食品' },
  { id: 'gear', label: '装备', disabled: true },
  { id: 'other', label: '其他' },
]
const tea = normalizeRetailProduct({ id: 'tea', category: 'drinks', name: '冷泡茶', price: 605, stock: 4, image: '/tea.png', tags: ['无糖'] })
const nuts = normalizeRetailProduct({ id: 'nuts', category: 'food', name: '坚果', price: 0, stock: 2 })
const map = normalizeRetailProduct({ id: 'map', category: 'gear', name: '地图', price: 500, stock: 0 })
const products = [tea, nuts, map]
const error = '库存更新失败'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function storefront() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const events = {
    onView: vi.fn(),
    onAddToCart: vi.fn(),
    onRetry: vi.fn(),
    onActiveIdsChange: vi.fn<(ids: string[]) => void>(),
  }
  const search = { onCart: vi.fn(), onKeywordChange: vi.fn(), onSearch: vi.fn() }
  function category(props: Partial<RetailCategoryProps> = {}) {
    root.render(<View onTap={parent}><RetailCategory products={products} categories={categories} {...events} {...props} /></View>)
  }
  function home(props: Partial<RetailHomeProps> = {}) {
    root.render(<View onTap={parent}><RetailHome products={products} categories={categories} {...events} {...search} {...props} /></View>)
  }
  const block = () => root.getSnapshot().cn[0].cn![0]
  function parts(name: string) {
    const matches: SerializedHostNode[] = []
    function visit(node: SerializedHostNode) {
      if (node.cl?.split(' ').includes(`varo-${name}`)) { matches.push(node) }
      else { node.cn?.forEach(visit) }
    }
    visit(block())
    return matches
  }
  const part = (name: string, index = 0) => parts(name)[index]
  const option = (index: number) => part('retail-category__option', index)
  const names = () => parts('product-card__title').map(text)
  const productActions = () => [...parts('product-card__summary'), ...parts('product-list-item__cart')]
  function dispatch(node: SerializedHostNode, type: string, value?: string) {
    root.dispatchEvent({ type, currentTarget: { dataset: { sid: node.sid } }, detail: { value } })
  }
  function tap(...targets: SerializedHostNode[]) {
    for (const node of targets) { dispatch(node, 'tap') }
  }
  return { category, home, block, parts, part, option, names, productActions, dispatch, tap, parent, ...events, ...search }
}

describe('installed WeChat React retail category', () => {
  it('proposes toggles and reset against the last accepted selection, never the previous proposal', () => {
    const page = storefront()
    const { option, tap, names, onActiveIdsChange } = page
    page.category()
    expect(page.block().cl?.split(' ')).toContain('varo-retail-category')
    expect(names()).toEqual([tea.name, nuts.name, map.name])
    expect(option(2).p?.disabled).toBe(true)
    tap(option(2), option(0), option(1))
    expect(onActiveIdsChange.mock.calls).toEqual([[['drinks']], [['food']]])
    expect(option(0).cl).toContain('varo-checked-false')
    page.category({ activeIds: onActiveIdsChange.mock.calls[0][0] })
    expect(names()).toEqual([tea.name])
    tap(option(1), page.part('retail-category__clear'))
    expect(onActiveIdsChange.mock.calls.slice(2)).toEqual([[['drinks', 'food']], [[]]])
    expect(option(0).cl).toContain('varo-checked-true')
    expect(names()).toEqual([tea.name])
    page.category({ activeIds: onActiveIdsChange.mock.calls[2][0] })
    expect(names()).toEqual([tea.name, nuts.name])
    tap(option(0))
    expect(onActiveIdsChange).toHaveBeenLastCalledWith(['food'])
    page.category({ activeIds: [] })
    expect(names()).toEqual([tea.name, nuts.name, map.name])
    expect(page.parent).not.toHaveBeenCalled()
  })

  it('keeps an empty match empty, including its count and owner action', () => {
    const page = storefront()
    page.category({
      activeIds: ['other'],
      emptyText: '没有其他补给',
      emptyAction: <Text>更换行程</Text>,
      renderToolbar: count => <Text>{`可选 ${count} 件`}</Text>,
    })
    expect(page.productActions()).toEqual([])
    for (const value of ['没有其他补给', '更换行程', '可选 0 件']) { expect(text(page.block())).toContain(value) }
    expect(depth(page.block())).toBeLessThanOrEqual(8)
  })

  it('shows prices in cents, allows free items and blocks only adding when sold out', () => {
    const page = storefront()
    page.category({ categories: undefined })
    expect(page.parts('price').map(text)).toEqual(['¥6.05', '¥0.00', '¥5.00'])
    page.tap(...page.productActions(), page.block())
    expect(page.onView.mock.calls).toEqual([['tea'], ['nuts'], ['map']])
    expect(page.onAddToCart.mock.calls).toEqual([['tea'], ['nuts']])
    expect(page.parent).not.toHaveBeenCalled()
  })

  it('grants viewing and adding independently per product and requires a literal true', () => {
    const page = storefront()
    page.category({ canView: id => id === 'tea', canAddToCart: id => id === 'nuts' })
    page.tap(...page.productActions())
    // @ts-expect-error Truthy values from untyped providers do not grant either action.
    page.category({ canView: () => 'yes', canAddToCart: () => 1 })
    page.tap(...page.productActions())
    expect(page.onView).toHaveBeenCalledExactlyOnceWith('tea')
    expect(page.onAddToCart).toHaveBeenCalledExactlyOnceWith('nuts')
    expect(page.parent).not.toHaveBeenCalled()
  })

  it('locks only the busy product', () => {
    const page = storefront()
    page.category({ busyId: tea.id })
    page.tap(...page.productActions())
    expect(page.onView.mock.calls).toEqual([['nuts'], ['map']])
    expect(page.onAddToCart).toHaveBeenCalledExactlyOnceWith('nuts')
  })

  it.each([
    { reason: 'filtered out', props: { activeIds: ['food'] } },
    { reason: 'busy', props: { busyId: tea.id } },
    { reason: 'revoked grants', props: { canView: () => false, canAddToCart: () => false } },
    { reason: 'absent handlers', props: { onView: undefined, onAddToCart: undefined } },
  ])('retires both product routes across $reason and restoration', ({ props }) => {
    const page = storefront()
    const selected = { activeIds: ['drinks'] }
    page.category(selected)
    const before = page.productActions()
    page.category({ ...selected, ...props })
    const changed = page.productActions()
    page.tap(...before)
    page.category(selected)
    page.tap(...before, ...changed)
    expect(page.onView).not.toHaveBeenCalled()
    expect(page.onAddToCart).not.toHaveBeenCalled()
    page.tap(...page.productActions())
    expect(page.onView).toHaveBeenCalledExactlyOnceWith('tea')
    expect(page.onAddToCart).toHaveBeenCalledExactlyOnceWith('tea')
  })

  it.each([{ price: 606 }, { stock: 3 }])('discards queued taps after an available offer changes %j', (change) => {
    const page = storefront()
    page.category({ products: [tea] })
    const before = page.productActions()
    page.category({ products: [{ ...tea, ...change }] })
    page.tap(...before)
    expect(page.onView).not.toHaveBeenCalled()
    expect(page.onAddToCart).not.toHaveBeenCalled()
    page.tap(...page.productActions())
    expect(page.onView).toHaveBeenCalledExactlyOnceWith('tea')
    expect(page.onAddToCart).toHaveBeenCalledExactlyOnceWith('tea')
  })

  it('keeps details and explicit retry available on error without authorizing cart changes', () => {
    const page = storefront()
    page.category()
    const add = page.part('product-list-item__cart')
    page.category({ error })
    const retry = page.part('retail-category__retry')
    page.tap(add, ...page.parts('product-list-item__cart'), page.part('product-card__summary'))
    expect(page.onView).toHaveBeenCalledExactlyOnceWith('tea')
    expect(page.onRetry).not.toHaveBeenCalled()
    page.tap(retry)
    expect(text(page.block())).toContain(error)
    page.category()
    page.tap(retry, add)
    expect(page.onRetry).toHaveBeenCalledExactlyOnceWith()
    expect(page.onAddToCart).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
  })

  it.each([
    { categories: [categories[0], categories[0]] },
    { categories: [{ id: ' ', label: '饮品' }] },
    { categories: [{ id: 'drinks', label: '\t' }] },
    { activeIds: ['food', 'food'] },
    { activeIds: ['unknown'] },
    { products: [tea, tea] },
    { products: [{ ...tea, id: ' ' }] },
    { products: [{ ...tea, name: '\t' }] },
    ...[-1, 0.5, Number.MAX_SAFE_INTEGER + 1, Number.NaN].flatMap(value => [
      { products: [{ ...tea, price: value }] },
      { products: [{ ...tea, stock: value }] },
    ]),
  ])('rejects ambiguous selections and invalid product data %j', (props) => {
    const page = storefront()
    expect(() => act(() => page.category(props))).toThrow(/RetailCategory/)
  })
})

describe('installed WeChat React retail home', () => {
  it('composes owner slots and all products within the dynamic template depth', () => {
    const page = storefront()
    const items = Array.from({ length: 12 }, (_, index) => ({ ...tea, id: `id-${index}`, name: `茶 ${index}` }))
    page.home({
      products: items,
      activeIds: ['drinks'],
      title: <Text>旅行补给</Text>,
      banner: '/travel.png',
      bannerAlt: '山间小径',
      renderToolbar: count => (
        <Text>
          结果：
          {count}
        </Text>
      ),
      renderAction: id => <Text>{`收藏 ${id}`}</Text>,
      cartCount: 100,
    })
    expect(depth(page.block())).toBeLessThanOrEqual(8)
    expect(page.names()).toEqual(items.map(item => item.name))
    for (const value of ['旅行补给', '结果：12', '收藏 id-11']) { expect(text(page.block())).toContain(value) }
    expect(page.parts('image__img').map(node => node.p?.value)).toContainEqual(expect.objectContaining({ src: '/travel.png', alt: '山间小径' }))
    expect(text(page.part('retail-home__cart'))).toContain('99+')
    page.tap(page.part('retail-home__cart'), page.option(1), page.part('product-card__title', 11), page.part('product-list-item__cart', 11))
    expect(page.onCart).toHaveBeenCalledExactlyOnceWith()
    expect(page.onActiveIdsChange).toHaveBeenCalledExactlyOnceWith(['drinks', 'food'])
    expect(page.onView).toHaveBeenCalledExactlyOnceWith('id-11')
    expect(page.onAddToCart).toHaveBeenCalledExactlyOnceWith('id-11')
    expect(page.parent).not.toHaveBeenCalled()
  })

  it('emits raw controlled drafts and clear, but submits only the trimmed accepted keyword', () => {
    const page = storefront()
    const draft = '  新茶  '
    page.home({ keyword: '  原味  ', placeholder: '搜索补给' })
    expect(page.part('retail-home__search')).toBeDefined()
    const input = page.part('input__control')
    expect(input.p?.value).toMatchObject({ placeholder: '搜索补给', confirmType: 'search' })
    page.dispatch(input, 'input', draft)
    expect(page.onKeywordChange).toHaveBeenCalledExactlyOnceWith(draft)
    expect(page.part('input__control').p?.value).toMatchObject({ text: '  原味  ' })
    expect(page.onSearch).not.toHaveBeenCalled()
    page.dispatch(input, 'confirm', draft)
    page.tap(page.part('searchbar__action'))
    expect(page.onSearch.mock.calls).toEqual([['原味'], ['原味']])
    page.home({ keyword: draft })
    page.tap(page.part('searchbar__clear'))
    expect(page.onKeywordChange.mock.calls).toEqual([[draft], ['']])
    expect(page.onSearch).toHaveBeenCalledTimes(2)
    expect(page.part('input__control').p?.value).toMatchObject({ text: draft })
    page.dispatch(page.part('input__control'), 'confirm', '')
    page.home({ keyword: '' })
    expect(page.part('input__control').p?.value).toMatchObject({ text: '' })
    page.tap(page.part('searchbar__action'))
    expect(page.onSearch.mock.calls).toEqual([['原味'], ['原味'], ['新茶'], ['']])
    expect(page.names()).toEqual([tea.name, nuts.name, map.name])
    expect(page.parent).not.toHaveBeenCalled()
  })

  it('keeps a focused input stable when opening suggestions and retires the slot when search locks or disappears', () => {
    const page = storefront()
    const onSearchFocus = vi.fn()
    const pick = vi.fn()
    const searchPanel = <View className="varo-choices" onTap={pick}>找茶</View>
    page.home({ onSearchFocus })
    const input = page.part('input__control')
    page.dispatch(input, 'focus')
    expect(onSearchFocus).toHaveBeenCalledExactlyOnceWith()
    page.home({ onSearchFocus, searchPanel })
    expect(page.part('input__control').sid).toBe(input.sid)
    expect(text(page.part('choices'))).toBe('找茶')
    page.dispatch(input, 'blur')
    page.tap(page.part('choices'))
    expect(pick).toHaveBeenCalledOnce()
    expect(page.onSearch).not.toHaveBeenCalled()
    for (const state of [{ disabled: true }, { loading: true }, { onSearch: undefined }]) {
      const old = page.part('choices')
      page.home({ searchPanel, ...state })
      expect(page.parts('choices')).toEqual([])
      page.home({ searchPanel })
      page.tap(old)
    }
    expect(pick).toHaveBeenCalledOnce()
    expect(page.parent).not.toHaveBeenCalled()
  })

  it('keeps uncontrolled editing separate from applied results and lets an empty cart open', () => {
    const page = storefront()
    page.home({ onKeywordChange: undefined, cartCount: 0 })
    page.dispatch(page.part('input__control'), 'input', ' 坚果 ')
    page.tap(page.part('searchbar__action'), page.part('searchbar__clear'), page.part('retail-home__cart'))
    expect(page.onSearch).toHaveBeenCalledExactlyOnceWith('坚果')
    expect(page.onCart).toHaveBeenCalledExactlyOnceWith()
    expect(page.names()).toEqual([tea.name, nuts.name, map.name])
    page.dispatch(page.part('input__control'), 'confirm', '坚果')
    expect(page.onSearch.mock.calls).toEqual([['坚果'], ['']])
  })

  it('preserves an uncontrolled draft but not queued search events across a lock', () => {
    const page = storefront()
    page.home()
    page.dispatch(page.part('input__control'), 'input', '  随行杯  ')
    const field = page.part('input__control')
    const search = page.part('searchbar__action')
    const clear = page.part('searchbar__clear')
    page.home({ disabled: true })
    page.home()
    page.dispatch(field, 'input', '过期输入')
    page.dispatch(field, 'confirm', '过期输入')
    page.tap(search, clear)
    expect(page.onKeywordChange.mock.calls).toEqual([['  随行杯  ']])
    expect(page.onSearch).not.toHaveBeenCalled()
    expect(page.part('input__control').p?.value).toMatchObject({ text: '  随行杯  ' })
    page.tap(page.part('searchbar__action'))
    expect(page.onSearch).toHaveBeenCalledExactlyOnceWith('随行杯')
  })

  it('does not redirect taps to absent handlers or replay them when handlers return', () => {
    const page = storefront()
    const props = { activeIds: ['food'], cartCount: 99, error }
    page.home(props)
    expect(text(page.part('retail-home__cart')).match(/\d+\+?/g)).toEqual(['99'])
    const before = [page.option(0), page.part('retail-category__clear'), page.part('retail-category__retry'), page.part('retail-home__cart'), page.part('searchbar__action')]
    page.home({ ...props, onActiveIdsChange: undefined, onRetry: undefined, onCart: undefined, onSearch: undefined })
    const inactive = [...page.parts('retail-category__option'), ...page.parts('retail-category__clear'), ...page.parts('retail-category__retry'), ...page.parts('retail-home__cart'), ...page.parts('searchbar__action')]
    page.tap(...before, ...inactive)
    page.home(props)
    page.tap(...before, ...inactive)
    for (const handler of [page.onActiveIdsChange, page.onRetry, page.onCart, page.onSearch, page.parent]) {
      expect(handler).not.toHaveBeenCalled()
    }
  })

  it.each(['disabled', 'loading'] as const)('locks all built-ins including retry while %s', (lock) => {
    const page = storefront()
    const props = { keyword: '茶', activeIds: ['drinks'] }
    page.home(props)
    const before = page.productActions()
    page.home({ ...props, [lock]: true })
    const locked = page.productActions()
    page.tap(...before, ...locked, ...page.parts('retail-home__cart'), ...page.parts('retail-category__option'), ...page.parts('retail-category__clear'), ...page.parts('searchbar__clear'), ...page.parts('searchbar__action'))
    for (const node of page.parts('input__control')) {
      page.dispatch(node, 'input', '新茶')
      page.dispatch(node, 'confirm', '新茶')
    }
    page.home({ ...props, [lock]: true, error })
    page.tap(...page.parts('retail-category__retry'))
    page.home(props)
    page.tap(...before, ...locked)
    for (const handler of [page.onActiveIdsChange, page.onView, page.onAddToCart, page.onCart, page.onRetry, page.onKeywordChange, page.onSearch, page.parent]) {
      expect(handler).not.toHaveBeenCalled()
    }
  })

  it.each([-1, 0.1, Infinity, Number.MAX_SAFE_INTEGER + 1])('rejects invalid cart count %s', (cartCount) => {
    const page = storefront()
    expect(() => act(() => page.home({ cartCount }))).toThrow(/RetailHome/)
  })
})
