// @vitest-environment node
import type { ReactMiniProgramRoot, SerializedHostNode } from '@weapp-vite/react'
import { Text } from '@weapp-vite/react'
import { describe, expect, it, vi } from 'vitest'
import { VElevator, VPullRefresh } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

interface ScrollPage {
  nodes: () => SerializedHostNode[]
  root: ReactMiniProgramRoot
}

function native(page: ScrollPage, node: SerializedHostNode, type: string, detail: Record<string, unknown>) {
  page.root.dispatchEvent({ type, currentTarget: { dataset: { sid: node.sid } }, detail })
}

describe('WeChat React pull refresh', () => {
  it('shares a native request until loading completes and ignores disabled or detached events', () => {
    const refresh = vi.fn()
    const list = (loading: boolean, disabled = false) => (
      <VPullRefresh height={240} loading={loading} loadingText="Updating" threshold={80} disabled={disabled} onRefresh={refresh}>
        <Text>Feed</Text>
      </VPullRefresh>
    )
    const page = mount(list(false))
    const area = () => page.nodes()[0]
    const pull = () => native(page, area(), 'refresherrefresh', { dy: 96 })
    expect(area().nn).toBe('varo-scroll-view')
    expect(area().st).toContain('height:240px')
    expect(area().p?.value).toMatchObject({ refresherEnabled: true, refresherThreshold: 80, refresherTriggered: false })
    pull()
    pull()
    page.root.render(list(true))
    expect(area().p?.value).toMatchObject({ refresherTriggered: true })
    expect(text(area())).toBe('FeedUpdating')
    native(page, area(), 'refresherrestore', {})
    pull()
    expect(refresh).toHaveBeenCalledExactlyOnceWith()
    page.root.render(list(false))
    expect(text(area())).toBe('Feed')
    expect(area().p?.value).toMatchObject({ refresherTriggered: false })
    pull()
    page.root.render(list(false, true))
    expect(area().p?.value).toMatchObject({ refresherEnabled: false })
    pull()
    const detached = area()
    page.root.render(null)
    native(page, detached, 'refresherrefresh', { dy: 100 })
    expect(refresh).toHaveBeenCalledTimes(2)
  })

  it('restores a rejected pull and rearms after native cancellation', () => {
    const refresh = vi.fn()
    const page = mount(<VPullRefresh style={{ height: '55vh' }} onRefresh={refresh} />)
    const area = () => page.nodes()[0]
    expect(area().st).toContain('height:55vh')
    for (const type of ['refresherrestore', 'refresherabort']) {
      native(page, area(), 'refresherrefresh', { dy: 90 })
      expect(area().p?.value).toMatchObject({ refresherTriggered: false })
      native(page, area(), type, {})
    }
    native(page, area(), 'refresherrefresh', { dy: 90 })
    expect(refresh).toHaveBeenCalledTimes(3)
  })
})

const indexes = [
  { title: 0, items: [{ id: 0, value: 0 }, 'Old Town'] },
  { title: '0', items: [{ id: 0, title: 'North' }] },
  { title: 'Z', items: [] },
] as const

function elevator(page: ScrollPage) {
  const content = () => page.nodes()[0].cn![0]
  const rail = () => page.nodes()[0].cn![1].cn!
  const active = () => rail().findIndex(button => button.cl?.includes('varo-active-true'))
  const scroll = (scrollTop: number) => native(page, content(), 'scroll', { scrollTop, scrollHeight: 548, scrollLeft: 0 })
  return { content, rail, active, scroll }
}

describe('WeChat React elevator', () => {
  it('maps typed rail titles to the rendered group heights, including the empty last group', () => {
    const change = vi.fn()
    const click = vi.fn()
    const page = mount(<VElevator indexes={indexes} defaultActiveIndex="0" onChange={change} onClickItem={click} />)
    const { content, rail, active } = elevator(page)
    expect(depth(page.nodes()[0])).toBeLessThanOrEqual(4)
    expect(content().nn).toBe('varo-scroll-view')
    expect(active()).toBe(1)
    const [first, second, last] = content().cn!
    expect(first.cn![0].st).toContain('height:36px')
    expect(first.cn![1].st).toContain('height:44px')
    expect(first.st).toContain('margin-bottom:10px')
    expect(content().p?.value).toMatchObject({ scrollTop: 134 })
    expect(text(first.cn![1])).toBe('0')
    page.dispatch(first.cn![1])
    page.dispatch(second.cn![1])
    expect(click.mock.calls).toEqual([[indexes[0].items[0], 0], [indexes[1].items[0], '0']])
    expect(click.mock.calls[1][0]).toBe(indexes[1].items[0])
    page.dispatch(rail()[1])
    page.dispatch(rail()[2])
    expect(content().p?.value).toMatchObject({ scrollTop: 224 })
    expect(last.st).toContain('min-height:324px')
    expect(content().st).toContain('height:324px')
    page.dispatch(rail()[0])
    expect(content().p?.value).toMatchObject({ scrollTop: 0 })
    expect(change.mock.calls).toEqual([['Z'], [0]])
  })

  it('tracks native crossings in both directions without snapping or repeating on the same section', () => {
    const change = vi.fn()
    const page = mount(<VElevator indexes={indexes} onChange={change} />)
    const { content, active, scroll } = elevator(page)
    scroll(133)
    expect(active()).toBe(0)
    scroll(142)
    expect(active()).toBe(1)
    expect(content().p?.value).toMatchObject({ scrollTop: 142 })
    scroll(223)
    scroll(224)
    expect(active()).toBe(2)
    scroll(134)
    scroll(0)
    expect(active()).toBe(0)
    expect(change.mock.calls).toEqual([['0'], ['Z'], ['0'], [0]])
  })

  it('keeps refused rail and native changes controlled, then retires replaced event targets', () => {
    const change = vi.fn()
    const click = vi.fn()
    const props = { indexes, onChange: change, onClickItem: click }
    const page = mount(<VElevator {...props} activeIndex={0} />)
    const { content, rail, active, scroll } = elevator(page)
    page.dispatch(rail()[2])
    scroll(160)
    expect(active()).toBe(0)
    expect(content().p?.value).toMatchObject({ scrollTop: 0 })
    page.root.render(<VElevator {...props} activeIndex="0" />)
    expect(active()).toBe(1)
    expect(content().p?.value).toMatchObject({ scrollTop: 134 })
    const stale = content()
    const oldIndex = rail()[0]
    const item = { id: 0, text: 'New Town' }
    page.root.render(<VElevator {...props} indexes={[{ title: 0, items: [item] }, indexes[1]]} activeIndex="0" />)
    page.dispatch(oldIndex)
    page.dispatch(stale.cn![0].cn![1])
    native(page, stale, 'scroll', { scrollTop: 0 })
    page.dispatch(content().cn![0].cn![1])
    expect(click).toHaveBeenCalledExactlyOnceWith(item, 0)
    expect(content().p?.value).toMatchObject({ scrollTop: 90 })
    expect(change.mock.calls).toEqual([['Z'], ['0']])
  })
})
