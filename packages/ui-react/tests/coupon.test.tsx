// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { VCouponProps } from '../src'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VCoupon } from '../src'
import { mount } from './host'

const coupon: VCouponProps = {
  couponId: 'spring',
  title: 'Weekend',
  description: 'Travel supplies',
  validity: 'This month',
  cents: 501,
  status: 'available',
}

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function ticket() {
  const claim = vi.fn()
  const select = vi.fn()
  const render = (props: Partial<VCouponProps>) => <VCoupon {...coupon} onClaim={claim} onSelect={select} {...props} />
  const page = mount(render({}))
  const row = () => page.nodes()[0]
  const action = () => row().cn!.find(node => node.nn === 'button')
  return { ...page, action, claim, select, row, update: (props: Partial<VCouponProps>) => page.root.render(render(props)) }
}

describe('WeChat React coupons', () => {
  it('keeps claim and selection separate, with no optimistic changes or replay across transitions', () => {
    const page = ticket()
    const claim = page.action()!
    expect(text(page.row())).toBe('¥5.01WeekendTravel suppliesThis month领取')
    page.dispatch(claim.cn![0])
    expect(page.claim).toHaveBeenCalledExactlyOnceWith('spring')
    expect(text(page.action()!)).toBe('领取')
    page.update({ status: 'owned' })
    page.dispatch(claim)
    expect(page.select).not.toHaveBeenCalled()
    const select = page.action()!
    page.dispatch(select)
    expect(page.select).toHaveBeenCalledExactlyOnceWith('spring')
    expect(text(page.action()!)).toBe('使用')
    page.update({ status: 'owned', selected: true, labels: { selected: 'Applied' } })
    expect(page.action()).toBeUndefined()
    expect(text(page.row())).toContain('Applied')
    page.dispatch(select)
    page.dispatch(page.row().cn!.at(-1)!)
    expect(page.select).toHaveBeenCalledOnce()
  })

  it('keeps the explanation visible but rejects inactive, unavailable and pending actions', () => {
    const page = ticket()
    for (const props of [{ disabled: true }, { loading: true }, { onClaim: undefined }, { status: 'owned', onSelect: undefined }] as const) {
      page.update({ ...props, reason: 'Not eligible', labels: { loading: 'Pending' } })
      const button = page.action()!
      expect(button.p?.disabled).toBe(true)
      expect(text(page.row())).toContain('Not eligible')
      if ('loading' in props) { expect(text(button)).toBe('Pending') }
      page.dispatch(button)
      page.dispatch(button.cn!.at(-1)!)
    }
    for (const status of ['expired', 'used'] as const) {
      page.update({ status, selected: true })
      expect(text(page.row())).toContain(status === 'expired' ? '已过期' : '已使用')
      expect(page.action()).toBeUndefined()
      page.dispatch(page.row())
    }
    expect(page.claim).not.toHaveBeenCalled()
    expect(page.select).not.toHaveBeenCalled()
  })

  it('ignores a retired coupon ID and disabled target after the next offer becomes eligible', () => {
    const page = ticket()
    const old = page.action()!
    page.update({ couponId: 'new', disabled: true })
    const blocked = page.action()!
    page.update({ couponId: 'new', cents: 0, symbol: '$', labels: { available: 'Claim' } })
    expect(text(page.row())).toBe('$0.00WeekendTravel suppliesThis monthClaim')
    page.dispatch(old)
    page.dispatch(blocked)
    expect(page.claim).not.toHaveBeenCalled()
    page.dispatch(page.action()!)
    expect(page.claim).toHaveBeenCalledExactlyOnceWith('new')
  })

  it('does not apply an offer when the displayed amount has changed since the tap', () => {
    const page = ticket()
    page.update({ status: 'owned', cents: 1500 })
    const original = page.action()!
    page.update({ status: 'owned', cents: 100 })
    page.dispatch(original)
    expect(page.select).not.toHaveBeenCalled()
    expect(text(page.row())).toContain('¥1.00')
    page.dispatch(page.action()!)
    expect(page.select).toHaveBeenCalledExactlyOnceWith('spring')
  })

  it('rejects invalid states, empty identifiers, negative, fractional and unsafe face values', () => {
    // @ts-expect-error Unknown wire statuses must not become actionable.
    expect(() => act(() => { mount(<VCoupon {...coupon} status="pending" />) })).toThrow(/status/)
    expect(() => act(() => { mount(<VCoupon {...coupon} couponId=" " />) })).toThrow(/couponId/)
    for (const cents of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => act(() => { mount(<VCoupon {...coupon} cents={cents} />) })).toThrow(/cents/)
    }
  })
})
