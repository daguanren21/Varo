// @vitest-environment node
import type { VRangeProps } from '../src'
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { VRange } from '../src'
import { mount } from './host'

type Props = Omit<Extract<VRangeProps, { range: true }>, 'range'>

function interval(props: Props) {
  const page = mount(<VRange range showValue {...props} />)
  const rail = () => page.nodes()[0].cn![0]
  const label = () => page.nodes()[0].cn![1].cn![0].v
  const lower = () => rail().cn![1]
  const upper = () => rail().cn![2]
  function send(thumb: typeof lower, type: string, clientX: number, identifier = 0, timeStamp?: number) {
    const points = [{ clientX, identifier }]
    const data = type === 'touchstart' ? { touches: points } : { changedTouches: points }
    const event = { type, timeStamp, currentTarget: { dataset: { sid: thumb().sid } }, ...data }
    page.root.dispatchEvent(event)
  }
  return {
    ...page,
    rail,
    label,
    lower,
    upper,
    send,
    update: (next: Props) => page.root.render(<VRange range showValue {...props} {...next} />),
  }
}

afterEach(() => { vi.unstubAllGlobals() })

describe('React interval range', () => {
  it('sorts readonly inputs, snaps exact decimal previews and commits both handles without crossing', () => {
    const onChange = vi.fn()
    const onChanging = vi.fn()
    const { label, lower, upper, send, update } = interval({
      trackWidth: 120,
      min: -0.3,
      max: 0.3,
      step: 0.1,
      defaultValue: [0.22, -0.2] as const,
      onChange,
      onChanging,
    })
    expect(label()).toBe('-0.2 – 0.2')
    send(lower, 'touchstart', 50)
    send(lower, 'touchmove', 90)
    send(lower, 'touchmove', 93)
    expect(onChanging).toHaveBeenCalledExactlyOnceWith([0, 0.2])
    expect(label()).toBe('0 – 0.2')
    expect(lower().st).toContain('50%')
    expect(onChange).not.toHaveBeenCalled()
    send(lower, 'touchend', 90)
    send(lower, 'touchend', 90)
    update({ defaultValue: [-0.3, 0.3] })
    expect(label()).toBe('0 – 0.2')
    send(upper, 'touchstart', 150)
    send(upper, 'touchend', 30)
    expect(label()).toBe('0 – 0')
    // A single visible knob at coincidence must work in either direction.
    send(upper, 'touchstart', 80)
    send(upper, 'touchend', -90)
    send(lower, 'touchstart', 20)
    send(lower, 'touchend', 500)
    expect(onChange.mock.calls).toEqual([[[0, 0.2]], [[0, 0]], [[-0.3, 0]], [[0, 0]]])
  })

  it('restores rejected controlled changes, clamps invalid inputs and ignores unrelated or cancelled touches', () => {
    const onChange = vi.fn()
    const page = interval({ trackWidth: 200, value: [Number.NaN, Number.NaN] as const, defaultValue: [20, 50], onChange })
    const { label, lower, upper, send } = page
    expect(label()).toBe('0 – 100')
    send(upper, 'touchstart', 230)
    send(upper, 'touchmove', 180)
    send(upper, 'touchend', 10, 1)
    send(lower, 'touchend', 20)
    expect(label()).toBe('0 – 75')
    send(upper, 'touchcancel', 180)
    send(upper, 'touchend', 180)
    expect(label()).toBe('0 – 100')
    send(lower, 'touchstart', 30)
    send(lower, 'touchend', -10)
    send(upper, 'touchstart', 80)
    send(upper, 'touchend', Number.NaN)
    send(upper, 'touchstart', 230, 0, 100)
    send(upper, 'touchend', 120, 0, 90)
    send(upper, 'touchend', 130, 0, 150)
    expect(onChange).toHaveBeenCalledExactlyOnceWith([0, 50])
    expect(label()).toBe('0 – 100')
  })

  it('keeps the original grab point through controlled echoes but drops stale releases after resets and locks', () => {
    const onChange = vi.fn()
    const props = { trackWidth: 100, value: [0, 90] as const, onChange }
    const { lower, label, send, update } = interval(props)
    send(lower, 'touchstart', 80)
    send(lower, 'touchmove', 100)
    update({ value: [20, 90] })
    send(lower, 'touchend', 115)
    expect(onChange).toHaveBeenCalledExactlyOnceWith([35, 90])
    for (const next of [{ value: [0, 0] as const }, { disabled: true }, { readOnly: true }, { trackWidth: 120 }, { step: 5 }]) {
      update(props)
      send(lower, 'touchstart', 40)
      send(lower, 'touchmove', 65)
      update(next)
      send(lower, 'touchend', 75)
      if ('disabled' in next || 'readOnly' in next) {
        send(lower, 'touchstart', 25)
        send(lower, 'touchend', 80)
      }
      update(props)
      send(lower, 'touchend', 75)
      expect(label()).toBe('0 – 90')
    }
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('uses the actual rail width even for a quick release and invalidates late selector results', () => {
    const pending: Array<(rect: { width: number } | null) => void> = []
    const select = vi.fn(() => ({
      boundingClientRect: (callback: (rect: { width: number } | null) => void) => ({ exec: () => pending.push(callback) }),
    }))
    vi.stubGlobal('wx', { createSelectorQuery: () => ({ select }) })
    const onChange = vi.fn()
    const { rail, upper, lower, send, update, root } = interval({ max: 9999, step: 0.01, onChange })
    send(upper, 'touchstart', 230)
    send(upper, 'touchend', 130)
    expect(select).toHaveBeenCalledWith(`#${rail().p?.id}`)
    expect(onChange).not.toHaveBeenCalled()
    act(() => pending[0]({ width: 200 }))
    expect(onChange).toHaveBeenCalledExactlyOnceWith([0, 4999.5])
    send(lower, 'touchstart', 20)
    send(lower, 'touchmove', 40)
    send(lower, 'touchcancel', 40)
    send(lower, 'touchstart', 10)
    send(lower, 'touchend', 100)
    act(() => pending[1]({ width: 100 }))
    act(() => pending[2]({ width: 0 }))
    send(lower, 'touchstart', 20)
    send(lower, 'touchend', 40)
    update({ value: [100, 200] })
    act(() => pending[3]({ width: 200 }))
    send(lower, 'touchstart', 30)
    send(lower, 'touchend', 90)
    root.render(null)
    act(() => pending[4]({ width: 200 }))
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})
