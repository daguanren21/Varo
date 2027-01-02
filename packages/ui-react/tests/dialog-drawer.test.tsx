// @vitest-environment node
import type { DialogOpenChangeDetails } from '@varo-ui/headless'
import { Text, View } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VButton, VDialogClose, VDialogContent, VDialogOverlay, VDialogRoot, VDialogTrigger, VDrawer } from '../src'
import { mount } from './host'

describe('WeChat React dialog', () => {
  it('cancels before visibility changes and keeps compound content actions distinct', () => {
    const events: string[] = []
    let cancel = true
    const page = mount(
      <VDialogRoot
        id="confirm"
        onOpenChange={(next, details) => {
          events.push(`${details.reason}:${next}`)
          if (cancel) { details.cancel() }
        }}
        onClose={() => events.push('closed')}
      >
        <VDialogTrigger onClick={event => events.push(`trigger:${event.type}`)}><Text>Show</Text></VDialogTrigger>
        <VDialogOverlay onClick={() => events.push('overlay')} />
        <VDialogContent>
          <Text>Remove this item?</Text>
          <VDialogClose onClick={event => events.push(`cancel:${event.type}`)}><Text>Cancel</Text></VDialogClose>
          <VButton onClick={() => events.push('confirm')}>Confirm</VButton>
        </VDialogContent>
      </VDialogRoot>,
    )
    const parts = () => page.nodes()[0].cn!
    page.dispatch(parts()[0].cn![0])
    expect(parts()).toHaveLength(1)
    cancel = false
    page.dispatch(parts()[0].cn![0])
    expect(parts()[2].p?.id).toBe('confirm-content')
    expect(parts()[2].cn![0].cn![0].v).toBe('Remove this item?')
    page.dispatch(parts()[2].cn![2])
    cancel = true
    page.dispatch(parts()[1])
    expect(parts()).toHaveLength(3)
    cancel = false
    page.dispatch(parts()[2].cn![1].cn![0])
    expect(parts()).toHaveLength(1)
    expect(events).toEqual([
      'trigger:tap',
      'trigger-press:true',
      'trigger:tap',
      'trigger-press:true',
      'confirm',
      'overlay',
      'outside-press:false',
      'cancel:tap',
      'close-press:false',
      'closed',
    ])
  })

  it('keeps controlled state authoritative and blocks disabled controls and outside requests', () => {
    const change = vi.fn()
    const close = vi.fn()
    const click = vi.fn()
    const dialog = (open: boolean, disabled = false) => (
      <VDialogRoot open={open} defaultOpen disabled={disabled} onOpenChange={change} onClose={close}>
        <VDialogTrigger onClick={click}>Show</VDialogTrigger>
        <VDialogOverlay />
        <VDialogContent><VDialogClose onClick={click}>Hide</VDialogClose></VDialogContent>
      </VDialogRoot>
    )
    const page = mount(dialog(false))
    const parts = () => page.nodes()[0].cn!
    page.dispatch(parts()[0])
    expect(parts()).toHaveLength(1)
    page.root.render(dialog(true, true))
    expect(parts()[0].p?.disabled).toBe(true)
    expect(parts()[2].cn![0].p?.disabled).toBe(true)
    page.dispatch(parts()[0])
    page.dispatch(parts()[1])
    page.dispatch(parts()[2].cn![0])
    expect(click).toHaveBeenCalledOnce()
    expect(close).not.toHaveBeenCalled()
    page.root.render(dialog(true))
    page.dispatch(parts()[0])
    expect(parts()).toHaveLength(3)
    page.dispatch(parts()[1])
    expect(close).toHaveBeenCalledTimes(2)
    page.root.render(dialog(false))
    expect(parts()).toHaveLength(1)
    expect(change.mock.calls.map(([next, details]) => [next, details.reason])).toEqual([
      [true, 'trigger-press'],
      [false, 'trigger-press'],
      [false, 'outside-press'],
    ])
  })

  it('does not dispatch a nested panel or canceled close tap to its enclosing backdrop', () => {
    const overlay = vi.fn()
    const change = vi.fn((_next: boolean, details: DialogOpenChangeDetails) => details.cancel())
    const page = mount(
      <VDialogRoot defaultOpen onOpenChange={change}>
        <VDialogOverlay onClick={overlay}>
          <VDialogContent><VDialogClose>Cancel</VDialogClose></VDialogContent>
        </VDialogOverlay>
      </VDialogRoot>,
    )
    const panel = page.nodes()[0].cn![0].cn![0]
    page.dispatch(panel)
    page.dispatch(panel.cn![0])
    expect(change).toHaveBeenCalledExactlyOnceWith(false, expect.objectContaining({ reason: 'close-press', canceled: true }))
    expect(overlay).not.toHaveBeenCalled()
  })

  it('rejects each part without a dialog root', () => {
    for (const Part of [VDialogTrigger, VDialogOverlay, VDialogContent, VDialogClose]) {
      expect(() => act(() => { mount(<Part />) })).toThrow('Dialog parts must be used inside VDialogRoot')
    }
  })
})

describe('WeChat React drawer', () => {
  it('reports outside clicks before cancellation and closes only on an accepted request', () => {
    const events: string[] = []
    const requests: DialogOpenChangeDetails[] = []
    const page = mount(
      <VDrawer
        defaultOpen
        closeable
        placement="bottom"
        round
        safeAreaInsetBottom
        zIndex="2100"
        onClickOverlay={() => events.push('overlay')}
        onOpenChange={(next, details) => {
          events.push(`${details.reason}:${next}`)
          requests.push(details)
          if (details.reason === 'outside-press') { details.cancel() }
        }}
        onClose={() => events.push('closed')}
      >
        <Text>Filters</Text>
      </VDrawer>,
    )
    const [overlay, panel] = page.nodes()[0].cn!
    expect(overlay.st).toBe('z-index:2100')
    expect(panel.st).toBe('z-index:2101')
    expect(panel.cl).toContain('varo-placement-bottom')
    expect(panel.cl).toContain('varo-round-true')
    expect(panel.cl).toContain('varo-safe-area-inset-bottom-true')
    page.dispatch(overlay)
    expect(page.nodes()[0].cn![1].cn![0].cn![0].v).toBe('Filters')
    page.dispatch(panel.cn![1])
    requests[1].cancel()
    expect(requests.map(request => request.canceled)).toEqual([true, false])
    expect(events).toEqual(['overlay', 'outside-press:false', 'close-press:false', 'closed'])
    expect(page.nodes()).toEqual([])
  })

  it('separates backdrop policy from disabled state and controlled visibility', () => {
    const change = vi.fn()
    const close = vi.fn()
    const click = vi.fn()
    const drawer = (open: boolean, disabled: boolean, closeOnClickOverlay: boolean) => (
      <VDrawer
        open={open}
        defaultOpen
        disabled={disabled}
        closeable
        closeOnClickOverlay={closeOnClickOverlay}
        onClickOverlay={click}
        onOpenChange={change}
        onClose={close}
      />
    )
    const page = mount(drawer(false, false, true))
    expect(page.nodes()).toEqual([])
    const parts = () => page.nodes()[0].cn!
    page.root.render(drawer(true, true, true))
    expect(parts()[1].cn![0].p?.disabled).toBe(true)
    page.dispatch(parts()[0])
    page.dispatch(parts()[1].cn![0])
    page.root.render(drawer(true, false, false))
    page.dispatch(parts()[0])
    expect(click).toHaveBeenCalledTimes(2)
    expect(change).not.toHaveBeenCalled()
    expect(close).not.toHaveBeenCalled()
    page.root.render(drawer(true, false, true))
    page.dispatch(parts()[0])
    expect(change).toHaveBeenCalledExactlyOnceWith(false, expect.objectContaining({ reason: 'outside-press' }))
    expect(parts()[1].cl).toContain('varo-drawer__content')
    page.root.render(drawer(false, false, true))
    expect(page.nodes()).toEqual([])
    expect(close).toHaveBeenCalledOnce()
  })

  it('isolates bare panel and custom close taps from an enclosing action without a backdrop', () => {
    const outer = vi.fn()
    const close = vi.fn()
    const page = mount(
      <View onTap={outer}>
        <VDrawer defaultOpen placement="left" overlay={false} closeable closeIcon="Done" onClose={close} />
      </View>,
    )
    const parts = page.nodes()[0].cn![0].cn!
    expect(parts).toHaveLength(1)
    expect(parts[0].cl).toContain('varo-placement-left')
    const button = parts[0].cn![0]
    expect(button.cn![0].v).toBe('Done')
    page.dispatch(parts[0])
    expect(close).not.toHaveBeenCalled()
    page.dispatch(button)
    expect(close).toHaveBeenCalledOnce()
    expect(outer).not.toHaveBeenCalled()
  })
})
