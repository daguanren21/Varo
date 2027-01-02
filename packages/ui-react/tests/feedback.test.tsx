// @vitest-environment node
import { Text, View } from '@weapp-vite/react'
import { act, StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { VNotify, VTextEllipsis, VTransition } from '../src'
import { mount } from './host'

beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] }) })
afterEach(() => { vi.useRealTimers() })

function advance(ms: number) {
  act(() => { vi.advanceTimersByTime(ms) })
}

it('rejects unsupported timer delays and fractional line counts before scheduling or styling', () => {
  expect(() => act(() => { mount(<VNotify defaultVisible message="Hold" duration={2147483648} />) })).toThrow(/duration/)
  expect(() => act(() => { mount(<VTransition visible duration={-1} />) })).toThrow(/duration/)
  expect(() => act(() => { mount(<VTextEllipsis rows={1.5} text="Route" />) })).toThrow(/rows/)
  expect(vi.getTimerCount()).toBe(0)
})

describe('WeChat React top notifications', () => {
  it('replaces the deadline and close target, but not the deadline on a callback update', () => {
    const retired = vi.fn()
    const close = vi.fn()
    const change = vi.fn()
    const props = { duration: 100, defaultVisible: true, onVisibleChange: change }
    const page = mount(<VNotify {...props} message="First" onClose={retired} />)
    const stale = page.nodes()[0].cn![1]
    advance(70)
    page.root.render(<VNotify {...props} message="Next" onClose={retired} />)
    page.dispatch(stale)
    advance(70)
    expect(page.nodes()[0].cn![0].cn![0].v).toBe('Next')
    page.root.render(<VNotify {...props} message="Next" onClose={close} />)
    advance(29)
    expect(change).not.toHaveBeenCalled()
    advance(1)
    expect(page.nodes()).toEqual([])
    expect(change).toHaveBeenCalledExactlyOnceWith(false)
    expect(close).toHaveBeenCalledExactlyOnceWith('timeout')
    expect(retired).not.toHaveBeenCalled()
  })

  it('keeps a refused manual dismissal visible without a second timeout request', () => {
    const outside = vi.fn()
    const close = vi.fn()
    const change = vi.fn()
    const render = (visible: boolean) => (
      <View onTap={outside}>
        <VNotify visible={visible} defaultVisible message={0} type="success" duration={80} closeText="Dismiss" onClose={close} onVisibleChange={change} />
      </View>
    )
    const page = mount(render(false))
    expect(page.nodes()[0].cn).toBeUndefined()
    page.root.render(render(true))
    const [message, button] = page.nodes()[0].cn![0].cn!
    expect(message.cn![0].v).toBe('0')
    expect(button.cn![0].v).toBe('Dismiss')
    page.dispatch(button)
    advance(100)
    expect(page.nodes()[0].cn![0].cl).toContain('varo-notify--success')
    page.root.render(render(false))
    page.dispatch(button)
    expect(change).toHaveBeenCalledExactlyOnceWith(false)
    expect(change).toHaveBeenCalledBefore(close)
    expect(close).toHaveBeenCalledExactlyOnceWith('manual')
    expect(outside).not.toHaveBeenCalled()
  })

  it('supports persistent notifications and cancels pending work on hide and teardown', () => {
    const close = vi.fn()
    const page = mount(<VNotify defaultVisible message="Hold" duration={0} onClose={close} />)
    expect(vi.getTimerCount()).toBe(0)
    page.dispatch(page.nodes()[0].cn![1])
    expect(page.nodes()).toEqual([])
    const pending = <VNotify visible message="Hold" duration={50} closeable={false} onClose={close} />
    page.root.render(pending)
    expect(page.nodes()[0].cn).toHaveLength(1)
    advance(25)
    page.root.render(<VNotify visible message="" onClose={close} />)
    expect(page.nodes()).toEqual([])
    expect(vi.getTimerCount()).toBe(0)
    page.root.render(pending)
    page.root.render(null)
    expect(vi.getTimerCount()).toBe(0)
    advance(100)
    expect(close).toHaveBeenCalledExactlyOnceWith('manual')
  })
})

describe('WeChat React text disclosure', () => {
  const text = 'A\u0301\n𠮷野家\nThird line'

  it('keeps the entire Unicode text through clamp changes and rejects retired controls', () => {
    const change = vi.fn()
    const page = mount(<VTextEllipsis text={text} rows={1} onExpandedChange={change} />)
    const parts = () => page.nodes()[0].cn!
    const [content, expand] = parts()
    expect(content.cn![0].v).toBe(text)
    expect(content.st).toContain('-webkit-line-clamp:1')
    expect(expand.nn).toBe('button')
    expect(expand.cn![0].v).toBe('展开')
    page.dispatch(expand)
    page.dispatch(expand)
    expect(parts()[0].cn![0].v).toBe(text)
    expect(parts()[0].cl).not.toContain('clamped')
    expect(parts()[1].cn![0].v).toBe('收起')
    page.dispatch(parts()[1])
    expect(parts()[0].cl).toContain('clamped')
    expect(change.mock.calls).toEqual([[true], [false]])
  })

  it('follows the owner, ignores disabled and replaced text taps, and omits empty disclosures', () => {
    const change = vi.fn()
    const props = { text, expanded: false, defaultExpanded: true, expandText: 'Read', collapseText: 'Less', onExpandedChange: change }
    const page = mount(<VTextEllipsis {...props} disabled />)
    const toggle = () => page.nodes()[0].cn![1]
    const disabled = toggle()
    page.dispatch(disabled)
    page.root.render(<VTextEllipsis {...props} />)
    page.dispatch(disabled)
    const read = toggle()
    page.dispatch(read)
    expect(toggle().cn![0].v).toBe('Read')
    page.root.render(<VTextEllipsis {...props} text="Replacement" />)
    page.dispatch(read)
    page.root.render(<VTextEllipsis {...props} expanded />)
    expect(toggle().cn![0].v).toBe('Less')
    page.root.render(<VTextEllipsis {...props} text="" />)
    expect(toggle()).toBeUndefined()
    expect(change).toHaveBeenCalledExactlyOnceWith(true)
  })
})

describe('WeChat React transition', () => {
  it('retargets a fade in place, cancels interrupted callbacks and eventually unmounts', () => {
    const enter = vi.fn()
    const leave = vi.fn()
    const render = (visible: boolean) => (
      <VTransition visible={visible} duration={100} onAfterEnter={enter} onAfterLeave={leave}>
        <Text>Route</Text>
      </VTransition>
    )
    const page = mount(render(true))
    const panel = () => page.nodes()[0]
    expect(panel().cl).toContain('varo-transition--enter-from')
    const child = panel().cn![0].sid
    act(() => { vi.advanceTimersToNextTimer() })
    expect(panel().cl).toMatch(/\bvaro-transition--enter$/)
    advance(40)
    page.root.render(render(false))
    expect(panel().cl).toContain('varo-transition--leave')
    advance(30)
    page.root.render(render(true))
    advance(99)
    expect(panel().cn![0].sid).toBe(child)
    expect(leave).not.toHaveBeenCalled()
    expect(enter).not.toHaveBeenCalled()
    advance(1)
    expect(panel().cl).toContain('varo-transition--entered')
    expect(enter).toHaveBeenCalledOnce()
    page.root.render(render(false))
    advance(100)
    expect(page.nodes()).toEqual([])
    expect(leave).toHaveBeenCalledOnce()
  })

  it('settles reduced motion synchronously, keeps optional children and cancels in-flight teardown', () => {
    const enter = vi.fn()
    const leave = vi.fn()
    const render = (visible: boolean, reducedMotion: boolean) => (
      <StrictMode>
        <VTransition visible={visible} reducedMotion={reducedMotion} unmountOnExit={false} onAfterEnter={enter} onAfterLeave={leave}>
          <Text>Route</Text>
        </VTransition>
      </StrictMode>
    )
    const page = mount(render(false, true))
    const panel = () => page.nodes()[0]
    const child = panel().cn![0].sid
    expect(leave).not.toHaveBeenCalled()
    page.root.render(render(true, true))
    expect(panel().cl).toContain('varo-transition--entered')
    page.root.render(render(false, false))
    expect(panel().cl).toContain('varo-transition--leave')
    page.root.render(render(false, true))
    expect(panel().cl).toContain('varo-transition--hidden')
    expect(panel().cn![0].sid).toBe(child)
    expect(vi.getTimerCount()).toBe(0)
    page.root.render(render(true, false))
    page.root.render(null)
    expect(vi.getTimerCount()).toBe(0)
    advance(500)
    expect(enter).toHaveBeenCalledOnce()
    expect(leave).toHaveBeenCalledOnce()
  })
})
