// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { VOrderCardProps } from '../src'
import { View } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VOrderCard } from '../src'
import { mount } from './host'

const order = {
  orderId: 'trip-27',
  createdAt: '2026-12-25 09:30',
  statusLabel: '待付款',
  title: '旅行地图',
  description: '防水版',
  src: '/map.png',
  itemCount: 2,
  totalCents: 1299,
}

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function find(node: SerializedHostNode, part: string): SerializedHostNode | undefined {
  if (node.cl?.split(' ').includes(`varo-order-card__${part}`)) { return node }
  if (!node.cn) { return }
  for (const child of node.cn) {
    const match = find(child, part)
    if (match) { return match }
  }
}

function card(initial: Partial<VOrderCardProps> = {}) {
  const parent = vi.fn()
  const onView = vi.fn()
  const onAction = vi.fn()
  const render = (props: Partial<VOrderCardProps>) => (
    <View onTap={parent}>
      <VOrderCard {...order} onView={onView} onAction={onAction} {...props} />
    </View>
  )
  const page = mount(render(initial))
  const row = () => page.nodes()[0].cn![0]
  const part = (name: string) => find(row(), name)!
  const image = () => part('summary').cn![0].cn![0]
  function queued() {
    const targets = [part('summary'), image(), part('title'), part('detail'), part('detail').cn![0], part('action'), part('action').cn![0]]
    return () => { for (const target of targets) { page.dispatch(target) } }
  }
  return { ...page, parent, onView, onAction, row, part, image, queued, update: (props: Partial<VOrderCardProps>) => page.root.render(render(props)) }
}

describe('WeChat React order card', () => {
  it('shows the complete order without making a static summary actionable', () => {
    const page = mount(<VOrderCard {...order} id="latest" className="trip" style="width:280px" tone="warning" />)
    const row = page.nodes()[0]
    expect(row).toMatchObject({ p: { id: 'latest' }, st: 'width:280px' })
    expect(row.cl?.split(' ')).toEqual(expect.arrayContaining(['varo-order-card', 'trip']))
    expect(find(row, 'summary')?.nn).toBe('view')
    expect(find(row, 'detail')).toBeUndefined()
    expect(find(row, 'action')).toBeUndefined()
    for (const field of [order.orderId, order.createdAt, order.title, order.description, '共 2 件']) { expect(text(row)).toContain(field) }
    expect(text(find(row, 'status')!)).toBe(order.statusLabel)
    expect(find(row, 'status')?.cl).toContain('varo-tone-warning')
    expect(text(find(row, 'total')!)).toBe('¥12.99')
  })

  it('fits the default depth including thumbnail, long labels, raw text and exact cents', () => {
    const label = 'unbroken'.repeat(30)
    const page = card({
      orderId: label,
      createdAt: label,
      title: label,
      description: label,
      statusLabel: label,
      actionText: label,
      detailText: label,
      totalCents: Number.MAX_SAFE_INTEGER,
      itemCount: Number.MAX_SAFE_INTEGER,
    })
    expect(depth(page.row())).toBeLessThanOrEqual(4)
    for (const name of ['title', 'description', 'date', 'status', 'detail', 'action']) { expect(text(page.part(name))).toBe(label) }
    expect(text(page.part('id'))).toContain(label)
    expect(text(page.part('count'))).toContain(String(Number.MAX_SAFE_INTEGER))
    expect(text(page.part('total'))).toBe('¥90071992547409.91')
    expect(page.image().p?.value).toMatchObject({ src: order.src, mode: 'aspectFill' })
    page.dispatch(page.image(), 'error')
    expect(text(page.part('summary'))).toContain('暂无图片')
    page.update({ totalCents: 0, src: undefined, description: undefined })
    expect(text(page.part('total'))).toBe('¥0.00')
    expect(text(page.part('summary'))).toBe(order.title)
  })

  it('routes native taps only to the requested intent and contains taps on inert regions', () => {
    const page = card()
    for (const name of ['summary', 'detail', 'action']) { expect(page.part(name).nn).toBe('button') }
    expect(text(page.part('detail'))).toBe('订单详情')
    expect(text(page.part('action'))).toBe('处理订单')
    page.dispatch(page.image())
    page.dispatch(page.part('title'))
    page.dispatch(page.part('detail').cn![0])
    page.dispatch(page.part('action').cn![0])
    page.dispatch(page.part('status'))
    page.dispatch(page.part('total'))
    page.dispatch(page.row())
    expect(page.onView.mock.calls).toEqual([[order.orderId], [order.orderId], [order.orderId]])
    expect(page.onAction.mock.calls).toEqual([[order.orderId]])
    expect(page.parent).not.toHaveBeenCalled()
  })

  it.each(['busy', 'disabled'] as const)('blocks all targets during and across %s', (lock) => {
    const page = card()
    const before = page.queued()
    page.update({ [lock]: true })
    for (const name of ['summary', 'detail', 'action']) { expect(page.part(name).p?.disabled).toBe(true) }
    const during = page.queued()
    during()
    page.update({})
    before()
    during()
    expect(page.onView).not.toHaveBeenCalled()
    expect(page.onAction).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
    page.dispatch(page.part('summary'))
    page.dispatch(page.part('action'))
    expect(page.onView).toHaveBeenCalledExactlyOnceWith(order.orderId)
    expect(page.onAction).toHaveBeenCalledExactlyOnceWith(order.orderId)
  })

  it.each(['hidden', 'disabled'] as const)('keeps primary taps live when viewing is %s, without reviving old view targets', (mode) => {
    const page = card()
    const detail = page.part('detail')
    const image = page.image()
    const action = page.part('action')
    page.update(mode === 'hidden' ? { onView: undefined } : { viewDisabled: true })
    if (mode === 'hidden') {
      expect(page.part('summary').nn).toBe('view')
      expect(page.part('detail')).toBeUndefined()
    }
    else {
      expect(page.part('summary').p?.disabled).toBe(true)
      expect(page.part('detail').p?.disabled).toBe(true)
      page.dispatch(page.part('detail'))
    }
    const blocked = page.part('title')
    page.dispatch(blocked)
    page.dispatch(action)
    page.update({})
    page.dispatch(detail)
    page.dispatch(image)
    page.dispatch(blocked)
    expect(page.onView).not.toHaveBeenCalled()
    expect(page.onAction).toHaveBeenCalledExactlyOnceWith(order.orderId)
    expect(page.parent).not.toHaveBeenCalled()
  })

  it.each(['hidden', 'disabled', 'replaced'] as const)('keeps both view targets live when the action is %s', (mode) => {
    const page = card()
    const detail = page.part('detail')
    const title = page.part('title')
    const action = page.part('action')
    page.update(mode === 'hidden' ? { onAction: undefined } : mode === 'disabled' ? { actionDisabled: true } : { actionText: '查看进度' })
    if (mode === 'hidden') { expect(page.part('action')).toBeUndefined() }
    if (mode === 'disabled') {
      expect(page.part('action').p?.disabled).toBe(true)
      page.dispatch(page.part('action'))
    }
    page.dispatch(detail)
    page.dispatch(title)
    page.dispatch(action)
    page.update({})
    page.dispatch(action)
    expect(page.onView.mock.calls).toEqual([[order.orderId], [order.orderId]])
    expect(page.onAction).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
  })

  it.each([
    { orderId: 'trip-28' },
    { createdAt: '2026-12-26' },
    { statusLabel: '已完成' },
    { title: '折叠地图' },
    { description: '新版' },
    { src: '/new.png' },
    { itemCount: 3 },
    { totalCents: 1399 },
  ])('retires queued taps even if a replaced order snapshot returns: %j', (change) => {
    const page = card()
    const before = page.queued()
    page.update(change)
    before()
    page.update({})
    before()
    expect(page.onView).not.toHaveBeenCalled()
    expect(page.onAction).not.toHaveBeenCalled()
    expect(page.parent).not.toHaveBeenCalled()
  })

  it.each([
    { orderId: '  ' },
    { itemCount: 0 },
    { itemCount: 1.5 },
    { itemCount: Number.MAX_SAFE_INTEGER + 1 },
    { totalCents: -1 },
    { totalCents: NaN },
    { totalCents: 1.5 },
    { totalCents: Number.MAX_SAFE_INTEGER + 1 },
  ])('rejects invalid order identity, count or total: %j', (invalid) => {
    expect(() => act(() => { mount(<VOrderCard {...order} {...invalid} />) })).toThrow(/orderId|safe integer/i)
  })
})
