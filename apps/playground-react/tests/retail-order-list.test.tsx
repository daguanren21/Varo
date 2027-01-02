// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { RetailOrderAction, RetailOrderFilter, RetailOrderIntent, RetailOrderListProps } from '../src/components/blocks/retail-order-list'
import type { RetailOrderSummary } from '../src/lib/retail'
import { createReactMiniProgramRoot } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { RetailOrderList } from '../src/components/blocks/retail-order-list'
import { normalizeRetailProduct } from '../src/lib/retail'

const intents: { status: RetailOrderSummary['status'], action: RetailOrderAction, label: string }[] = [
  { status: 'pending-payment', action: 'pay', label: '立即付款' },
  { status: 'pending-delivery', action: 'track', label: '查看进度' },
  { status: 'pending-receipt', action: 'confirm-receipt', label: '确认收货' },
  { status: 'completed', action: 'rebuy', label: '再次购买' },
  { status: 'after-sale', action: 'after-sale', label: '查看售后' },
]
const granted = { canAct: () => true }

function order(id: string, status: RetailOrderSummary['status'] = 'pending-payment'): RetailOrderSummary {
  return {
    id,
    status,
    createdAt: '2026-03-18 09:30',
    itemCount: 2,
    total: 735,
    preview: normalizeRetailProduct({ id: `product-${id}`, name: `补给 ${id}`, image: '/tea.png', price: 300, tags: ['旅行'] }),
  }
}

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function list() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const handlers = {
    onAction: vi.fn<(intent: RetailOrderIntent) => void>(),
    onView: vi.fn<(order: RetailOrderSummary) => void>(),
    onStatusChange: vi.fn<(status: RetailOrderFilter) => void>(),
    onRetry: vi.fn(),
  }
  function render(orders: readonly RetailOrderSummary[], props: Omit<RetailOrderListProps, 'orders'> = {}) {
    root.render(<RetailOrderList orders={orders} {...handlers} {...props} />)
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
  const content = () => root.getSnapshot().cn.map(text).join('')
  const rows = () => parts('varo-order-card').map(text)
  const options = () => parts('varo-segmented__item')
  const retry = () => parts('varo-retail-order-list__retry')[0]
  const summary = (index = 0) => parts('varo-order-card__summary')[index]
  const detail = (index = 0) => parts('varo-order-card__detail')[index]
  const action = (index = 0) => parts('varo-order-card__action')[index]
  const routes = (index = 0) => [summary(index), detail(index), action(index)]
  function tap(...targets: SerializedHostNode[]) {
    for (const node of targets) {
      root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid: node.sid } }, detail: {} })
    }
  }
  return { render, parts, content, rows, options, retry, summary, detail, action, routes, tap, ...handlers }
}

describe('installed WeChat React retail order list', () => {
  it('requests the matching grant and emits the displayed intent for each status without opening details', () => {
    const page = list()
    const orders = intents.map(({ status }, index) => order(String(index), status))
    page.render(orders, {
      title: '出行订单',
      canAct: (row, action) => intents.some(entry => entry.status === row.status && entry.action === action),
    })
    expect(page.content()).toContain('出行订单')
    expect(page.rows()).toHaveLength(orders.length)
    for (const [index, { label, action }] of intents.entries()) {
      expect(text(page.action(index))).toBe(label)
      page.tap(page.action(index))
      expect(page.onAction).toHaveBeenNthCalledWith(index + 1, { order: orders[index], action })
    }
    expect(page.onAction).toHaveBeenCalledTimes(orders.length)
    expect(page.onView).not.toHaveBeenCalled()
  })

  it('keeps all six filter choices controlled, including a refused change and a return to all', () => {
    const page = list()
    const tea = order('茶')
    const water = order('水', 'completed')
    const orders = [tea, water]
    page.render(orders, granted)
    expect(page.parts('varo-retail-order-list__filter')).toHaveLength(1)
    expect(page.options()).toHaveLength(6)
    const oldTea = page.routes()
    page.tap(...page.options())
    expect(page.onStatusChange.mock.calls).toEqual(intents.map(({ status }) => [status]))
    expect(page.options()[0].cl).toContain('varo-active-true')
    expect(page.rows()).toHaveLength(2)
    page.render(orders, { ...granted, status: 'completed' })
    expect(page.options()[4].cl).toContain('varo-active-true')
    expect(page.rows()).toEqual([expect.stringContaining(water.preview.name)])
    page.tap(...oldTea, page.options()[0])
    expect(page.onStatusChange).toHaveBeenLastCalledWith('all')
    expect(page.rows()).toHaveLength(1)
    page.render(orders, { ...granted, status: 'all' })
    page.tap(...oldTea)
    expect(page.onView).not.toHaveBeenCalled()
    expect(page.onAction).not.toHaveBeenCalled()
    expect(page.rows()).toHaveLength(2)
  })

  it('keeps taps with their orders across a reorder rather than sending them to the same position', () => {
    const page = list()
    const tea = order('茶')
    const water = order('水')
    page.render([tea, water], granted)
    const payTea = page.action()
    const viewWater = page.detail(1)
    page.render([water, tea], granted)
    expect(page.rows()).toEqual([expect.stringContaining(water.preview.name), expect.stringContaining(tea.preview.name)])
    page.tap(payTea, viewWater)
    expect(page.onAction).toHaveBeenCalledExactlyOnceWith({ order: tea, action: 'pay' })
    expect(page.onView).toHaveBeenCalledExactlyOnceWith(water)
  })

  it('requires an explicit grant even with an action handler and keeps view permission independent', () => {
    const page = list()
    const tea = order('茶')
    const water = order('水')
    page.render([tea, water])
    const ungranted = page.action()
    expect(ungranted.p?.disabled).toBe(true)
    page.tap(ungranted, page.summary())
    expect(page.onView).toHaveBeenCalledExactlyOnceWith(tea)
    page.render([tea, water], { canAct: row => row.id === tea.id, canView: row => row.id === water.id })
    const denied = [page.summary(), page.detail(), page.action(1)]
    expect(page.detail().p?.disabled).toBe(true)
    expect(page.action(1).p?.disabled).toBe(true)
    page.tap(ungranted, ...denied, page.action(), page.detail(1))
    page.render([tea, water], granted)
    page.tap(...denied)
    expect(page.onView.mock.calls).toEqual([[tea], [water]])
    expect(page.onAction).toHaveBeenCalledExactlyOnceWith({ order: tea, action: 'pay' })
  })

  it('retires previously allowed routes across a permission revocation and restoration', () => {
    const page = list()
    const orders = [order('茶')]
    page.render(orders, granted)
    const before = page.routes()
    page.render(orders, { canAct: () => false, canView: () => false })
    page.tap(...before, ...page.routes())
    page.render(orders, granted)
    page.tap(...before)
    expect(page.onAction).not.toHaveBeenCalled()
    expect(page.onView).not.toHaveBeenCalled()
    page.tap(page.action(), page.detail())
    expect(page.onAction).toHaveBeenCalledOnce()
    expect(page.onView).toHaveBeenCalledOnce()
  })

  it('filters without exposing controls for missing callbacks and keeps the summary static', () => {
    const page = list()
    const orders = [order('茶'), order('水', 'completed')]
    page.render(orders, { ...granted, status: 'completed', onStatusChange: undefined, onAction: undefined, onView: undefined })
    expect(page.options()).toEqual([])
    expect(page.rows()).toEqual([expect.stringContaining('补给 水')])
    expect(page.detail()).toBeUndefined()
    expect(page.action()).toBeUndefined()
    const summary = page.summary()
    page.tap(summary)
    page.render(orders, { ...granted, status: 'completed' })
    page.tap(summary)
    expect(page.onView).not.toHaveBeenCalled()
    expect(page.onAction).not.toHaveBeenCalled()
  })

  it('isolates order, preview and tags from the owner and from every subsequent view and action', () => {
    const page = list()
    const tea = order('茶', 'completed')
    page.render([tea], granted)
    expect(page.rows()[0]).toContain('¥7.35')
    page.tap(...page.routes())
    expect(page.onView.mock.calls).toEqual([[tea], [tea]])
    expect(page.onAction).toHaveBeenCalledExactlyOnceWith({ order: tea, action: 'rebuy' })
    const view = page.onView.mock.calls[0][0]
    view.total = 0
    view.preview.price = 1
    view.preview.tags.push('赠品')
    const action = page.onAction.mock.calls[0][0].order
    expect(action).toEqual(order('茶', 'completed'))
    action.itemCount = 1
    action.preview.name = '新茶'
    action.preview.tags.pop()
    expect(tea).toEqual(order('茶', 'completed'))
    expect(page.onView.mock.calls[1][0]).toEqual(tea)
    page.tap(page.action(), page.detail())
    expect(page.onAction).toHaveBeenNthCalledWith(2, { order: tea, action: 'rebuy' })
    expect(page.onView).toHaveBeenNthCalledWith(3, tea)
  })

  const tea = order('茶')
  it.each([
    { change: 'identity', next: { ...tea, id: '新订单' } },
    { change: 'status', next: order('茶', 'pending-receipt') },
    { change: 'count', next: { ...tea, itemCount: 3 } },
    { change: 'total', next: { ...tea, total: 0 } },
    { change: 'preview', next: { ...tea, preview: { ...tea.preview, name: '新茶' } } },
  ])('never redirects a queued tap after an order changes $change', ({ next }) => {
    const page = list()
    page.render([tea], granted)
    const previous = page.routes()
    page.render([next], granted)
    page.tap(...previous)
    expect(page.onView).not.toHaveBeenCalled()
    expect(page.onAction).not.toHaveBeenCalled()
    page.tap(page.summary(), page.action())
    expect(page.onView).toHaveBeenCalledExactlyOnceWith(next)
    expect(page.onAction).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ order: next }))
  })

  it('locks only the busy order and retires its taps after release', () => {
    const page = list()
    const water = order('水', 'completed')
    const orders = [tea, water]
    page.render(orders, granted)
    const before = page.routes()
    page.render(orders, { ...granted, busyId: tea.id })
    const busy = page.routes()
    page.tap(...before, ...busy, page.summary(1), page.action(1), page.options()[1])
    page.render(orders, granted)
    page.tap(...before, ...busy)
    expect(page.onView).toHaveBeenCalledExactlyOnceWith(water)
    expect(page.onAction).toHaveBeenCalledExactlyOnceWith({ order: water, action: 'rebuy' })
    expect(page.onStatusChange).toHaveBeenCalledExactlyOnceWith('pending-payment')
  })

  it.each(['disabled', 'loading'] as const)('locks rows, filters and retry while %s', (lock) => {
    const page = list()
    page.render([tea], granted)
    const before = page.routes()
    page.render([tea], { ...granted, [lock]: true })
    const locked = page.routes().filter(Boolean)
    page.tap(...before, ...locked, ...page.options().slice(1))
    page.render([tea], { ...granted, [lock]: true, error: '订单刷新失败' })
    page.tap(...page.parts('varo-retail-order-list__retry'))
    page.render([tea], granted)
    page.tap(...before, ...locked)
    for (const handler of [page.onView, page.onAction, page.onStatusChange, page.onRetry]) {
      expect(handler).not.toHaveBeenCalled()
    }
  })

  it('preserves data, view and filters on error, requiring explicit retry and owner recovery', () => {
    const page = list()
    const error = '订单刷新失败'
    page.render([tea], granted)
    const before = page.action()
    page.render([tea], { ...granted, error })
    expect(page.content()).toContain(error)
    expect(page.rows()[0]).toContain(tea.preview.name)
    const blocked = page.action()
    const retry = page.retry()
    page.tap(before, blocked, page.detail(), page.options()[4])
    expect(page.onView).toHaveBeenCalledExactlyOnceWith(tea)
    expect(page.onStatusChange).toHaveBeenCalledExactlyOnceWith('completed')
    expect(page.onRetry).not.toHaveBeenCalled()
    page.tap(retry, blocked)
    expect(page.content()).toContain(error)
    page.render([tea], granted)
    page.tap(before, blocked, retry)
    expect(page.onRetry).toHaveBeenCalledExactlyOnceWith()
    expect(page.onAction).not.toHaveBeenCalled()
    page.tap(page.action())
    expect(page.onAction).toHaveBeenCalledExactlyOnceWith({ order: tea, action: 'pay' })
  })

  it('offers a way out of an empty filter even when no orders match', () => {
    const page = list()
    page.render([tea], { status: 'completed' })
    expect(page.rows()).toEqual([])
    expect(page.content()).toContain('暂无相关订单')
    page.tap(page.options()[0])
    expect(page.onStatusChange).toHaveBeenCalledExactlyOnceWith('all')
    page.render([])
    expect(page.content()).toContain('暂无相关订单')
    expect(page.retry()).toBeUndefined()
  })

  it.each([
    { reason: 'blank ID', invalid: { id: '  ' } },
    { reason: 'duplicate ID', invalid: { id: '已完成' } },
    { reason: 'zero count', invalid: { itemCount: 0 } },
    { reason: 'negative count', invalid: { itemCount: -1 } },
    { reason: 'fractional count', invalid: { itemCount: 1.5 } },
    { reason: 'unsafe count', invalid: { itemCount: Number.MAX_SAFE_INTEGER + 1 } },
    { reason: 'negative total', invalid: { total: -1 } },
    { reason: 'fractional cents', invalid: { total: 0.5 } },
    { reason: 'unsafe total', invalid: { total: Number.MAX_SAFE_INTEGER + 1 } },
  ])('rejects $reason on an order excluded by the filter', ({ invalid }) => {
    const page = list()
    const orders = [order('已完成', 'completed'), { ...tea, ...invalid }]
    expect(() => act(() => page.render(orders, { status: 'completed' }))).toThrow(/RetailOrderList|VOrderCard/)
  })

  it('does not coerce arrays from the wire into valid status keys', () => {
    const page = list()
    // @ts-expect-error Simulate an invalid payload whose string representation names the payment action.
    expect(() => act(() => page.render([{ ...tea, status: ['pending-payment'] }], granted))).toThrow(/status/i)
    // @ts-expect-error Filtering must not hide malformed orders from validation.
    expect(() => act(() => page.render([{ ...tea, status: ['after-sale'] }], { status: 'completed' }))).toThrow(/status/i)
    // @ts-expect-error An array is not a controlled filter string.
    expect(() => act(() => page.render([tea], { status: ['completed'] }))).toThrow(/filter/i)
  })

  it('rejects unknown order and filter statuses rather than silently hiding orders', () => {
    const page = list()
    // @ts-expect-error An unrecognized wire status must fail even on a filtered-out row.
    expect(() => act(() => page.render([{ ...tea, status: 'constructor' }], { status: 'completed' }))).toThrow(/status/i)
    // @ts-expect-error An unsupported owner filter is not an empty result.
    expect(() => act(() => page.render([tea], { status: 'archived' }))).toThrow(/status|filter/i)
  })
})
