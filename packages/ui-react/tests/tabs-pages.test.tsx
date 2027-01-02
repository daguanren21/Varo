// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import { describe, expect, it, vi } from 'vitest'
import { VPagination, VTab, VTabs } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

describe('WeChat React navigation', () => {
  it('distinguishes typed names and emits only a click on reselection and nothing on disabled tabs', () => {
    const events: unknown[] = []
    const page = mount(
      <VTabs defaultActive={0} onChange={name => events.push(name)} onClickTab={tab => events.push(tab)}>
        <VTab name={0} title="Number">Numeric panel</VTab>
        <>
          <VTab name="0" title="String">String panel</VTab>
          <VTab name="" title="Empty">Empty panel</VTab>
        </>
        <VTab name="locked" title="Locked" disabled>Locked panel</VTab>
      </VTabs>,
    )
    const tap = (title: string) => page.dispatch(page.nodes()[0].cn![0].cn!.find(tab => text(tab) === title)!)
    const panels = () => page.nodes()[0].cn!.slice(1).map(text)
    expect(panels()).toEqual(['Numeric panel'])
    tap('Locked')
    tap('Number')
    tap('String')
    expect(panels()).toEqual(['String panel'])
    tap('Empty')
    expect(panels()).toEqual(['Empty panel'])
    expect(events).toEqual([
      { name: 0, title: 'Number' },
      '0',
      { name: '0', title: 'String' },
      '',
      { name: '', title: 'Empty' },
    ])
  })

  it('keeps navigation-only tabs controlled and blocks all taps when disabled', () => {
    const change = vi.fn()
    const click = vi.fn()
    const tabs = (active: string | number, disabled = false) => (
      <VTabs active={active} defaultActive={0} type="card" disabled={disabled} onChange={change} onClickTab={click}>
        <VTab name="" title="All" />
        <VTab name={0} title="New" />
      </VTabs>
    )
    const page = mount(tabs(''))
    const titles = () => page.nodes()[0].cn![0].cn!
    page.dispatch(titles()[1])
    expect(titles()[0].cl).toContain('varo-active-true')
    page.root.render(tabs(0, true))
    expect(titles()[1].cl).toContain('varo-active-true')
    page.dispatch(titles()[0])
    expect(change).toHaveBeenCalledExactlyOnceWith(0)
    expect(click).toHaveBeenCalledExactlyOnceWith({ name: 0, title: 'New' })
  })

  it('moves the page window without re-emitting the current page or crossing either boundary', () => {
    const change = vi.fn()
    const page = mount(<VPagination defaultValue={20} pageCount={40} onChange={change} />)
    const controls = () => page.nodes()[0].cn!
    const item = (number: number) => controls().find(node => text(node) === String(number))!
    page.dispatch(item(20))
    page.dispatch(item(40))
    page.dispatch(controls().at(-1)!)
    expect(item(40).cl).toContain('varo-active-true')
    page.dispatch(item(39))
    page.dispatch(item(1))
    page.dispatch(controls()[0])
    expect(item(1).cl).toContain('varo-active-true')
    page.root.render(<VPagination pageCount={40} disabled onChange={change} />)
    page.dispatch(item(2))
    page.dispatch(controls().at(-1)!)
    expect(change.mock.calls).toEqual([[40], [39], [1]])
  })

  it('reconciles an uncontrolled page on shrink without emitting or restoring the stale page on growth', () => {
    const change = vi.fn()
    const pager = (pageCount: number) => <VPagination mode="simple" defaultValue={5} pageCount={pageCount} onChange={change} />
    const page = mount(pager(6))
    const buttons = () => page.nodes()[0].cn!
    page.root.render(pager(2))
    expect(text(buttons()[1])).toBe('2/2')
    page.root.render(pager(6))
    expect(text(buttons()[1])).toBe('2/6')
    expect(change).not.toHaveBeenCalled()
    page.dispatch(buttons()[0])
    expect(change).toHaveBeenCalledExactlyOnceWith(1)
    page.root.render(pager(0))
    expect(text(buttons()[1])).toBe('0/0')
    page.root.render(pager(3))
    expect(text(buttons()[1])).toBe('1/3')
  })

  it('does not rewrite a controlled page or request a page when none are available', () => {
    const change = vi.fn()
    const pager = (value: number, pageCount: number) => (
      <VPagination mode="simple" value={value} defaultValue={2} pageCount={pageCount} onChange={change} />
    )
    const page = mount(pager(1, 2))
    const controls = () => page.nodes()[0].cn!
    page.dispatch(controls()[2])
    expect(text(controls()[1])).toBe('1/2')
    page.root.render(pager(2, 2))
    expect(text(controls()[1])).toBe('2/2')
    page.dispatch(controls()[2])
    page.root.render(pager(0, 0))
    expect(text(controls()[1])).toBe('0/0')
    page.dispatch(controls()[0])
    page.dispatch(controls()[2])
    expect(change).toHaveBeenCalledExactlyOnceWith(2)
  })
})
