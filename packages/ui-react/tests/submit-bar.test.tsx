// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VCheckbox, VSubmitBar } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

describe('WeChat React submit bar', () => {
  it('allows the independent selection control to unlock a free checkout without submitting it', () => {
    const toggle = vi.fn()
    const submit = vi.fn()
    const render = (checked: boolean) => (
      <VSubmitBar cents={0} disabled={!checked} onSubmit={submit} tip="Free delivery" buttonText="Review">
        <VCheckbox checked={checked} onChange={toggle}>All</VCheckbox>
      </VSubmitBar>
    )
    const page = mount(render(false))
    const [tip, start, amount, button] = page.nodes()[0].cn!
    expect(text(tip)).toBe('Free delivery')
    expect(text(amount)).toBe('合计¥0.00')
    expect(button.p?.disabled).toBe(true)
    page.dispatch(button.cn![0])
    page.dispatch(start.cn![0].cn![1])
    expect(toggle).toHaveBeenCalledExactlyOnceWith(true)
    expect(submit).not.toHaveBeenCalled()
    page.root.render(render(true))
    const enabled = page.nodes()[0].cn!.at(-1)!
    expect(text(enabled)).toBe('Review')
    page.dispatch(enabled.cn![0])
    expect(submit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'tap' }))
    expect(toggle).toHaveBeenCalledOnce()
  })

  it('collapses conditional slots without dropping numeric zero or resetting the selection control', () => {
    const bar = (tip: number | false, show: boolean) => (
      <VSubmitBar cents={0} tip={tip}>
        {show && <VCheckbox>All</VCheckbox>}
      </VSubmitBar>
    )
    const page = mount(bar(false, false))
    const parts = () => page.nodes()[0].cn!
    expect(parts().map(text)).toEqual(['合计¥0.00', '提交订单'])
    page.root.render(bar(0, true))
    expect(parts().map(text)).toEqual(['0', 'All', '合计¥0.00', '提交订单'])
    page.dispatch(parts()[1].cn![0])
    page.root.render(bar(false, true))
    expect(parts()[0].cn![0].cl).toContain('varo-state-checked')
  })

  it('blocks pending taps and uses the latest handler and amount when released', () => {
    const stale = vi.fn()
    const submit = vi.fn()
    const page = mount(<VSubmitBar price="999.995" thousands symbol="$" label="Total" loading loadingText="Checking" onSubmit={stale} />)
    const [amount, pending] = page.nodes()[0].cn!
    expect(text(amount)).toBe('Total$1,000.00')
    expect(text(pending)).toBe('Checking')
    expect(pending.p?.disabled).toBe(true)
    page.dispatch(pending)
    page.dispatch(pending.cn!.at(-1)!)
    page.root.render(<VSubmitBar cents="900719925474099301" digits={2} symbol="" label={null} onSubmit={submit} />)
    const [next, ready] = page.nodes()[0].cn!
    expect(text(next)).toBe('9007199254740993.01')
    page.dispatch(next.cn![0])
    expect(submit).not.toHaveBeenCalled()
    page.dispatch(ready)
    expect(submit).toHaveBeenCalledOnce()
    expect(stale).not.toHaveBeenCalled()
  })

  it('does not turn missing, conflicting or fractional minor units into a payable amount', () => {
    // @ts-expect-error An amount is required even for a free order.
    expect(() => act(() => { mount(<VSubmitBar />) })).toThrow(/exactly one/)
    // @ts-expect-error The units cannot be mixed.
    expect(() => act(() => { mount(<VSubmitBar cents={0} price={0} />) })).toThrow(/exactly one/)
    expect(() => act(() => { mount(<VSubmitBar cents={1.5} />) })).toThrow(/cents/)
  })
})
