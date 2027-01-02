// @vitest-environment node
import type { ReactMiniProgramRoot, SerializedHostNode } from '@weapp-vite/react'
import { act } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { VInputNumber, VRate } from '../src'
import { mount } from './host'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function touch(root: ReactMiniProgramRoot, node: SerializedHostNode, type: string, x = 10, y = 20, identifier = 1) {
  const changedTouches = [{ identifier, clientX: x, clientY: y }]
  const touches = type === 'touchend' || type === 'touchcancel' ? [] : changedTouches
  const event = { type, currentTarget: { dataset: { sid: node.sid } }, changedTouches, touches }
  root.dispatchEvent(event)
}

function measureStars() {
  const stars = [20, 80, 140, 200, 260].map(left => ({ left, top: 0, width: 44, height: 44 }))
  const queries: Array<(rects: typeof stars) => void> = []
  const query = {
    selectAll: () => ({
      boundingClientRect: (callback: (rects: typeof stars) => void) => ({ exec: () => queries.push(callback) }),
    }),
  }
  vi.stubGlobal('wx', { createSelectorQuery: () => query })
  return { queries, stars }
}

function part(star: SerializedHostNode, name: string) {
  return star.cn!.find(node => node.cl?.split(' ').includes(`varo-rate__${name}`))!
}

describe('VRate precision and gestures', () => {
  it('routes half taps once, clears only on demand and keeps an exact fractional read-only score', () => {
    const change = vi.fn()
    const page = mount(<VRate allowHalf onChange={change} />)
    const third = () => page.nodes()[0].cn![2]
    page.dispatch(part(third(), 'half'))
    expect(part(third(), 'fraction').st).toContain('50%')
    page.dispatch(part(third(), 'half'))
    page.dispatch(third())
    page.root.render(<VRate allowHalf allowClear={false} onChange={change} />)
    page.dispatch(third())
    const old = part(third(), 'half')
    page.root.render(<VRate allowHalf readOnly swipeable value={2.25} onChange={change} />)
    expect(part(third(), 'fraction').st).toContain('68.75%')
    expect(part(third(), 'label').cn![0].v).toBe('2.25 分，已选')
    page.dispatch(third())
    page.root.render(<VRate allowHalf disabled swipeable onChange={change} />)
    page.dispatch(third())
    page.root.render(<VRate allowHalf onChange={change} />)
    page.dispatch(old)
    expect(change.mock.calls).toEqual([[2.5], [0], [3]])
  })

  it('previews a measured drag and commits only the owning finger, not a trailing tap or repeated drag', () => {
    const { queries, stars } = measureStars()
    const change = vi.fn()
    const page = mount(<VRate allowHalf swipeable defaultValue={1} onChange={change} />)
    const rate = () => page.nodes()[0]
    touch(page.root, rate(), 'touchstart', 38)
    touch(page.root, rate(), 'touchmove', 148)
    act(() => { queries[0](stars) })
    expect(part(rate().cn![2], 'fraction')).toBeDefined()
    touch(page.root, rate(), 'touchend', 50, 10, 2)
    expect(change).not.toHaveBeenCalled()
    touch(page.root, rate(), 'touchend', 202)
    expect(part(rate().cn![3], 'fraction')).toBeDefined()
    page.dispatch(rate().cn![0])
    touch(page.root, rate(), 'touchstart', 150)
    touch(page.root, rate(), 'touchend', 210)
    act(() => { queries[1](stars) })
    expect(change.mock.calls).toEqual([[3.5]])
  })

  it('discards vertical, cancelled and superseded gestures including late native measurements', () => {
    const { queries, stars } = measureStars()
    const change = vi.fn()
    const render = (value: number) => <VRate swipeable value={value} onChange={change} />
    const page = mount(render(1))
    const rate = page.nodes()[0]
    touch(page.root, rate, 'touchstart')
    touch(page.root, rate, 'touchmove', 12, 80)
    touch(page.root, rate, 'touchend', 210)
    expect(queries).toHaveLength(0)
    touch(page.root, rate, 'touchstart')
    touch(page.root, rate, 'touchmove', 150)
    touch(page.root, rate, 'touchcancel')
    touch(page.root, rate, 'touchstart')
    touch(page.root, rate, 'touchend', 280)
    page.root.render(render(3))
    act(() => { queries[1](stars); queries[0](stars) })
    expect(change).not.toHaveBeenCalled()
    touch(page.root, page.nodes()[0], 'touchstart', 280)
    touch(page.root, page.nodes()[0], 'touchend', -10)
    act(() => { queries[2](stars) })
    expect(change).toHaveBeenCalledExactlyOnceWith(1)
    expect(part(page.nodes()[0].cn![2], 'label').cn![0].v).toBe('3 分，已选')
  })
})

function decisions() {
  const requests: Array<{ accept: (ok: boolean) => void, reject: (error: Error) => void }> = []
  const check = vi.fn((_next: number, _current: number) => new Promise<boolean>((accept, reject) => {
    requests.push({ accept, reject })
  }))
  return { check, requests }
}

describe('VInputNumber approval and repeat', () => {
  it('validates normalized proposals once, ignores stale approvals and returns the field to its accepted number', async () => {
    const { check, requests } = decisions()
    const change = vi.fn()
    const reject = vi.fn()
    const page = mount(<VInputNumber defaultValue={1} precision={1} max={4} beforeChange={check} onChange={change} onReject={reject} />)
    const controls = () => page.nodes()[0].cn!
    page.dispatch(controls()[2])
    page.dispatch(controls()[1], 'input', '2.68')
    page.dispatch(controls()[1], 'change', '2.68')
    expect(check.mock.calls).toEqual([[2, 1], [2.7, 1]])
    expect(controls()[1].p?.value).toBe('1')
    await act(async () => { requests[1].accept(true) })
    await act(async () => { requests[0].accept(true) })
    expect(controls()[1].p?.value).toBe('2.7')
    page.dispatch(controls()[1], 'input', '20')
    const error = new Error('No stock')
    await act(async () => { requests[2].reject(error) })
    expect(reject).toHaveBeenCalledExactlyOnceWith(4, error)
    expect(controls()[1].p?.value).toBe('2.7')
    page.dispatch(controls()[0])
    page.dispatch(controls()[1], 'input', '2.7')
    await act(async () => { requests[3].accept(true) })
    expect(change.mock.calls).toEqual([[2.7]])
  })

  it('invalidates pending work across controlled replacements, locks, blank edits and removal', async () => {
    const { check, requests } = decisions()
    const change = vi.fn()
    const reject = vi.fn()
    const render = (value: number, disabled = false) => (
      <VInputNumber value={value} disabled={disabled} beforeChange={check} onChange={change} onReject={reject} />
    )
    const page = mount(render(2))
    const controls = () => page.nodes()[0].cn!
    page.dispatch(controls()[2])
    page.root.render(render(8))
    page.dispatch(controls()[2])
    page.root.render(render(8, true))
    page.dispatch(controls()[0])
    page.root.render(render(8))
    page.dispatch(controls()[2])
    page.dispatch(controls()[1], 'input', '')
    await act(async () => {
      requests[0].accept(true)
      requests[1].reject(new Error('retired'))
      requests[2].accept(true)
    })
    expect(controls()[1].p?.value).toBe('')
    page.dispatch(controls()[1], 'input', '9')
    page.root.render(null)
    await act(async () => { requests[3].accept(true) })
    expect(check.mock.calls).toEqual([[3, 2], [9, 8], [9, 8], [9, 8]])
    expect(change).not.toHaveBeenCalled()
    expect(reject).not.toHaveBeenCalled()
  })

  it('does not commit false or throwing checks, or write a controlled value the parent declined', () => {
    const change = vi.fn()
    const reject = vi.fn()
    const failure = new Error('Unavailable')
    const page = mount(
      <VInputNumber
        value={3}
        onChange={change}
        onReject={reject}
        beforeChange={(next) => { if (next === 2) { throw failure } return next < 4 }}
      />,
    )
    const controls = page.nodes()[0].cn!
    page.dispatch(controls[2])
    page.dispatch(controls[0])
    page.dispatch(controls[1], 'input', '1')
    expect(reject.mock.calls).toEqual([[4, undefined], [2, failure]])
    expect(change).toHaveBeenCalledExactlyOnceWith(1)
    expect(page.nodes()[0].cn![1].p?.value).toBe('3')
  })

  it('keeps short taps single and repeats from committed values up to the bound without an extra release tap', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const change = vi.fn()
    const page = mount(<VInputNumber longPress min={0} max={4} onChange={change} />)
    const controls = () => page.nodes()[0].cn!
    const plus = controls()[2]
    touch(page.root, plus, 'touchstart')
    act(() => { vi.advanceTimersByTime(499) })
    touch(page.root, plus, 'touchend')
    page.dispatch(plus.cn![0])
    expect(change.mock.calls).toEqual([[1]])
    touch(page.root, plus, 'touchstart')
    act(() => { vi.advanceTimersByTime(500) })
    act(() => { vi.advanceTimersByTime(150) })
    touch(page.root, plus, 'touchend')
    page.dispatch(plus.cn![0])
    expect(change.mock.calls).toEqual([[1], [2], [3]])
    touch(page.root, plus, 'touchstart')
    act(() => { vi.advanceTimersByTime(500) })
    expect(controls()[1].p?.value).toBe('4')
    expect(controls()[2].p?.disabled).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('stops timers and rejects stale taps on movement, interruption, locking and teardown', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const change = vi.fn()
    const render = (readOnly = false) => <VInputNumber longPress readOnly={readOnly} onChange={change} />
    const page = mount(render())
    const minus = page.nodes()[0].cn![0]
    for (const type of ['touchmove', 'touchcancel']) {
      touch(page.root, minus, 'touchstart')
      touch(page.root, minus, type, 20, 80)
      page.dispatch(minus)
      expect(vi.getTimerCount()).toBe(0)
    }
    touch(page.root, minus, 'touchstart')
    page.root.render(render(true))
    expect(vi.getTimerCount()).toBe(0)
    page.root.render(render())
    page.dispatch(minus)
    touch(page.root, page.nodes()[0].cn![0], 'touchstart')
    page.root.render(null)
    expect(vi.getTimerCount()).toBe(0)
    expect(change).not.toHaveBeenCalled()
  })

  it('pauses a controlled hold until the parent accepts the proposal and stops on rejection', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const change = vi.fn()
    const reject = vi.fn()
    const render = (value: number) => (
      <VInputNumber longPress value={value} beforeChange={async next => next <= 3} onChange={change} onReject={reject} />
    )
    const page = mount(render(2))
    const plus = page.nodes()[0].cn![2]
    touch(page.root, plus, 'touchstart')
    await act(async () => { vi.advanceTimersByTime(500) })
    expect(change).toHaveBeenCalledExactlyOnceWith(3)
    expect(page.nodes()[0].cn![1].p?.value).toBe('2')
    expect(vi.getTimerCount()).toBe(0)
    page.root.render(render(3))
    await act(async () => { vi.advanceTimersByTime(150) })
    expect(reject).toHaveBeenCalledExactlyOnceWith(4, undefined)
    expect(page.nodes()[0].cn![1].p?.value).toBe('3')
    expect(vi.getTimerCount()).toBe(0)
    touch(page.root, plus, 'touchend')
    page.dispatch(plus)
    expect(reject).toHaveBeenCalledOnce()
  })

  it('keeps a tap independent until a hold takes ownership of the same pending step', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const { check, requests } = decisions()
    const change = vi.fn()
    const reject = vi.fn()
    const page = mount(<VInputNumber longPress beforeChange={check} onChange={change} onReject={reject} />)
    const plus = page.nodes()[0].cn![2]
    page.dispatch(plus)
    touch(page.root, plus, 'touchstart')
    touch(page.root, plus, 'touchend')
    page.dispatch(plus)
    expect(check).toHaveBeenCalledExactlyOnceWith(1, 0)
    await act(async () => { requests[0].accept(true) })
    page.dispatch(plus)
    touch(page.root, plus, 'touchstart')
    act(() => { vi.advanceTimersByTime(500) })
    touch(page.root, plus, 'touchcancel')
    page.dispatch(plus)
    expect(check.mock.calls).toEqual([[1, 0], [2, 1], [2, 1]])
    await act(async () => {
      requests[1].accept(true)
      requests[2].reject(new Error('Cancelled hold'))
    })
    expect(change.mock.calls).toEqual([[1]])
    expect(reject).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('never overlaps repeated checks and retires a pending step on release', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const { check, requests } = decisions()
    const change = vi.fn()
    const page = mount(<VInputNumber longPress beforeChange={check} onChange={change} />)
    const plus = page.nodes()[0].cn![2]
    touch(page.root, plus, 'touchstart')
    act(() => { vi.advanceTimersByTime(1500) })
    expect(check).toHaveBeenCalledExactlyOnceWith(1, 0)
    await act(async () => { requests[0].accept(true) })
    touch(page.root, plus, 'touchend', 10, 20, 2)
    act(() => { vi.advanceTimersByTime(150) })
    expect(check).toHaveBeenLastCalledWith(2, 1)
    touch(page.root, plus, 'touchend')
    await act(async () => { requests[1].accept(true) })
    expect(change.mock.calls).toEqual([[1]])
    expect(vi.getTimerCount()).toBe(0)
  })
})
