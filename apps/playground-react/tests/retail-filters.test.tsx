// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { RetailFiltersProps } from '../src/components/blocks/retail-filters'
import type { RetailFilterValue } from '../src/components/blocks/retail-filters.types'
import { createReactMiniProgramRoot } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { RetailFilters } from '../src/components/blocks/retail-filters'

const sorts = [{ value: 'recommended', label: '推荐' }, { value: 'price-asc', label: '价格升序' }] as const
const categories = [{ id: 'water', label: '饮水' }, { id: 'nuts', label: '坚果' }]
const grants = { canApply: true, canReset: true }

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function filters() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const draft: RetailFilterValue = { sort: 'recommended', categories: ['water'], minPrice: 0, maxPrice: 800, availability: 'all' }
  const onDraftChange = vi.fn<(next: RetailFilterValue) => void>()
  const onApply = vi.fn<(next: RetailFilterValue) => void>()
  const onReset = vi.fn()
  const onCancel = vi.fn()
  function render(props: Partial<RetailFiltersProps> = {}) {
    root.render(
      <RetailFilters
        open
        draft={draft}
        sorts={sorts}
        categories={categories}
        priceLimit={1000}
        onDraftChange={onDraftChange}
        onApply={onApply}
        onReset={onReset}
        onCancel={onCancel}
        {...props}
      />,
    )
  }
  const nodes = () => root.getSnapshot().cn
  function parts(name: string) {
    const target = name === 'overlay' ? 'varo-drawer__overlay' : `varo-retail-filters__${name}`
    const matches: SerializedHostNode[] = []
    function visit(node: SerializedHostNode) {
      if (node.cl?.split(' ').includes(target)) { matches.push(node) }
      else { node.cn?.forEach(visit) }
    }
    nodes().forEach(visit)
    return matches
  }
  const part = (name: string, index = 0) => parts(name)[index]
  const price = (bound: 'min' | 'max', control = 'input') => part(bound).cn!.find(node => node.cl?.split(' ').includes(`varo-input-number__${control}`))!
  const actions = () => [part('sort', 1), part('category', 1), part('availability', 1), price('min', 'plus'), price('max'), part('apply'), part('reset')]
  function dispatchInput(node: SerializedHostNode, value: string) {
    root.dispatchEvent({ type: 'input', currentTarget: { dataset: { sid: node.sid } }, detail: { value } })
  }
  function dispatch(...targets: SerializedHostNode[]) {
    for (const node of targets) {
      if (node.nn === 'input') { dispatchInput(node, '700') }
      else { root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid: node.sid } }, detail: {} }) }
    }
  }
  return { render, nodes, parts, part, price, actions, dispatch, dispatchInput, draft, onDraftChange, onApply, onReset, onCancel }
}

describe('installed WeChat React retail filters', () => {
  it('proposes independent edits without accumulating any until the owner replaces the draft', () => {
    const page = filters()
    const { draft, part, price, dispatch } = page
    page.render()
    expect(depth(page.nodes()[0])).toBeLessThanOrEqual(4)
    dispatch(part('sort'), part('availability'))
    dispatch(part('sort', 1), part('category', 1), price('min', 'plus'), price('max'), part('availability', 1))
    expect(page.onDraftChange.mock.calls).toEqual([
      [{ ...draft, sort: 'price-asc' }],
      [{ ...draft, categories: ['water', 'nuts'] }],
      [{ ...draft, minPrice: 100 }],
      [{ ...draft, maxPrice: 700 }],
      [{ ...draft, availability: 'in-stock' }],
    ])
    for (const [next] of page.onDraftChange.mock.calls) { expect(next.categories).not.toBe(draft.categories) }
    expect(part('sort').cl).toContain('varo-checked-true')
    expect(part('category', 1).cl).toContain('varo-checked-false')
    expect(part('availability').cl).toContain('varo-checked-true')
    expect(price('min').p?.value).toBe('0')
    expect(price('max').p?.value).toBe('800')
    page.render({ draft: page.onDraftChange.mock.calls[1][0] })
    dispatch(part('category'))
    expect(page.onDraftChange).toHaveBeenLastCalledWith({ ...draft, categories: ['nuts'] })
    expect(page.onApply).not.toHaveBeenCalled()
  })

  it('retires Apply for the previous valid draft and keeps the rejected selection open for retry', () => {
    const page = filters()
    page.render(grants)
    const previous = page.part('apply')
    page.dispatch(page.part('availability', 1))
    const draft = page.onDraftChange.mock.calls[0][0]
    page.render({ ...grants, draft })
    page.dispatch(previous, previous.cn![0])
    expect(page.onApply).not.toHaveBeenCalled()
    page.dispatch(page.part('apply').cn![0])
    expect(page.onApply).toHaveBeenCalledExactlyOnceWith(draft)
    const submitted = page.onApply.mock.calls[0][0]
    expect(submitted).not.toBe(draft)
    submitted.categories.pop()
    page.render({ ...grants, draft, error: '库存已变更，请重试' })
    expect(text(page.nodes()[0])).toContain('库存已变更，请重试')
    expect(depth(page.nodes()[0])).toBeLessThanOrEqual(4)
    expect(page.part('availability', 1).cl).toContain('varo-checked-true')
    expect(page.part('category').cl).toContain('varo-checked-true')
    page.dispatch(page.part('apply'))
    expect(page.onApply).toHaveBeenNthCalledWith(2, { ...page.draft, availability: 'in-stock' })
    expect(page.onCancel).not.toHaveBeenCalled()
  })

  it('requires separate grants and never treats a reset request as an accepted edit', () => {
    const page = filters()
    page.render()
    const denied = [page.part('apply'), page.part('reset')]
    page.dispatch(...denied)
    page.render({ canReset: true })
    page.dispatch(...denied, page.part('apply'), page.part('reset'))
    expect(page.onReset).toHaveBeenCalledExactlyOnceWith()
    expect(page.onApply).not.toHaveBeenCalled()
    expect(page.part('category').cl).toContain('varo-checked-true')
    page.render({ canApply: true })
    page.dispatch(...denied, page.part('reset'), page.part('apply'))
    expect(page.onApply).toHaveBeenCalledExactlyOnceWith(page.draft)
    expect(page.onReset).toHaveBeenCalledTimes(1)
    expect(page.onDraftChange).not.toHaveBeenCalled()
  })

  it.each([
    { priceLimit: Number.MAX_SAFE_INTEGER + 1 },
    { priceLimit: -1 },
    { categories: [categories[0], categories[0]] },
    { categories: [{ id: ' ', label: 'Missing' }] },
    { sorts: [sorts[0], sorts[0]] },
  ])('rejects invalid configuration %j before exposing ambiguous actions', (props) => {
    const page = filters()
    expect(() => act(() => page.render(props))).toThrow(/RetailFilters requires/)
  })

  it('blocks invalid cents and unavailable or ambiguous selections while allowing reset', () => {
    const page = filters()
    const { draft } = page
    const invalid: Partial<RetailFiltersProps>[] = [
      { draft: { ...draft, minPrice: 900 } },
      { draft: { ...draft, minPrice: -1 } },
      { draft: { ...draft, maxPrice: 10.5 } },
      { priceLimit: 799 },
      { draft: { ...draft, maxPrice: Number.NaN } },
      { sorts: [sorts[1]] },
      { sorts: [{ ...sorts[0], disabled: true }] },
      { categories: [categories[1]] },
      { categories: [{ ...categories[0], disabled: true }] },
      { draft: { ...draft, categories: ['water', 'water'] } },
    ]
    for (const props of invalid) {
      page.render({ ...grants, ...props })
      expect(page.part('apply').p?.disabled).toBe(true)
      page.dispatch(page.part('apply'), page.part('reset'))
    }
    expect(page.onApply).not.toHaveBeenCalled()
    expect(page.onReset).toHaveBeenCalledTimes(invalid.length)
    expect(page.onDraftChange).not.toHaveBeenCalled()
  })

  it('does not silently repair duplicate categories when changing an unrelated field', () => {
    const page = filters()
    const draft = { ...page.draft, categories: ['water', 'water'] }
    page.render({ draft, ...grants })
    page.dispatch(page.part('sort', 1), page.price('min', 'plus'), page.part('availability', 1))
    for (const [next] of page.onDraftChange.mock.calls) { expect(next.categories).toEqual(draft.categories) }
    page.render({ draft: page.onDraftChange.mock.calls[0][0], ...grants })
    expect(page.part('apply').p?.disabled).toBe(true)
    page.dispatch(page.part('category'))
    expect(page.onDraftChange.mock.lastCall![0].categories).toEqual([])
  })

  it.each([0, 799])('shows the stale maximum and accepts the new %i cent ceiling without Reset', (priceLimit) => {
    const page = filters()
    page.render({ priceLimit, canApply: true })
    const input = page.price('max')
    expect(input.p?.value).toBe('800')
    expect(page.part('apply').p?.disabled).toBe(true)
    page.dispatch(page.price('max', 'minus'))
    expect(page.onDraftChange).toHaveBeenCalledExactlyOnceWith({ ...page.draft, maxPrice: priceLimit })
    page.dispatch(page.price('max', 'plus'))
    expect(page.onDraftChange).toHaveBeenCalledTimes(1)
    page.onDraftChange.mockClear()
    page.dispatchInput(input, String(priceLimit))
    const next = { ...page.draft, maxPrice: priceLimit }
    expect(page.onDraftChange).toHaveBeenCalledExactlyOnceWith(next)
    page.render({ draft: next, priceLimit, canApply: true })
    page.dispatch(page.part('apply'))
    expect(page.onApply).toHaveBeenCalledExactlyOnceWith(next)
  })

  it('keeps pending text edits but retires ineligible step taps when the ceiling changes', () => {
    const page = filters()
    page.render()
    const min = page.price('min')
    const max = page.price('max')
    const increase = page.price('max', 'plus')
    page.render({ priceLimit: 799 })
    page.dispatchInput(min, '223')
    page.dispatchInput(max, '799')
    page.dispatch(increase)
    page.render()
    page.dispatch(increase)
    expect(page.onDraftChange.mock.calls).toEqual([
      [{ ...page.draft, minPrice: 223 }],
      [{ ...page.draft, maxPrice: 799 }],
    ])
  })

  it('rejects queued steppers after a reset enables both controls', () => {
    const page = filters()
    page.render({ draft: { ...page.draft, maxPrice: 1000 }, canReset: true })
    const minus = page.price('min', 'minus')
    const plus = page.price('max', 'plus')
    page.dispatch(page.part('reset'))
    page.render({ draft: { ...page.draft, minPrice: 200 } })
    page.dispatch(minus, plus)
    expect(page.onDraftChange).not.toHaveBeenCalled()
    page.dispatch(page.price('min', 'minus'), page.price('max', 'plus'))
    expect(page.onDraftChange.mock.calls).toEqual([
      [{ ...page.draft, minPrice: 100 }],
      [{ ...page.draft, minPrice: 200, maxPrice: 900 }],
    ])
  })

  it('does not redirect old or disabled choice taps to replacements at the same position', () => {
    const page = filters()
    page.render()
    const old = [page.part('sort', 1), page.part('category', 1)]
    page.render({ sorts: [sorts[0], { ...sorts[1], disabled: true }], categories: [categories[0], { ...categories[1], disabled: true }] })
    const disabled = [page.part('sort', 1), page.part('category', 1)]
    page.dispatch(...old, ...disabled)
    page.render({ sorts: [sorts[0], { value: 'newest', label: '最新' }], categories: [categories[0], { id: 'tea', label: '茶' }] })
    page.dispatch(...old, ...disabled)
    expect(page.onDraftChange).not.toHaveBeenCalled()
    page.dispatch(page.part('sort', 1), page.part('category', 1))
    expect(page.onDraftChange.mock.calls).toEqual([[{ ...page.draft, sort: 'newest' }], [{ ...page.draft, categories: ['water', 'tea'] }]])
  })

  it.each(['busy', 'disabled', 'loading'] as const)('retires actions across %s but leaves both cancel routes controlled', (lock) => {
    const page = filters()
    page.render(grants)
    const before = page.actions()
    page.render({ ...grants, [lock]: true })
    const blocked = page.actions()
    for (const action of blocked) { expect(action.p?.disabled).toBe(true) }
    page.dispatch(...before, ...blocked)
    page.dispatch(page.part('overlay'))
    expect(page.onCancel).toHaveBeenCalledTimes(1)
    page.dispatch(page.part('cancel').cn![0])
    expect(page.onCancel).toHaveBeenCalledTimes(2)
    expect(depth(page.nodes()[0])).toBeLessThanOrEqual(4)
    page.render(grants)
    page.dispatch(...before, ...blocked)
    expect(page.onDraftChange).not.toHaveBeenCalled()
    expect(page.onApply).not.toHaveBeenCalled()
    expect(page.onReset).not.toHaveBeenCalled()
    page.dispatch(page.part('apply'))
    expect(page.onApply).toHaveBeenCalledExactlyOnceWith(page.draft)
    page.render({ open: false })
    expect(page.parts('overlay')).toEqual([])
  })

  it('keeps missing handlers inert even if queued events arrive after handlers are supplied', () => {
    const page = filters()
    page.render({ ...grants, onDraftChange: undefined, onApply: undefined, onReset: undefined })
    const inactive = page.actions()
    for (const action of inactive) { expect(action.p?.disabled).toBe(true) }
    page.dispatch(...inactive)
    page.render(grants)
    page.dispatch(...inactive)
    expect(page.onDraftChange).not.toHaveBeenCalled()
    expect(page.onApply).not.toHaveBeenCalled()
    expect(page.onReset).not.toHaveBeenCalled()
  })
})
