// @vitest-environment node
import type { MiniProgramPageAdapter, ReactMiniProgramRoot, SerializedHostNode } from '@weapp-vite/react'
import { Button } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { VDrag, VFixedNav, VFloatingBubble, VFloatingPanel } from '../src'
import { createReactPage } from '../src/lib/varo-react-page'
import { mount } from './host'

const bounds = { left: 10, right: 110, top: 20, bottom: 220 }

function gestures(page: { root: ReactMiniProgramRoot, nodes: () => readonly SerializedHostNode[] }, handle = () => page.nodes()[0]) {
  return (type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel', clientX: number, clientY: number, identifier = 1) => {
    const changedTouches = [{ clientX, clientY, identifier }]
    const touches = type === 'touchend' || type === 'touchcancel' ? [] : changedTouches
    const event = { type, currentTarget: { dataset: { sid: handle().sid } }, touches, changedTouches }
    page.root.dispatchEvent(event)
  }
}

describe('drag and floating actions', () => {
  it('locks an axis, ignores other fingers and commits the snapped release, not the preview or its tap', () => {
    const move = vi.fn()
    const click = vi.fn()
    const page = mount(<VDrag bounds={bounds} axis="x" snap="both" defaultPosition={{ x: -5, y: 70 }} onPositionChange={move} onClick={click} />)
    const touch = gestures(page)
    touch('touchstart', 30, 50, 0)
    touch('touchmove', 65, 180, 0)
    touch('touchstart', 130, 190, 2)
    touch('touchcancel', 130, 190, 2)
    touch('touchend', 130, 190, 2)
    expect(page.nodes()[0].st).toContain('translate3d(45px, 70px, 0)')
    expect(move).not.toHaveBeenCalled()
    touch('touchend', 92, 180, 0)
    expect(page.nodes()[0].st).toContain('translate3d(110px, 70px, 0)')
    page.dispatch(page.nodes()[0])
    expect(click).not.toHaveBeenCalled()
    touch('touchstart', 80, 50)
    touch('touchend', 81, 51)
    page.dispatch(page.nodes()[0])
    expect(click).toHaveBeenCalledTimes(1)
    touch('touchstart', 80, 50)
    touch('touchend', 70, 50)
    expect(move.mock.calls).toEqual([[{ x: 110, y: 70 }]])
  })

  it('clamps free movement, rolls back rejected requests and retires interrupted sessions', () => {
    const move = vi.fn()
    const bubble = (x: number, disabled = false) => (
      <VFloatingBubble bounds={bounds} position={{ x, y: 100 }} snap={false} disabled={disabled} onPositionChange={move}>Help</VFloatingBubble>
    )
    const page = mount(bubble(40))
    const touch = gestures(page)
    touch('touchstart', 50, 100)
    touch('touchmove', 300, 80)
    expect(page.nodes()[0].st).toContain('translate3d(110px, 80px, 0)')
    touch('touchcancel', 300, 80)
    expect(page.nodes()[0].st).toContain('translate3d(40px, 100px, 0)')
    touch('touchstart', 50, 100)
    touch('touchend', 70, -50)
    expect(page.nodes()[0].st).toContain('translate3d(40px, 100px, 0)')
    touch('touchstart', 50, 100)
    touch('touchmove', 90, 110)
    page.root.render(bubble(70))
    touch('touchend', 90, 110)
    touch('touchstart', 50, 100)
    page.root.render(bubble(70, true))
    touch('touchstart', 50, 100)
    page.root.render(bubble(70))
    touch('touchend', 90, 110)
    expect(page.nodes()[0].st).toContain('translate3d(70px, 100px, 0)')
    expect(move.mock.calls).toEqual([[{ x: 60, y: 20 }]])
  })

  it('discards a malformed release but keeps the last preview when only the touch list is available', () => {
    const move = vi.fn()
    const page = mount(<VDrag bounds={bounds} onPositionChange={move} />)
    const touch = gestures(page)
    touch('touchstart', 20, 30)
    touch('touchmove', 35, 40)
    touch('touchend', Number.NaN, 40)
    expect(page.nodes()[0].st).toContain('translate3d(10px, 20px, 0)')
    touch('touchstart', 20, 30)
    touch('touchmove', 40, 55)
    const release = { type: 'touchend', currentTarget: { dataset: { sid: page.nodes()[0].sid } }, touches: [] }
    page.root.dispatchEvent(release)
    expect(move.mock.calls).toEqual([[{ x: 30, y: 45 }]])
  })

  it('uses the visible page window when bounds are omitted and docks within the available area', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    vi.stubGlobal('wx', { getWindowInfo: () => ({ windowWidth: 360, windowHeight: 640 }) })
    onTestFinished(() => { vi.unstubAllGlobals() })
    const page = createReactPage(() => <VFloatingBubble>Help</VFloatingBubble>)
    let nodes: SerializedHostNode[] = []
    const host: MiniProgramPageAdapter = {
      setData(payload, done) {
        const { root } = payload
        const children = root && typeof root === 'object' && 'cn' in root ? root.cn : payload['root.cn']
        if (Array.isArray(children)) { nodes = children }
        done?.()
      },
    }
    onTestFinished(async () => { await act(async () => page.onUnload.call(host)) })
    await act(async () => {
      page.onLoad.call(host)
      page.onShow.call(host)
    })
    expect(nodes[0].st).toContain('translate3d(296px, 516px, 0)')
  })

  it('keeps navigation expansion and selection independent from docking', () => {
    const move = vi.fn()
    const visible = vi.fn()
    const select = vi.fn()
    const item = { text: 'West' }
    const page = mount(<VFixedNav draggable dragBounds={bounds} navList={[item]} onVisibleChange={visible} onDragPositionChange={move} onSelect={select} />)
    const trigger = () => page.nodes()[0].cn![0]
    const touch = gestures(page, trigger)
    touch('touchstart', 120, 230)
    touch('touchmove', 40, 60)
    touch('touchend', 40, 60)
    page.dispatch(trigger())
    expect(visible).not.toHaveBeenCalled()
    expect(move).toHaveBeenCalledExactlyOnceWith({ x: 10, y: 50 })
    touch('touchstart', 20, 60)
    touch('touchend', 20, 60)
    page.dispatch(trigger())
    expect(visible).toHaveBeenCalledExactlyOnceWith(true)
    page.dispatch(page.nodes()[0].cn![1].cn![0])
    expect(select).toHaveBeenCalledExactlyOnceWith(item, 0)
    expect(page.nodes()[0].st).toContain('translate3d(10px, 50px, 0)')
  })
})

describe('floating panel', () => {
  it('tracks only the handle, cancels previews and resolves to the nearest detent without swallowing content taps', () => {
    const change = vi.fn()
    const press = vi.fn()
    const page = mount(
      <VFloatingPanel detents={[80, 160, 300]} defaultHeight={160} onHeightChange={change}>
        <Button onTap={press}>Choose</Button>
      </VFloatingPanel>,
    )
    const handle = () => page.nodes()[0].cn![0]
    const touch = gestures(page, handle)
    touch('touchstart', 110, 300)
    touch('touchmove', 10, 110)
    expect(page.nodes()[0].st).toContain('height:300px')
    touch('touchcancel', 10, 110)
    expect(page.nodes()[0].st).toContain('height:160px')
    touch('touchstart', 110, 300)
    touch('touchend', 10, 280)
    expect(change).not.toHaveBeenCalled()
    touch('touchstart', 110, 300)
    touch('touchmove', 10, 210)
    expect(page.nodes()[0].st).toContain('height:250px')
    touch('touchend', 10, 210)
    page.dispatch(handle())
    expect(page.nodes()[0].st).toContain('height:300px')
    const content = () => page.nodes()[0].cn![1].cn![0]
    const scroll = gestures(page, content)
    scroll('touchstart', 50, 300)
    scroll('touchend', 50, 450)
    page.dispatch(content())
    expect(press).toHaveBeenCalledTimes(1)
    page.dispatch(handle())
    expect(change.mock.calls).toEqual([[300], [80]])
  })

  it('restores controlled height and drops releases after a detent replacement or disable', () => {
    const change = vi.fn()
    const panel = (middle: number, disabled = false) => (
      <VFloatingPanel height={80} detents={[80, middle, 300]} disabled={disabled} onHeightChange={change} />
    )
    const page = mount(panel(160))
    const handle = () => page.nodes()[0].cn![0]
    const touch = gestures(page, handle)
    touch('touchstart', 50, 200)
    touch('touchmove', 50, 100)
    page.root.render(panel(180))
    touch('touchend', 50, 100)
    touch('touchstart', 50, 200)
    touch('touchend', 50, 100)
    page.root.render(panel(180, true))
    page.dispatch(handle())
    expect(page.nodes()[0].st).toContain('height:80px')
    expect(change.mock.calls).toEqual([[180]])
  })
})
