// @vitest-environment node
import { Button, Text, View } from '@weapp-vite/react'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { VEmpty, VNoticeBar, VSkeleton } from '../src'
import { mount } from './host'

describe('WeChat React status components', () => {
  it('requests dismissal before delivering the close tap and leaves controlled visibility to the owner', () => {
    const outside = vi.fn()
    const change = vi.fn()
    const close = vi.fn()
    const props = { closeable: true, text: 'Offline', onVisibleChange: change, onClose: close }
    const page = mount(<View onTap={outside}><VNoticeBar {...props} visible /></View>)
    const dismiss = page.nodes()[0].cn![0].cn!.at(-1)!
    page.dispatch(dismiss)
    expect(change).toHaveBeenCalledExactlyOnceWith(false)
    expect(change).toHaveBeenCalledBefore(close)
    expect(close).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      type: 'tap',
      nativeEvent: expect.objectContaining({ currentTarget: { dataset: { sid: dismiss.sid } } }),
    }))
    expect(outside).not.toHaveBeenCalled()
    expect(page.nodes()[0].cn![0].cn!.at(-1)?.sid).toBe(dismiss.sid)
    page.root.render(<View onTap={outside}><VNoticeBar {...props} visible={false} /></View>)
    expect(page.nodes()[0].cn).toBeUndefined()
    page.dispatch(dismiss)
    expect(change).toHaveBeenCalledTimes(1)
    expect(close).toHaveBeenCalledTimes(1)
  })

  it('keeps an uncontrolled notice dismissed across updates and starts hidden when requested', () => {
    const change = vi.fn()
    const page = mount(<VNoticeBar closeable text="Offline" onVisibleChange={change} />)
    page.dispatch(page.nodes()[0].cn!.at(-1)!)
    expect(page.nodes()).toEqual([])
    expect(change).toHaveBeenCalledExactlyOnceWith(false)
    page.root.render(<VNoticeBar defaultVisible text="Connected" />)
    expect(page.nodes()).toEqual([])
    page.root.render(<VNoticeBar key="next" defaultVisible={false} text="New notice" />)
    expect(page.nodes()).toEqual([])
  })

  it('lets slots replace notice defaults and gives wrapping priority over scrolling', () => {
    const action = vi.fn()
    const close = vi.fn()
    const page = mount(
      <VNoticeBar
        icon={<Text>News</Text>}
        action={<Button onTap={action}>Read</Button>}
        text="Fallback"
        scrollable
        wrapable
        closeable
        onClose={close}
      >
        {0}
      </VNoticeBar>,
    )
    const [icon, viewport, button] = page.nodes()[0].cn!
    expect(icon.cn![0].v).toBe('News')
    expect(viewport.cn![0].cl).not.toContain('varo-notice-bar__content--scrolling')
    expect(viewport.cn![0].cn![0].v).toBe('0')
    expect(button.cn![0].v).toBe('Read')
    expect(page.nodes()[0].cn).toHaveLength(3)
    page.dispatch(button)
    expect(action).toHaveBeenCalledTimes(1)
    expect(close).not.toHaveBeenCalled()
    page.root.render(<VNoticeBar text="Fallback" scrollable />)
    const content = page.nodes()[0].cn![1].cn![0]
    expect(content.cl).toContain('varo-notice-bar__content--scrolling')
    expect(content.cn![0].v).toBe('Fallback')
  })

  it('replaces the empty visual and lets the caller own recovery, including removal of the old action', () => {
    const reset = vi.fn()
    const page = mount(
      <VEmpty visual={<Text>Filters</Text>} title={0} description={<Text>No matches</Text>}>
        <Button onTap={reset}>Reset</Button>
      </VEmpty>,
    )
    const [visual, title, description, action] = page.nodes()[0].cn!
    expect(visual.cn![0].cn![0].v).toBe('Filters')
    expect(title.cn![0].v).toBe('0')
    expect(description.cn![0].cn![0].v).toBe('No matches')
    const button = action.cn![0]
    page.dispatch(button)
    expect(reset).toHaveBeenCalledTimes(1)
    page.root.render(<VEmpty />)
    const empty = page.nodes()[0].cn!
    expect(empty).toHaveLength(2)
    expect(empty[0].cn![0].cl).toBe('varo-empty__icon')
    expect(empty[1].cn![0].v).toBe('暂无数据')
    page.dispatch(button)
    expect(reset).toHaveBeenCalledTimes(1)
  })

  it('cancels short loads and restarts the delay without stale reveals, including after a visible skeleton', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    onTestFinished(() => { vi.useRealTimers() })
    const page = mount(<VSkeleton delay={80}>Waiting</VSkeleton>)
    const current = () => page.nodes()[0]
    expect(current().cn).toBeUndefined()
    await vi.advanceTimersByTimeAsync(40)
    page.root.render(<VSkeleton loading={false} contentFade={false}>Ready</VSkeleton>)
    expect(current().cn![0].v).toBe('Ready')
    expect(current().cl).not.toContain('varo-fade-true')
    expect(vi.getTimerCount()).toBe(0)

    page.root.render(<VSkeleton delay={80} />)
    await vi.advanceTimersByTimeAsync(40)
    expect(current().cl).toContain('varo-state-pending')
    page.root.render(<VSkeleton delay={120} />)
    await vi.advanceTimersByTimeAsync(119)
    expect(current().cn).toBeUndefined()
    await vi.advanceTimersByTimeAsync(1)
    expect(vi.getTimerCount()).toBe(0)
    await vi.waitFor(() => expect(current().cl).toContain('varo-state-visible'))
    page.root.render(<VSkeleton delay={60} />)
    expect(current().cl).toContain('varo-state-pending')
    expect(vi.getTimerCount()).toBe(1)
    page.root.render(null)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('shows immediate media, trims fractional rows, and replaces placeholders with loaded content', () => {
    const page = mount(
      <VSkeleton delay={0} media="video" mediaRatio="4 / 3" title={false} rows={2.9} avatar round animated={false} />,
    )
    const [skeleton] = page.nodes()
    expect(skeleton.cl).not.toContain('varo-animated-true')
    expect(skeleton.cl).toContain('varo-round-true')
    const [media, body] = skeleton.cn!
    expect(media.cl).toContain('varo-kind-video')
    expect(media.st).toBe('aspect-ratio:4 / 3')
    const [avatar, content] = body.cn!
    expect(avatar.cl).toBe('varo-skeleton__avatar')
    expect(content.cn!.map(row => row.st)).toEqual([undefined, 'width:64%'])
    page.root.render(<VSkeleton delay={-1} rows={-2} />)
    const lines = page.nodes()[0].cn![0].cn![0].cn!
    expect(lines.map(line => line.cl)).toEqual(['varo-skeleton__title'])
    page.root.render(<VSkeleton loading={false}><Text>Ready</Text></VSkeleton>)
    expect(page.nodes()[0].cl).toContain('varo-fade-true')
    expect(page.nodes()[0].cn![0].cn![0].v).toBe('Ready')
  })
})
