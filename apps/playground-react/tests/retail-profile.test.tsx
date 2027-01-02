// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { RetailProfileAction, RetailProfileProps } from '../src/components/blocks/retail-profile'
import type { RetailOrderSummary } from '../src/lib/retail'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { RetailProfile } from '../src/components/blocks/retail-profile'

const metrics = ['points', 'addresses', 'coupons'] as const
const statuses = ['pending-payment', 'pending-delivery', 'pending-receipt', 'completed', 'after-sale'] as const satisfies readonly RetailOrderSummary['status'][]
const counters = [...metrics, 'orders', ...statuses] as const
const actions = ['settings', ...counters, 'service'] as const satisfies readonly RetailProfileAction[]
const max = Number.MAX_SAFE_INTEGER
const error = '会员信息更新失败'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function inactive(...targets: SerializedHostNode[]) {
  const shown = targets.filter(Boolean)
  for (const node of shown) {
    if (node.nn === 'button') { expect(node.p?.disabled).toBe(true) }
  }
  return shown
}

function profile() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const onAction = vi.fn<(action: RetailProfileAction) => void>()
  const onRetry = vi.fn()
  function render(props: Partial<RetailProfileProps> = {}) {
    root.render(
      <View onTap={parent}>
        <RetailProfile memberId="member-1" name="林青" onAction={onAction} onRetry={onRetry} {...props} />
      </View>,
    )
  }
  const block = () => root.getSnapshot().cn[0].cn![0]
  function parts(name: string) {
    const matches: SerializedHostNode[] = []
    function visit(node: SerializedHostNode) {
      if (node.cl?.split(' ').includes(name)) { matches.push(node) }
      else { node.cn?.forEach(visit) }
    }
    visit(block())
    return matches
  }
  function route(action: RetailProfileAction | 'retry') {
    if (action === 'settings') { return parts('varo-member-card__settings')[0] }
    const index = metrics.findIndex(metric => metric === action)
    if (index >= 0) { return parts('varo-member-card__metric')[index] }
    return parts(`varo-retail-profile__${action}`)[0]
  }
  const routes = () => actions.map(route)
  function expectCount(action: typeof counters[number], count: number) {
    expect(text(route(action)).match(/\d+/g), action).toEqual([String(count)])
  }
  function tap(...targets: SerializedHostNode[]) {
    for (const node of targets) {
      root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid: node.sid } }, detail: {} })
    }
  }
  return { render, block, parts, route, routes, expectCount, tap, parent, onAction, onRetry }
}

describe('installed WeChat React retail profile', () => {
  it('shows exact member and order counts and routes each shortcut once within stock host depth', () => {
    const page = profile()
    const orderCounts = { 'pending-payment': 2, 'pending-delivery': 4, 'pending-receipt': 8, 'completed': 16, 'after-sale': 32 }
    page.render({
      avatar: '/member.png',
      level: '金卡',
      description: '出行会员',
      points: 310,
      addressCount: 7,
      couponCount: 13,
      orderCounts,
    })
    expect(page.block().cl?.split(' ')).toContain('varo-retail-profile')
    expect(depth(page.block())).toBeLessThanOrEqual(4)
    expect(text(page.parts('varo-member-card__name')[0])).toBe('林青')
    expect(text(page.parts('varo-member-card__level')[0])).toBe('金卡')
    expect(text(page.block())).toContain('出行会员')
    expect(page.parts('varo-member-card__metric')).toHaveLength(3)
    page.expectCount('points', 310)
    page.expectCount('addresses', 7)
    page.expectCount('coupons', 13)
    page.expectCount('orders', 62)
    for (const status of statuses) { page.expectCount(status, orderCounts[status]) }
    expect(text(page.route('completed'))).toContain('已完成')
    for (const node of page.routes()) {
      expect(node.nn).toBe('button')
      expect(node.p?.disabled).not.toBe(true)
      page.tap(node)
    }
    page.tap(page.block(), page.parts('varo-member-card__name')[0])
    expect(page.onAction.mock.calls).toEqual(actions.map(action => [action]))
    expect(page.parent).not.toHaveBeenCalled()
  })

  it('displays zero for missing and explicit zero counts without withholding navigation', () => {
    const page = profile()
    page.render()
    for (const action of counters) { page.expectCount(action, 0) }
    page.render({ points: 0, addressCount: 0, couponCount: 0, orderCounts: { completed: 0 }, canOpen: () => true })
    for (const action of counters) { page.expectCount(action, 0) }
    page.tap(...page.routes())
    expect(page.onAction.mock.calls).toEqual(actions.map(action => [action]))
  })

  it('retires both granted and denied targets when permissions change, without blocking other routes', () => {
    const page = profile()
    page.render()
    const denied: RetailProfileAction[] = ['settings', 'addresses', 'orders', 'completed', 'service']
    const allowed = actions.filter(action => !denied.includes(action))
    const before = denied.map(page.route)
    page.render({ canOpen: action => !denied.includes(action) })
    const blocked = inactive(...denied.map(page.route))
    page.tap(...before, ...blocked, ...allowed.map(page.route))
    page.render()
    page.tap(...before, ...blocked)
    expect(page.onAction.mock.calls).toEqual(allowed.map(action => [action]))
    page.tap(...denied.map(page.route))
    expect(page.onAction.mock.calls).toEqual([...allowed, ...denied].map(action => [action]))
    expect(page.parent).not.toHaveBeenCalled()
  })

  it('requires a literal true grant from a supplied permission check', () => {
    const page = profile()
    // @ts-expect-error A truthy value from an untyped permission provider is not a grant.
    page.render({ canOpen: () => 'yes' })
    page.tap(...inactive(...page.routes()))
    expect(page.onAction).not.toHaveBeenCalled()
  })

  it('cannot navigate without a handler or replay taps when one is restored', () => {
    const page = profile()
    page.render()
    const before = page.routes()
    page.render({ onAction: undefined, canOpen: () => true })
    const staticTargets = inactive(...page.routes())
    page.tap(...before, ...staticTargets)
    page.render()
    page.tap(...before, ...staticTargets)
    expect(page.onAction).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
  })

  it('never redirects queued shortcuts or retry to another member with the same display data', () => {
    const page = profile()
    page.render({ error })
    const previous = [...page.routes(), page.route('retry')]
    page.render({ error, memberId: 'member-2' })
    page.tap(...previous)
    expect(page.onAction).not.toHaveBeenCalled()
    expect(page.onRetry).not.toHaveBeenCalled()
    page.tap(...page.routes(), page.route('retry'))
    expect(page.onAction.mock.calls).toEqual(actions.map(action => [action]))
    expect(page.onRetry).toHaveBeenCalledExactlyOnceWith()
  })

  it.each(actions)('locks only %s while busy and discards its queued taps after release', (busyAction) => {
    const page = profile()
    page.render()
    const before = page.route(busyAction)
    page.render({ busyAction })
    const busy = inactive(page.route(busyAction))
    const others = actions.filter(action => action !== busyAction)
    page.tap(before, ...busy, ...others.map(page.route))
    page.render()
    page.tap(before, ...busy)
    expect(page.onAction.mock.calls).toEqual(others.map(action => [action]))
    page.tap(page.route(busyAction))
    expect(page.onAction).toHaveBeenLastCalledWith(busyAction)
    expect(page.parent).not.toHaveBeenCalled()
  })

  it.each(['loading', 'disabled'] as const)('locks all shortcuts and retry across %s', (lock) => {
    const page = profile()
    page.render({ error })
    const before = [...page.routes(), page.route('retry')]
    page.render({ error, [lock]: true })
    const locked = inactive(...page.routes(), page.route('retry'))
    page.tap(...before, ...locked)
    page.render({ error })
    page.tap(...before, ...locked)
    expect(page.onAction).not.toHaveBeenCalled()
    expect(page.onRetry).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
    page.tap(page.route('settings'), page.route('retry'))
    expect(page.onAction).toHaveBeenCalledExactlyOnceWith('settings')
    expect(page.onRetry).toHaveBeenCalledExactlyOnceWith()
  })

  it.each(metrics)('discards a tap captured before the %s value changed', (action) => {
    const page = profile()
    const changes = { points: { points: 1 }, addresses: { addressCount: 1 }, coupons: { couponCount: 1 } }
    page.render()
    const before = page.route(action)
    page.render(changes[action])
    page.expectCount(action, 1)
    page.tap(before)
    expect(page.onAction).not.toHaveBeenCalled()
    page.tap(page.route(action))
    expect(page.onAction).toHaveBeenCalledExactlyOnceWith(action)
  })

  it.each(statuses)('retires both the status and total tap when %s changes', (status) => {
    const page = profile()
    page.render()
    const before = [page.route(status), page.route('orders')]
    page.render({ orderCounts: { [status]: 3 } })
    page.expectCount(status, 3)
    page.expectCount('orders', 3)
    page.tap(...before)
    expect(page.onAction).not.toHaveBeenCalled()
    page.tap(page.route(status), page.route('orders'))
    expect(page.onAction.mock.calls).toEqual([[status], ['orders']])
  })

  it('preserves navigation on error and retries only on an explicit tap until owner recovery', () => {
    const page = profile()
    page.render()
    expect(page.route('retry')).toBeUndefined()
    page.render({ error, onRetry: undefined })
    page.tap(...inactive(page.route('retry')))
    page.render({ error })
    expect(depth(page.block())).toBeLessThanOrEqual(4)
    expect(text(page.block())).toContain(error)
    const retry = page.route('retry')
    page.tap(...page.routes())
    expect(page.onAction.mock.calls).toEqual(actions.map(action => [action]))
    expect(page.onRetry).not.toHaveBeenCalled()
    page.tap(retry)
    expect(text(page.block())).toContain(error)
    page.render()
    expect(text(page.block())).not.toContain(error)
    expect(page.route('retry')).toBeUndefined()
    page.tap(retry)
    expect(page.onRetry).toHaveBeenCalledExactlyOnceWith()
    expect(page.parent).not.toHaveBeenCalled()
  })

  it('keeps maximum safe metrics and a sparse order total exact', () => {
    const page = profile()
    page.render({ points: max, addressCount: max, couponCount: max, orderCounts: { 'completed': max - 1, 'after-sale': 1 } })
    for (const metric of metrics) { page.expectCount(metric, max) }
    page.expectCount('orders', max)
    page.expectCount('completed', max - 1)
    page.expectCount('after-sale', 1)
    page.expectCount('pending-payment', 0)
  })

  it.each([
    { reason: 'blank member ID', props: { memberId: '  ' } },
    { reason: 'blank name', props: { name: '\t' } },
    { reason: 'negative points', props: { points: -1 } },
    { reason: 'fractional points', props: { points: 0.5 } },
    { reason: 'unsafe points', props: { points: max + 1 } },
    { reason: 'non-finite addresses', props: { addressCount: Number.NaN } },
    { reason: 'fractional addresses', props: { addressCount: 1.5 } },
    { reason: 'negative coupons', props: { couponCount: -1 } },
    { reason: 'unsafe coupons', props: { couponCount: max + 1 } },
    { reason: 'negative orders masked by other counts', props: { orderCounts: { 'completed': 2, 'pending-payment': -1 } } },
    { reason: 'fractional orders summing to an integer', props: { orderCounts: { 'completed': 0.5, 'after-sale': 0.5 } } },
    { reason: 'non-finite orders', props: { orderCounts: { 'pending-delivery': Infinity } } },
    { reason: 'unsafe order count', props: { orderCounts: { 'pending-receipt': max + 1 } } },
    { reason: 'overflow of two safe counts', props: { orderCounts: { 'completed': max, 'after-sale': 1 } } },
  ])('rejects $reason before exposing navigation', ({ props }) => {
    const page = profile()
    expect(() => act(() => page.render(props))).toThrow(/RetailProfile|VMemberCard/)
  })

  it.each(['cancelled', 'constructor', '__proto__', 'completed '])('rejects an unrecognized order key %s even with zero count', (key) => {
    const page = profile()
    expect(() => act(() => page.render({ orderCounts: { completed: 2, [key]: 0 } }))).toThrow(/RetailProfile/)
  })

  it('rejects malformed wire counts rather than coercing them or treating them as absent', () => {
    const page = profile()
    // @ts-expect-error Counts supplied by an untyped caller must still be numbers.
    expect(() => act(() => page.render({ orderCounts: { completed: '3' } }))).toThrow(/RetailProfile/)
    // @ts-expect-error Explicit null is not an absent count.
    expect(() => act(() => page.render({ addressCount: null }))).toThrow(/RetailProfile|VMemberCard/)
    // @ts-expect-error An empty array is not a status map.
    expect(() => act(() => page.render({ orderCounts: [] }))).toThrow(/RetailProfile/)
    // @ts-expect-error A Map would expose no own enumerable keys and silently erase the order total.
    expect(() => act(() => page.render({ orderCounts: new Map([['completed', 2]]) }))).toThrow(/RetailProfile/)
  })

  it('rejects an unknown busy action rather than leaving the intended shortcut enabled', () => {
    const page = profile()
    // @ts-expect-error Unknown routes from an untyped caller are invalid.
    expect(() => act(() => page.render({ busyAction: 'receipts' }))).toThrow(/busyAction/)
  })
})
