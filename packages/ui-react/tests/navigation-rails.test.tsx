// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { FixedNavItem } from '../src'
import { Text } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VFixedNav, VSideNavbar, VSideNavbarItem } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

describe('WeChat React fixed navigation', () => {
  const navList = [
    { id: 0, text: 'Map', icon: 'location' },
    { id: '0', text: 'Help', icon: 'info', num: 0 },
  ] as const satisfies readonly FixedNavItem[]

  it('selects from labels, badges and icons without closing or exposing raw icon names', () => {
    const select = vi.fn()
    const change = vi.fn()
    const page = mount(
      <VFixedNav position="left" activeText="Actions" navList={navList} onSelect={select} onVisibleChange={change} />,
    )
    const root = () => page.nodes()[0]
    expect(root().cl).toContain('varo-position-left')
    expect(text(root())).toBe('Actions')
    page.dispatch(root().cn![0])
    expect(depth(root())).toBeLessThanOrEqual(4)
    const [map, help] = root().cn![1].cn!
    expect([map, help].map(text)).toEqual(['Map', 'Help0'])
    expect(map.cn![0].st).toContain('data:image/svg+xml')
    page.dispatch(map.cn![0])
    page.dispatch(help.cn!.at(-1)!)
    page.dispatch(map.cn![1])
    expect(select.mock.calls).toEqual([[navList[0], 0], [navList[1], 1], [navList[0], 0]])
    expect(change).toHaveBeenCalledExactlyOnceWith(true)
    page.dispatch(root().cn![0])
    expect(text(root())).toBe('Actions')
    page.dispatch(help)
    expect(select).toHaveBeenCalledTimes(3)
    expect(change.mock.calls).toEqual([[true], [false]])
  })

  it('leaves controlled visibility to the caller and disables both trigger and actions', () => {
    const change = vi.fn()
    const select = vi.fn()
    const nav = (visible: boolean, disabled = false) => (
      <VFixedNav defaultVisible visible={visible} disabled={disabled} activeText="Go" navList={navList} onVisibleChange={change} onSelect={select} />
    )
    const page = mount(nav(false))
    const parts = () => page.nodes()[0].cn!
    page.dispatch(parts()[0])
    expect(text(page.nodes()[0])).toBe('Go')
    page.root.render(nav(true))
    page.dispatch(parts()[0])
    expect(text(parts()[1])).toBe('MapHelp0')
    page.root.render(nav(true, true))
    page.dispatch(parts()[0])
    page.dispatch(parts()[1].cn![0])
    expect(select).not.toHaveBeenCalled()
    expect(change.mock.calls).toEqual([[true], [false]])
  })

  it('retires queued taps across list replacements even with identical rows and missing IDs', () => {
    const select = vi.fn()
    const initial = [{ id: 1, text: 'Track' }, { text: 'Cancel' }]
    const replacement = [{ id: 1, text: 'Track' }, { text: 'Refund' }]
    const page = mount(<VFixedNav defaultVisible navList={initial} onSelect={select} />)
    const [track, cancel] = page.nodes()[0].cn![1].cn!
    page.root.render(<VFixedNav defaultVisible navList={replacement} onSelect={select} />)
    page.dispatch(track)
    page.dispatch(cancel.cn![0])
    page.dispatch(page.nodes()[0].cn![1].cn![0])
    expect(select).toHaveBeenCalledExactlyOnceWith(replacement[0], 0)
    expect(select.mock.calls[0][0]).toBe(replacement[0])
  })
})

describe('WeChat React side navigation', () => {
  it('retains typed local selection, ignores repeated and disabled taps and renders custom labels', () => {
    const change = vi.fn()
    const nav = (disabled: boolean) => (
      <VSideNavbar defaultValue="" disabled={disabled} onChange={change}>
        <VSideNavbarItem name="" title="All" />
        <VSideNavbarItem name={0} title="Number" />
        <VSideNavbarItem name="0" title="String" badge={0}><Text>Inbox</Text></VSideNavbarItem>
        <VSideNavbarItem name="locked" title="Locked" disabled />
      </VSideNavbar>
    )
    const page = mount(nav(false))
    const items = () => page.nodes()[0].cn!
    const active = () => items().filter(item => item.cl?.includes('varo-active-true')).map(text)
    expect(depth(page.nodes()[0])).toBeLessThanOrEqual(4)
    expect(active()).toEqual(['All'])
    page.dispatch(items()[3])
    page.dispatch(items()[1])
    expect(active()).toEqual(['Number'])
    page.dispatch(items()[2].cn![1])
    page.dispatch(items()[2])
    expect(active()).toEqual(['Inbox0'])
    page.root.render(nav(true))
    page.dispatch(items()[0])
    expect(active()).toEqual(['Inbox0'])
    page.root.render(nav(false))
    page.dispatch(items()[0])
    expect(change.mock.calls).toEqual([[0], ['0'], ['']])
  })

  it('waits for controlled changes and drops taps queued for a replaced typed name', () => {
    const change = vi.fn()
    const nav = (value: string | number, name: string | number) => (
      <VSideNavbar value={value} defaultValue="all" onChange={change}>
        <VSideNavbarItem name="all" title="All" />
        <VSideNavbarItem name={name} title="Recent" />
      </VSideNavbar>
    )
    const page = mount(nav(0, 0))
    const items = () => page.nodes()[0].cn!
    const recent = items()[1]
    page.dispatch(items()[0])
    expect(items()[1].cl).toContain('varo-active-true')
    page.root.render(nav('all', '0'))
    expect(items()[0].cl).toContain('varo-active-true')
    page.dispatch(recent)
    page.dispatch(items()[1])
    expect(change.mock.calls).toEqual([['all'], ['0']])
  })

  it('rejects an item without a side navigation root', () => {
    expect(() => act(() => { mount(<VSideNavbarItem name={0} />) })).toThrow('VSideNavbarItem must be used within VSideNavbar')
  })
})
