// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { VInputOtp } from '../src'
import { mount } from './host'

describe('WeChat React OTP', () => {
  it('retains leading zeros, filters pasted content and only completes on a changed full value', () => {
    const change = vi.fn()
    const complete = vi.fn()
    const page = mount(<VInputOtp defaultValue="0x1" length={4} onChange={change} onComplete={complete} />)
    const input = () => page.nodes()[0].cn![0]
    expect(input().p?.value).toBe('01')
    page.dispatch(input(), 'input', '01-23 45')
    page.dispatch(input(), 'change', '0123')
    expect(input().p?.value).toBe('0123')
    expect(change).toHaveBeenCalledBefore(complete)
    expect(complete).toHaveBeenCalledExactlyOnceWith('0123')
    page.dispatch(input(), 'input', '01')
    page.dispatch(input(), 'input', '0100')
    expect(change.mock.calls).toEqual([['0123'], ['01'], ['0100']])
    expect(complete.mock.calls).toEqual([['0123'], ['0100']])
    page.root.render(<VInputOtp length={4} defaultValue="9999" />)
    expect(input().p?.value).toBe('0100')
  })

  it('preserves explicit empty input on rejected changes and blocks disabled and read-only edits', () => {
    const change = vi.fn()
    const props = { length: 4, onChange: change, defaultValue: '1111' }
    const page = mount(<VInputOtp {...props} value="" />)
    const input = () => page.nodes()[0].cn![0]
    page.dispatch(input(), 'input', '019')
    expect(input().p?.value).toBe('')
    for (const state of [{ disabled: true }, { readOnly: true }]) {
      page.root.render(<VInputOtp {...props} value="01" {...state} />)
      page.dispatch(input(), 'input', '0199')
      expect(input().p?.disabled).toBe(true)
      expect(input().p?.value).toBe('01')
    }
    expect(change).toHaveBeenCalledExactlyOnceWith('019')
  })

  it('keeps the host and cells aligned when length or pattern changes', () => {
    const onChange = vi.fn()
    const onComplete = vi.fn()
    const props = { value: '12345', onChange, onComplete }
    const page = mount(<VInputOtp {...props} length={6} />)
    const input = () => page.nodes()[0].cn![0]
    page.root.render(<VInputOtp {...props} length={4} />)
    expect(input().p?.value).toBe('1234')
    page.dispatch(input(), 'input', '1234')
    expect(onChange).not.toHaveBeenCalled()
    expect(onComplete).not.toHaveBeenCalled()
    page.root.render(<VInputOtp {...props} length={4} pattern="[2-4]" />)
    expect(input().p?.value).toBe('234')
    page.dispatch(input(), 'input', '2342')
    expect(onChange).toHaveBeenCalledExactlyOnceWith('2342')
    expect(onComplete).toHaveBeenCalledExactlyOnceWith('2342')
    expect(input().p?.value).toBe('234')
  })

  it('fills one cell per Unicode digit allowed by a custom pattern', () => {
    const onComplete = vi.fn()
    const page = mount(<VInputOtp length={2} pattern={/\p{Nd}/u} onComplete={onComplete} />)
    const input = () => page.nodes()[0].cn![0]
    page.dispatch(input(), 'input', '𝟙')
    expect(onComplete).not.toHaveBeenCalled()
    page.dispatch(input(), 'input', '𝟙-𝟚')
    expect(onComplete).toHaveBeenCalledExactlyOnceWith('𝟙𝟚')
    expect(page.nodes()[0].cn![1].cn!.map(cell => cell.cn![0].v)).toEqual(['𝟙', '𝟚'])
  })

  it('masks filled cells and does not modify a caller-owned global expression', () => {
    const pattern = /[A-Z0-9]/g
    pattern.lastIndex = 4
    const page = mount(<VInputOtp mask length={3} pattern={pattern} separator="-" />)
    page.dispatch(page.nodes()[0].cn![0], 'input', 'Az0')
    const [input, cells] = page.nodes()[0].cn!
    expect(pattern.lastIndex).toBe(4)
    expect(input.p?.value).toBe('A0')
    expect(cells.cn!.filter(node => node.cl?.includes('cell--masked'))).toHaveLength(2)
    expect(cells.cn!.flatMap(node => node.cn?.map(child => child.v) ?? [])).toEqual(['-', '-'])
  })
})
