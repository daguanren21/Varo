// @vitest-environment node
import type { CountDownInstance } from '../src'
import { Text } from '@weapp-vite/react'
import { act, Activity, createRef, StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCountDown, VCountDown } from '../src'
import { mount } from './host'

beforeEach(() => { vi.useFakeTimers({ now: 0, toFake: ['Date', 'setTimeout', 'clearTimeout'] }) })
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function advance(ms: number) {
  act(() => { vi.advanceTimersByTime(ms) })
}

describe('WeChat React countdown', () => {
  it('renders a single numeric text, carries omitted units and rounds at the last visible digit', () => {
    const page = mount(<VCountDown time={90061000} autoStart={false} id="sale" className="large" style={{ color: 'red' }} />)
    const text = () => page.nodes()[0].cn![0].v
    expect(page.nodes()[0]).toMatchObject({ nn: 'text', cl: 'varo-countdown large', p: { id: 'sale' }, st: 'color:red' })
    expect(text()).toBe('25:01:01')
    page.root.render(<VCountDown time={90061000} autoStart={false} format="DD天 HH:mm:ss" />)
    expect(text()).toBe('01天 01:01:01')
    page.root.render(<VCountDown time={3660000} autoStart={false} format="mm:ss" />)
    expect(text()).toBe('61:00')
    for (const [format, expected] of [['ss.S', '01.1'], ['ss.SS', '01.01'], ['ss.SSS', '01.001']]) {
      page.root.render(<VCountDown time={1001} autoStart={false} format={format} />)
      expect(text()).toBe(expected)
    }
    expect(vi.getTimerCount()).toBe(0)
  })

  it('resumes the exact paused duration, not the last full tick, and honors manual reset', () => {
    const ref = createRef<CountDownInstance>()
    const onEnd = vi.fn()
    const page = mount(<VCountDown ref={ref} time={2000} autoStart={false} onEnd={onEnd} />)
    const api = ref.current!
    const text = () => page.nodes()[0].cn![0].v
    advance(3000)
    expect(text()).toBe('00:00:02')
    act(() => { api.start() })
    advance(725)
    act(() => { api.start(); api.pause(); api.pause() })
    advance(4000)
    expect(text()).toBe('00:00:02')
    act(() => { api.start() })
    advance(275)
    expect(text()).toBe('00:00:01')
    advance(999)
    expect(text()).toBe('00:00:01')
    expect(onEnd).not.toHaveBeenCalled()
    advance(1)
    expect(text()).toBe('00:00:00')
    act(() => { api.start(); api.reset() })
    advance(3000)
    expect(onEnd).toHaveBeenCalledOnce()
    expect(text()).toBe('00:00:02')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('uses the wall clock after a late tick and exposes the exact live hook snapshot', () => {
    const onChange = vi.fn()
    const onEnd = vi.fn()
    function Clock() {
      const { text, remaining, running } = useCountDown({ time: 5000, onChange, onEnd })
      return <Text>{`${text}|${remaining}|${running}`}</Text>
    }
    const page = mount(<Clock />)
    const text = () => page.nodes()[0].cn![0].v
    expect(text()).toBe('00:00:05|5000|true')
    vi.setSystemTime(3150)
    advance(1000)
    expect(text()).toBe('00:00:01|850|true')
    expect(onChange).toHaveBeenCalledExactlyOnceWith(850)
    advance(850)
    expect(text()).toBe('00:00:00|0|false')
    expect(onChange).toHaveBeenLastCalledWith(0)
    expect(onEnd).toHaveBeenCalledOnce()
  })

  it('continues from the last visible time after a backwards device clock correction', () => {
    const onEnd = vi.fn()
    const page = mount(<VCountDown time={3000} onEnd={onEnd} />)
    advance(1000)
    vi.setSystemTime(-60000)
    advance(1000)
    expect(page.nodes()[0].cn![0].v).toBe('00:00:02')
    advance(1000)
    expect(page.nodes()[0].cn![0].v).toBe('00:00:01')
    advance(1000)
    expect(onEnd).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('keeps a single deadline across callback and format changes with bounded fractional updates', () => {
    const retired = vi.fn()
    const onChange = vi.fn()
    const onEnd = vi.fn()
    const page = mount(<VCountDown time={2000} onEnd={retired} />)
    advance(875)
    page.root.render(<VCountDown time={2000} format="ss.SSS" onChange={onChange} onEnd={onEnd} />)
    expect(page.nodes()[0].cn![0].v).toBe('01.125')
    advance(1124)
    expect(onEnd).not.toHaveBeenCalled()
    expect(onChange.mock.calls.length).toBeLessThan(30)
    advance(1)
    expect(page.nodes()[0].cn![0].v).toBe('00.000')
    expect(onEnd).toHaveBeenCalledOnce()
    expect(retired).not.toHaveBeenCalled()
  })

  it('skips a fractional boundary just after a late tick without delaying expiry', () => {
    const onChange = vi.fn()
    const onEnd = vi.fn()
    mount(<VCountDown time={200} format="ss.SSS" onChange={onChange} onEnd={onEnd} />)
    vi.setSystemTime(49)
    advance(50)
    expect(onChange).toHaveBeenCalledExactlyOnceWith(101)
    advance(49)
    expect(onChange).toHaveBeenCalledOnce()
    advance(1)
    expect(onChange).toHaveBeenLastCalledWith(51)
    advance(50)
    expect(onChange).toHaveBeenLastCalledWith(1)
    expect(onEnd).not.toHaveBeenCalled()
    advance(1)
    expect(onChange).toHaveBeenLastCalledWith(0)
    expect(onEnd).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('retires a replaced callback and disables retained actions and timers after unmount', () => {
    const ref = createRef<CountDownInstance>()
    const onChange = vi.fn()
    const onEnd = vi.fn()
    const timers = vi.spyOn(globalThis, 'setTimeout')
    const page = mount(<VCountDown ref={ref} time={1000} onEnd={onEnd} />)
    const api = ref.current!
    const stale = timers.mock.calls.find(([, delay]) => delay === 1000)![0]
    advance(400)
    page.root.render(<VCountDown ref={ref} time={3000} autoStart={false} onChange={onChange} onEnd={onEnd} />)
    advance(2000)
    expect(page.nodes()[0].cn![0].v).toBe('00:00:03')
    act(() => { api.start() })
    advance(250)
    if (typeof stale !== 'function') { throw new TypeError('Expected a timer callback') }
    act(() => { stale() })
    expect(onChange).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(1)
    page.root.render(null)
    expect(ref.current).toBeNull()
    act(() => { api.reset(); api.start() })
    expect(vi.getTimerCount()).toBe(0)
    advance(4000)
    expect(onEnd).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('ends a started zero once even under effect replay and never starts a manual zero by itself', () => {
    const onEnd = vi.fn()
    const ref = createRef<CountDownInstance>()
    const page = mount(<StrictMode><VCountDown ref={ref} time={0} onEnd={onEnd} /></StrictMode>)
    expect(onEnd).toHaveBeenCalledOnce()
    act(() => { ref.current!.start(); ref.current!.start() })
    expect(onEnd).toHaveBeenCalledOnce()
    page.root.render(<StrictMode><VCountDown ref={ref} time={0} autoStart={false} onEnd={onEnd} /></StrictMode>)
    act(() => { ref.current!.reset() })
    expect(onEnd).toHaveBeenCalledOnce()
    act(() => { ref.current!.start(); ref.current!.start() })
    expect(onEnd).toHaveBeenCalledTimes(2)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('catches up on Activity reveal and does not replay an already completed run', () => {
    const onEnd = vi.fn()
    const render = (mode: 'visible' | 'hidden') => (
      <Activity mode={mode}><VCountDown time={4000} onEnd={onEnd} /></Activity>
    )
    const page = mount(render('visible'))
    advance(500)
    page.root.render(render('hidden'))
    advance(1800)
    page.root.render(render('visible'))
    expect(page.nodes()[0].cn![0].v).toBe('00:00:02')
    page.root.render(render('hidden'))
    advance(2000)
    expect(onEnd).not.toHaveBeenCalled()
    page.root.render(render('visible'))
    expect(page.nodes()[0].cn![0].v).toBe('00:00:00')
    page.root.render(render('hidden'))
    page.root.render(render('visible'))
    expect(onEnd).toHaveBeenCalledOnce()
  })

  it('notifies the completed round even if its final change starts the next round', () => {
    const ref = createRef<CountDownInstance>()
    const events: Array<number | string> = []
    const page = mount(
      <VCountDown
        ref={ref}
        time={1000}
        onChange={(remaining) => {
          events.push(remaining)
          if (remaining === 0 && events.length === 1) { ref.current!.reset() }
        }}
        onEnd={() => events.push('end')}
      />,
    )
    advance(1000)
    expect(events).toEqual([0, 'end'])
    expect(page.nodes()[0].cn![0].v).toBe('00:00:01')
    expect(vi.getTimerCount()).toBe(1)
    advance(1000)
    expect(events).toEqual([0, 'end', 0, 'end'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('leaves a callback-driven reset in charge of its own timer', () => {
    const ref = createRef<CountDownInstance>()
    const onEnd = vi.fn().mockImplementationOnce(() => ref.current!.reset())
    const page = mount(<VCountDown time={1000} onEnd={onEnd} ref={ref} />)
    advance(1000)
    expect(page.nodes()[0].cn![0].v).toBe('00:00:01')
    expect(vi.getTimerCount()).toBe(1)
    advance(1000)
    expect(page.nodes()[0].cn![0].v).toBe('00:00:00')
    expect(onEnd).toHaveBeenCalledTimes(2)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('starts a replacement at its full duration and lets a progress callback reset without a second clock', () => {
    const ref = createRef<CountDownInstance>()
    const onEnd = vi.fn()
    const onChange = vi.fn().mockImplementationOnce(() => ref.current!.reset())
    const page = mount(<VCountDown ref={ref} time={1000} onEnd={onEnd} />)
    advance(800)
    page.root.render(<VCountDown ref={ref} time={2000} onChange={onChange} onEnd={onEnd} />)
    advance(1000)
    expect(onChange).toHaveBeenCalledExactlyOnceWith(1000)
    expect(page.nodes()[0].cn![0].v).toBe('00:00:02')
    expect(vi.getTimerCount()).toBe(1)
    advance(1999)
    expect(onEnd).not.toHaveBeenCalled()
    advance(1)
    expect(onEnd).toHaveBeenCalledOnce()
  })

  it.each(['', 'invalid', 'ss.SSSS'])('rejects an unsupported format %s', (format) => {
    const page = mount(null)
    expect(() => act(() => { page.root.render(<VCountDown time={1000} format={format} />) })).toThrow(/format/)
    act(() => { page.root.render(null) })
  })

  it.each([-1, 0.1, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1])('rejects invalid time %s before scheduling', (time) => {
    const page = mount(null)
    expect(() => act(() => { page.root.render(<VCountDown time={time} />) })).toThrow(/time/)
    act(() => { page.root.render(null) })
    expect(vi.getTimerCount()).toBe(0)
  })
})
