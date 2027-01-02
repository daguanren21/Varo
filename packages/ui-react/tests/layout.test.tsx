// @vitest-environment node
import { Text } from '@weapp-vite/react'
import { describe, expect, it, vi } from 'vitest'
import { VCol, VGrid, VGridItem, VRow, VSafeArea, VSticky } from '../src'
import { mount } from './host'

describe('WeChat React grid', () => {
  it('delivers native button taps from child content but ignores disabled and display-only items', () => {
    const click = vi.fn()
    const grid = (disabled: boolean) => (
      <VGrid clickable disabled={disabled} columnNum="3" gutter={8} style="padding:4px">
        <VGridItem icon={<Text>Inbox</Text>} badge={0} text="New" onClick={click} />
        <VGridItem disabled badge="12" text="Archive" onClick={click} />
        <VGridItem clickable={false} dot onClick={click}>Updates</VGridItem>
      </VGrid>
    )
    const page = mount(grid(false))
    const [root] = page.nodes()
    expect(root.st).toContain('--varo-grid-columns:3;--varo-grid-gutter:8px;padding:4px')
    const [inbox, archive, updates] = root.cn!
    expect(inbox.nn).toBe('button')
    const [icon, badge] = inbox.cn![0].cn!
    expect(icon.cn![0].v).toBe('Inbox')
    expect(badge.cn![0].v).toBe('0')
    expect(inbox.cn![1].v).toBe('New')
    expect(archive.p?.disabled).toBe(true)
    expect(archive.cn![0].cn![0].cl).toContain('varo-wide-true')
    expect(updates.nn).toBe('view')
    expect(updates.cn![0].cn![0].cl).toBe('varo-grid__dot')
    page.dispatch(badge)
    page.dispatch(archive)
    page.dispatch(updates)
    expect(click).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'tap' }))
    page.root.render(grid(true))
    const first = page.nodes()[0].cn![0]
    expect(first.p?.disabled).toBe(true)
    page.dispatch(first)
    expect(click).toHaveBeenCalledTimes(1)
  })

  it('scopes span, direction and interaction to the closest grid and honors explicit overrides', () => {
    const click = vi.fn()
    const page = mount(
      <VGrid columnNum={2} gutter={12} direction="horizontal" border={false} center={false} square disabled>
        <VGridItem span={9}>
          <VGrid columnNum="3.8" clickable={false}>
            <VGridItem span="9" clickable onClick={click} text="Open" />
            <VGridItem span={-1} onClick={click}>Read only</VGridItem>
          </VGrid>
        </VGridItem>
      </VGrid>,
    )
    const [outer] = page.nodes()
    expect(outer.cl).toContain('varo-border-false')
    expect(outer.cl).toContain('varo-center-false')
    expect(outer.cl).toContain('varo-square-true')
    const [container] = outer.cn!
    expect(container.cl).toContain('varo-direction-horizontal')
    expect(container.st).toContain('--varo-grid-item-span:2')
    const [inner] = container.cn!
    expect(inner.st).toContain('--varo-grid-columns:3;--varo-grid-gutter:0px')
    const [open, readOnly] = inner.cn!
    expect(open.cl).toContain('varo-direction-vertical')
    expect(open.cn![0].v).toBe('Open')
    expect(open.st).toContain('--varo-grid-item-span:3')
    expect(readOnly.st).toContain('--varo-grid-item-span:1')
    page.dispatch(readOnly)
    expect(click).not.toHaveBeenCalled()
    page.dispatch(open)
    expect(click).toHaveBeenCalledTimes(1)
  })

  it('avoids invalid grid tracks and gaps when dimensions are non-finite', () => {
    const page = mount(
      <VGrid columnNum={Number.NaN} gutter={Infinity}>
        <VGridItem span={Infinity} />
      </VGrid>,
    )
    const [grid] = page.nodes()
    expect(grid.st).toContain('--varo-grid-columns:4;--varo-grid-gutter:0px')
    expect(grid.cn![0].st).toBe('--varo-grid-item-span:1')
  })
})

describe('WeChat React layout', () => {
  it('resolves paired gutters and constrains each offset to the remaining row width', () => {
    const page = mount(
      <VRow gutter={['8', '12rpx']} justify="space-between" align="middle" wrap={false}>
        <VCol span="18.5" offset={10} style={{ opacity: 0.5 }}>Summary</VCol>
        <VCol span={Number.NaN} offset={Infinity} />
      </VRow>,
    )
    const [row] = page.nodes()
    expect(row.cl).toContain('varo-justify-space-between')
    expect(row.cl).toContain('varo-align-middle')
    expect(row.cl).toContain('varo-wrap-false')
    expect(row.st).toContain('--varo-row-gutter-x:8px;--varo-row-gutter-y:12rpx')
    const [first, second] = row.cn!
    expect(first.st).toContain('--varo-col-span:18;--varo-col-offset:6;opacity:0.5')
    expect(second.st).toContain('--varo-col-span:24;--varo-col-offset:0')
    page.root.render(<VRow gutter={-4} />)
    expect(page.nodes()[0].st).toContain('--varo-row-gutter-x:0px;--varo-row-gutter-y:0px')
  })

  it('replaces the default bottom inset and removes sticky positioning when disabled', () => {
    const page = mount(
      <VSafeArea>
        <VSticky offsetTop={12} zIndex="0" style="color:red">Heading</VSticky>
      </VSafeArea>,
    )
    const [area] = page.nodes()
    expect(area.cl).toContain('varo-bottom-true')
    expect(area.cn![0].st).toContain('position:sticky;top:12px;z-index:0;color:red')
    page.root.render(
      <VSafeArea edges={['left', 'top']}>
        <VSticky disabled offsetTop="1rem" zIndex={2} style="color:red">Heading</VSticky>
      </VSafeArea>,
    )
    const [next] = page.nodes()
    expect(next.cl).not.toContain('varo-bottom-true')
    expect(next.cl).toContain('varo-top-true')
    expect(next.cl).toContain('varo-left-true')
    expect(next.cn![0].st).toBe('color:red')
    expect(next.cn![0].cn![0].v).toBe('Heading')
    page.root.render(<VSticky offsetTop={Number.NaN} zIndex={Infinity} />)
    expect(page.nodes()[0].st).toBe('position:sticky;top:0px')
  })
})
