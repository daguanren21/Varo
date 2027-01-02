// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import { describe, expect, it, vi } from 'vitest'
import { VRate, VSteps } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function filled(rate: SerializedHostNode) {
  return rate.cn!.map(button => button.cn![0].cl?.includes('varo-rate__star--filled'))
}

function statuses(steps: SerializedHostNode) {
  return steps.cn!.map(item => item.cl?.match(/varo-status-(\w+)/)?.[1])
}

describe('WeChat React rate', () => {
  it('clears only a repeated score and suppresses reselection when clearing is off', () => {
    const change = vi.fn()
    const page = mount(<VRate count={3} defaultValue={2} allowClear={false} onChange={change} />)
    const rate = () => page.nodes()[0]
    page.dispatch(rate().cn![1])
    page.dispatch(rate().cn![2].cn![0])
    expect(filled(rate())).toEqual([true, true, true])
    page.root.render(<VRate count={3} defaultValue={2} onChange={change} />)
    page.dispatch(rate().cn![1])
    expect(filled(rate())).toEqual([true, true, false])
    page.dispatch(rate().cn![1])
    expect(filled(rate())).toEqual([false, false, false])
    expect(change.mock.calls).toEqual([[3], [2], [0]])
  })

  it('names each star, distinguishes the selected value, and retires taps across a lock', () => {
    const change = vi.fn()
    const page = mount(<VRate value={2} count={3} onChange={change} />)
    const stars = () => page.nodes()[0].cn!
    expect(stars().map(text)).toEqual(['1 分', '2 分，已选', '3 分'])
    const old = stars()[0]
    page.root.render(<VRate disabled value={2} count={3} onChange={change} />)
    const blocked = stars()[2]
    page.root.render(<VRate value={2} count={3} onChange={change} scoreLabel={(n, selected) => `${n} ${selected ? 'selected' : 'stars'}`} />)
    expect(stars().map(text)).toEqual(['1 stars', '2 selected', '3 stars'])
    page.dispatch(old)
    page.dispatch(blocked)
    expect(change).not.toHaveBeenCalled()
    page.dispatch(stars()[2])
    expect(change).toHaveBeenCalledExactlyOnceWith(3)
  })

  it('preserves a controlled score when the parent rejects a rating or clear and blocks locked taps', () => {
    const change = vi.fn()
    const page = mount(<VRate count={2} value={0} defaultValue={2} onChange={change} />)
    const rate = () => page.nodes()[0]
    page.dispatch(rate().cn![1])
    expect(filled(rate())).toEqual([false, false])
    page.root.render(<VRate count={2} value={2} onChange={change} />)
    page.dispatch(rate().cn![1])
    expect(filled(rate())).toEqual([true, true])
    page.root.render(<VRate value={2} readOnly onChange={change} />)
    page.dispatch(rate().cn![0])
    page.root.render(<VRate value={2} disabled onChange={change} />)
    page.dispatch(rate().cn![1])
    expect(change.mock.calls).toEqual([[2], [0]])
  })
})

describe('WeChat React steps', () => {
  const delivery = { title: 'Delivery', icon: 'B', description: 'Express shipping' }
  const items = ['Cart', delivery, { title: 'Payment', disabled: true }]

  it('selects the current step without a change, skipping disabled steps and normalizing string items', () => {
    const events: unknown[] = []
    const page = mount(
      <VSteps
        items={items}
        defaultCurrent={1}
        direction="vertical"
        clickable
        onChange={index => events.push(index)}
        onSelect={selection => events.push(selection)}
      />,
    )
    const steps = () => page.nodes()[0]
    expect(depth(steps())).toBeLessThanOrEqual(4)
    expect(text(steps().cn![1])).toBe('BDeliveryExpress shipping')
    page.dispatch(steps().cn![2])
    page.dispatch(steps().cn![1])
    page.dispatch(steps().cn![0])
    expect(statuses(steps())).toEqual(['current', 'pending', 'pending'])
    expect(events).toEqual([{ index: 1, item: delivery }, 0, { index: 0, item: { title: 'Cart' } }])
  })

  it('derives progress from accepted current only and gates disabled and display-only steps', () => {
    const change = vi.fn()
    const select = vi.fn()
    const props = { items, defaultCurrent: 2, onChange: change, onSelect: select }
    const page = mount(<VSteps {...props} current={0} clickable />)
    const steps = () => page.nodes()[0]
    page.dispatch(steps().cn![1])
    expect(statuses(steps())).toEqual(['current', 'pending', 'pending'])
    page.root.render(<VSteps {...props} current={1} />)
    expect(statuses(steps())).toEqual(['completed', 'current', 'pending'])
    page.dispatch(steps().cn![0])
    page.root.render(<VSteps {...props} current={1} clickable disabled />)
    page.dispatch(steps().cn![0])
    expect(change).toHaveBeenCalledExactlyOnceWith(1)
    expect(select).toHaveBeenCalledExactlyOnceWith({ index: 1, item: delivery })
  })
})
