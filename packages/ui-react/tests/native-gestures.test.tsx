// @vitest-environment node
import type { ReactMiniProgramRoot } from '@weapp-vite/react'
import { Button } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VRange, VSwipeCell } from '../src'
import { mount } from './host'

interface Page {
  root: ReactMiniProgramRoot
}

function slide(page: Page, type: 'changing' | 'change', value: number) {
  const slider = page.root.getSnapshot().cn[0].cn![0]
  page.root.dispatchEvent({ type, currentTarget: { dataset: { sid: slider.sid } }, detail: { value } })
}

function touch(page: Page, type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel', x: number, y = 10, identifier = 1) {
  const content = page.root.getSnapshot().cn[0].cn!.at(-1)!
  const changedTouches = [{ clientX: x, clientY: y, identifier }]
  const touches = type === 'touchend' || type === 'touchcancel' ? [] : changedTouches
  const event = { type, currentTarget: { dataset: { sid: content.sid } }, changedTouches, touches }
  page.root.dispatchEvent(event)
}

describe('native React range', () => {
  it('rejects adjacent ticks that collapse to the same JavaScript number', () => {
    expect(() => act(() => { mount(<VRange min={8} max={8.000000000000002} step={1e-15} />) })).toThrow(RangeError)
  })

  it('ignores a queued release superseded by a controlled replacement during drag', () => {
    const change = vi.fn()
    const page = mount(<VRange value={5} onChange={change} />)
    const old = page.nodes()[0].cn![0]
    slide(page, 'changing', 80)
    page.root.render(<VRange value={35} onChange={change} />)
    page.root.dispatchEvent({ type: 'change', currentTarget: { dataset: { sid: old.sid } }, detail: { value: 80 } })
    expect(change).not.toHaveBeenCalled()
    expect(page.nodes()[0].cn![0].p?.value).toMatchObject({ current: 35 })
    slide(page, 'change', 50)
    expect(change).toHaveBeenCalledExactlyOnceWith(50)
  })

  it.each(['echo', 'track tap'])('retires queued releases after a reset following a %s', (gesture) => {
    const change = vi.fn()
    const render = (value: number) => <VRange value={value} onChange={change} />
    const page = mount(render(5))
    const old = page.nodes()[0].cn![0]
    if (gesture === 'echo') {
      slide(page, 'changing', 80)
      page.root.render(render(80))
      expect(page.nodes()[0].cn![0].sid).toBe(old.sid)
    }
    page.root.render(render(35))
    page.root.dispatchEvent({ type: 'change', currentTarget: { dataset: { sid: old.sid } }, detail: { value: 90 } })
    expect(change).not.toHaveBeenCalled()
    expect(page.nodes()[0].cn![0].p?.value).toMatchObject({ current: 35 })
    slide(page, 'change', 50)
    expect(change).toHaveBeenCalledExactlyOnceWith(50)
  })

  it('snaps integer defaults, separates previews from commits and retains the last accepted endpoint', () => {
    const preview = vi.fn()
    const commit = vi.fn()
    const props = { min: -10, max: 20, step: 5, ariaLabel: 'Temperature', showValue: true, onChanging: preview, onChange: commit }
    const page = mount(<VRange {...props} defaultValue={13} />)
    const slider = () => page.nodes()[0].cn![0]
    expect(slider().nn).toBe('varo-slider')
    expect(slider().p?.value).toEqual({ min: -10, max: 20, step: 5, current: 15, disabled: false, showValue: true, ariaLabel: 'Temperature' })
    slide(page, 'changing', 15)
    slide(page, 'changing', 20)
    slide(page, 'changing', 20)
    expect(preview).toHaveBeenCalledExactlyOnceWith(20)
    expect(commit).not.toHaveBeenCalled()
    slide(page, 'change', 20)
    slide(page, 'change', 20)
    expect(commit).toHaveBeenCalledExactlyOnceWith(20)
    page.root.render(<VRange {...props} defaultValue={0} />)
    expect(slider().p?.value).toMatchObject({ current: 20 })
    slide(page, 'change', -10)
    expect(commit.mock.calls).toEqual([[20], [-10]])
    expect(slider().p?.value).toMatchObject({ current: -10 })
  })

  it('uses whole native ticks but displays and emits exact signed decimal values', () => {
    const preview = vi.fn()
    const commit = vi.fn()
    const page = mount(<VRange min={-0.3} max={0.3} step={0.1} defaultValue={-0.2} showValue onChanging={preview} onChange={commit} />)
    const children = () => page.nodes()[0].cn!
    expect(children()[0].p?.value).toMatchObject({ min: 0, max: 6, step: 1, current: 1, showValue: false })
    expect(children()[1].cn![0].v).toBe('-0.2')
    slide(page, 'changing', 4)
    expect(preview).toHaveBeenCalledExactlyOnceWith(0.1)
    expect(children()[1].cn![0].v).toBe('0.1')
    slide(page, 'change', 6)
    expect(commit).toHaveBeenCalledExactlyOnceWith(0.3)
    expect(children()[1].cn![0].v).toBe('0.3')
  })

  it('restores rejected drags and track taps and blocks stale, disabled and read-only events', () => {
    const commit = vi.fn()
    const preview = vi.fn()
    const props = { value: 0, defaultValue: 40, onChange: commit, onChanging: preview }
    const page = mount(<VRange {...props} />)
    const slider = () => page.nodes()[0].cn![0]
    slide(page, 'changing', 75)
    expect(slider().p?.value).toMatchObject({ current: 75 })
    slide(page, 'change', 75)
    expect(slider().p?.value).toMatchObject({ current: 0 })
    slide(page, 'change', 60)
    expect(slider().p?.value).toMatchObject({ current: 0 })
    const previous = slider().sid
    for (const lock of [{ disabled: true }, { readOnly: true }]) {
      page.root.render(<VRange {...props} {...lock} />)
      expect(slider().p?.value).toMatchObject({ disabled: true, current: 0 })
      slide(page, 'changing', 10)
      slide(page, 'change', 10)
    }
    page.root.render(<VRange {...props} value={35} />)
    page.root.dispatchEvent({ type: 'change', currentTarget: { dataset: { sid: previous } }, detail: { value: 90 } })
    expect(slider().p?.value).toMatchObject({ current: 35 })
    expect(commit.mock.calls).toEqual([[75], [60]])
    expect(preview).toHaveBeenCalledExactlyOnceWith(75)
  })
})

describe('native React swipe cell', () => {
  it('clamps the drag, snaps at the threshold, and closes through the action slot', () => {
    const change = vi.fn()
    const open = vi.fn()
    const close = vi.fn()
    const page = mount(
      <VSwipeCell
        leftWidth={80}
        rightWidth={100}
        threshold={0.5}
        left="Save"
        right={({ close }) => <Button onTap={close}>Remove</Button>}
        onChange={change}
        onOpen={open}
        onClose={close}
      >
        Row
      </VSwipeCell>,
    )
    const content = () => page.nodes()[0].cn![2]
    expect(content().nn).toBe('varo-touch-view')
    expect(content().cn![0].v).toBe('Row')
    touch(page, 'touchstart', 100)
    touch(page, 'touchmove', 139)
    touch(page, 'touchend', 139)
    expect(change).not.toHaveBeenCalled()
    touch(page, 'touchstart', 100)
    touch(page, 'touchmove', 140)
    expect(content().st).toContain('translate3d(40px, 0, 0)')
    touch(page, 'touchend', 140)
    expect(content().st).toContain('translate3d(80px, 0, 0)')
    touch(page, 'touchstart', 250)
    touch(page, 'touchmove', 20)
    expect(content().st).toContain('translate3d(-100px, 0, 0)')
    touch(page, 'touchend', 20)
    expect(open.mock.calls).toEqual([['left'], ['right']])
    page.dispatch(page.nodes()[0].cn![1].cn![0])
    expect(close).toHaveBeenCalledTimes(1)
    expect(change.mock.calls).toEqual([['left'], ['right'], [null]])
    expect(content().st).toContain('translate3d(0px, 0, 0)')
  })

  it('keeps null controlled and cancels a drag on interruption, disabling or an external side change', () => {
    const change = vi.fn()
    const props = { leftWidth: 80, rightWidth: 60, onChange: change }
    const page = mount(<VSwipeCell {...props} value={null} defaultValue="left" />)
    const content = () => page.nodes()[0].cn![2]
    expect(content().st).toContain('translate3d(0px, 0, 0)')
    touch(page, 'touchstart', 0)
    touch(page, 'touchmove', 40)
    touch(page, 'touchend', 40)
    expect(content().st).toContain('translate3d(0px, 0, 0)')
    touch(page, 'touchstart', 100)
    touch(page, 'touchmove', 50)
    touch(page, 'touchcancel', 50)
    expect(content().st).toContain('translate3d(0px, 0, 0)')
    touch(page, 'touchstart', 100)
    touch(page, 'touchmove', 50)
    page.root.render(<VSwipeCell {...props} value={null} disabled />)
    expect(content().st).toContain('translate3d(0px, 0, 0)')
    touch(page, 'touchstart', 100)
    page.root.render(<VSwipeCell {...props} value={null} />)
    touch(page, 'touchend', 20)
    touch(page, 'touchstart', 50)
    touch(page, 'touchmove', 100)
    page.root.render(<VSwipeCell {...props} value="right" />)
    touch(page, 'touchend', 100)
    expect(content().st).toContain('translate3d(-60px, 0, 0)')
    expect(change).toHaveBeenCalledExactlyOnceWith('left')
  })

  it('gates retained slot actions against the latest state and stops them after removal', () => {
    const change = vi.fn()
    let close: () => void
    const page = mount(
      <VSwipeCell defaultValue="right" rightWidth={60} onChange={change}>
        {(actions) => {
          close = actions.close
          return <Button onTap={() => actions.open('right')}>Show actions</Button>
        }}
      </VSwipeCell>,
    )
    page.dispatch(page.nodes()[0].cn![1].cn![0])
    page.root.render(<VSwipeCell disabled rightWidth={60} onChange={change} />)
    close!()
    expect(change).not.toHaveBeenCalled()
    page.root.render(<VSwipeCell rightWidth={60} onChange={change} />)
    close!()
    expect(change).toHaveBeenCalledExactlyOnceWith(null)
    page.root.render(<VSwipeCell value="right" rightWidth={60} onChange={change} />)
    page.root.render(null)
    close!()
    expect(change).toHaveBeenCalledTimes(1)
  })

  it('locks out vertical scrolls and ignores another finger ending while the owner keeps moving', () => {
    const change = vi.fn()
    const page = mount(<VSwipeCell leftWidth={80} rightWidth={60} onChange={change} />)
    const content = () => page.nodes()[0].cn![2]
    touch(page, 'touchstart', 100)
    touch(page, 'touchmove', 112, 70)
    touch(page, 'touchend', 180, 70)
    expect(change).not.toHaveBeenCalled()
    touch(page, 'touchstart', 100)
    touch(page, 'touchmove', 65)
    const owner = { identifier: 1, clientX: 65, clientY: 10 }
    const other = { identifier: 2, clientX: 200, clientY: 10 }
    for (const type of ['touchstart', 'touchmove', 'touchend']) {
      const touches = type === 'touchend' ? [owner] : [other, owner]
      page.root.dispatchEvent({ type, currentTarget: { dataset: { sid: content().sid } }, detail: { touches, changedTouches: [other] } })
    }
    expect(content().st).toContain('translate3d(-35px, 0, 0)')
    expect(change).not.toHaveBeenCalled()
    page.root.dispatchEvent({ type: 'touchend', currentTarget: { dataset: { sid: content().sid } }, detail: { changedTouches: [owner] } })
    expect(change).toHaveBeenCalledExactlyOnceWith('right')
    expect(content().st).toContain('translate3d(-60px, 0, 0)')
  })
})
