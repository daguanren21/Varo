// @vitest-environment node
import { Text } from '@weapp-vite/react'
import { describe, expect, it, vi } from 'vitest'
import { VNavbar, VTabbar, VTabbarItem } from '../src'
import { mount } from './host'

describe('WeChat React navigation', () => {
  it('routes taps on the back arrow and custom right content to distinct native handlers', () => {
    const back = vi.fn()
    const more = vi.fn()
    const page = mount(
      <VNavbar
        title="Order"
        leftArrow
        leftText="Back"
        rightText="More"
        right={<Text>Details</Text>}
        onClickLeft={back}
        onClickRight={more}
      />,
    )
    const [left, title, right] = page.nodes()[0].cn!
    page.dispatch(title)
    page.dispatch(left.cn![0])
    expect(back).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'tap' }))
    expect(more).not.toHaveBeenCalled()
    expect(right.cn![0].cn![0].v).toBe('Details')
    page.dispatch(right.cn![0])
    expect(more).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'tap' }))
    expect(back).toHaveBeenCalledTimes(1)
  })

  it('retains the supplied numeric selection after a rejected change to its string counterpart', () => {
    const change = vi.fn()
    const tabs = (value: string | number) => (
      <VTabbar value={value} onChange={change}>
        <VTabbarItem name={0}>Home</VTabbarItem>
        <VTabbarItem name="0" badge={0}>Inbox</VTabbarItem>
      </VTabbar>
    )
    const page = mount(tabs(0))
    const items = () => page.nodes()[0].cn!
    const badge = items()[1].cn!.at(-1)!
    expect(badge.cn![0].v).toBe('0')
    page.dispatch(badge)
    page.dispatch(items()[0])
    expect(change).toHaveBeenCalledExactlyOnceWith('0')
    expect(items()[0].cl).toContain('varo-active-true')
    page.root.render(tabs('0'))
    expect(items()[1].cl).toContain('varo-active-true')
    page.dispatch(items()[1])
    expect(change).toHaveBeenCalledTimes(1)
  })

  it('suppresses re-selection and disabled taps without discarding an uncontrolled selection', () => {
    const change = vi.fn()
    const tabs = (disabled: boolean) => (
      <VTabbar defaultValue="" disabled={disabled} onChange={change}>
        <VTabbarItem name="">Home</VTabbarItem>
        <VTabbarItem name={1} disabled>Orders</VTabbarItem>
        <VTabbarItem name={2} dot>Inbox</VTabbarItem>
      </VTabbar>
    )
    const page = mount(tabs(false))
    const items = () => page.nodes()[0].cn!
    for (const index of [0, 1, 2, 2]) { page.dispatch(items()[index]) }
    page.root.render(tabs(true))
    page.dispatch(items()[0])
    expect(change).toHaveBeenCalledExactlyOnceWith(2)
    page.root.render(tabs(false))
    expect(items()[2].cl).toContain('varo-active-true')
    page.dispatch(items()[0])
    expect(change.mock.calls).toEqual([[2], ['']])
  })
})
