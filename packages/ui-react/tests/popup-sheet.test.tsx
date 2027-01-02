// @vitest-environment node
import type { PopupInstance } from '../src'
import { Button, Text, View } from '@weapp-vite/react'
import { act, createRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VActionSheet, VOverlay, VPopup } from '../src'
import { mount } from './host'

describe('React overlay hosts', () => {
  it('shares one approval between backdrop and ref and invalidates it on dismissal, lock and unmount', async () => {
    const ref = createRef<PopupInstance>()
    const events: string[] = []
    let resolve!: (ok: boolean) => void
    const beforeChange = vi.fn((next: boolean) => next || new Promise<boolean>((done) => { resolve = done }))
    const view = (disabled = false) => (
      <VPopup
        ref={ref}
        disabled={disabled}
        closeable
        destroyOnClose={false}
        beforeChange={beforeChange}
        onReject={() => events.push('rejected')}
        onVisibleChange={value => events.push(String(value))}
        onClose={() => events.push('closed')}
      />
    )
    const page = mount(view())
    const api = ref.current!
    act(() => api.open())
    const dismiss = page.nodes()[0].cn![1].cn![0]
    page.dispatch(page.nodes()[0].cn![0])
    api.close()
    expect(beforeChange).toHaveBeenCalledTimes(2)
    await act(async () => { resolve(false) })
    expect(events).toEqual(['true', 'rejected'])
    page.dispatch(dismiss)
    page.root.render(view(true))
    await act(async () => { resolve(true) })
    page.root.render(view())
    expect(ref.current).toBe(api)
    api.toggle()
    await act(async () => { resolve(true) })
    expect(events).toEqual(['true', 'rejected', 'false', 'closed'])
    act(() => api.open())
    page.dispatch(dismiss)
    expect(beforeChange).toHaveBeenCalledTimes(5)
    api.close()
    page.root.render(null)
    await act(async () => { resolve(true) })
    api.open()
    expect(ref.current).toBeNull()
    expect(events).toEqual(['true', 'rejected', 'false', 'closed', 'true'])
  })

  it('ignores content taps, consumes background taps and emits a single dismissal', () => {
    const outside = vi.fn()
    const change = vi.fn()
    const close = vi.fn()
    const page = mount(
      <View onTap={outside}>
        <VOverlay defaultVisible onVisibleChange={change} onClose={close}>
          <Text>Content</Text>
        </VOverlay>
      </View>,
    )
    const backdrop = page.nodes()[0].cn![0]
    page.dispatch(backdrop.cn![0])
    expect(close).not.toHaveBeenCalled()
    page.dispatch(backdrop)
    page.dispatch(backdrop)
    expect(change).toHaveBeenCalledExactlyOnceWith(false)
    expect(close).toHaveBeenCalledExactlyOnceWith()
    expect(change).toHaveBeenCalledBefore(close)
    expect(outside).not.toHaveBeenCalled()
    expect(page.nodes()[0].cn).toBeUndefined()
  })

  it('separates overlay clicks from close requests and preserves a controlled popup', () => {
    const click = vi.fn()
    const change = vi.fn()
    const close = vi.fn()
    const props = { onClickOverlay: click, onVisibleChange: change, onClose: close, closeable: true }
    const page = mount(<VPopup {...props} defaultVisible visible={false} />)
    expect(page.nodes()).toEqual([])
    page.root.render(<VPopup {...props} visible closeOnClickOverlay={false} zIndex={0} />)
    const [background, panel] = page.nodes()[0].cn!
    expect(background.st).toContain('z-index:0')
    expect(panel.st).toContain('z-index:1')
    page.dispatch(background)
    page.dispatch(panel)
    expect(click).toHaveBeenCalledTimes(1)
    expect(change).not.toHaveBeenCalled()
    page.dispatch(panel.cn![0])
    expect(change).toHaveBeenCalledExactlyOnceWith(false)
    expect(close).toHaveBeenCalledTimes(1)
    expect(page.nodes()[0].cn![1].sid).toBe(panel.sid)
    page.root.render(<VPopup {...props} visible disabled />)
    page.dispatch(background)
    page.dispatch(panel.cn![0])
    expect(close).toHaveBeenCalledTimes(1)
    page.root.render(<VPopup {...props} visible={false} />)
    expect(page.nodes()).toEqual([])
  })

  it('retains child state only when destroyOnClose is false', () => {
    function Quantity() {
      const [value, setValue] = useState(0)
      return <Button onTap={() => setValue(value + 1)}>{value}</Button>
    }
    const render = (visible: boolean, destroyOnClose: boolean) => (
      <VPopup visible={visible} destroyOnClose={destroyOnClose}><Quantity /></VPopup>
    )
    const page = mount(render(true, false))
    const item = () => page.nodes()[0].cn!.at(-1)!.cn![0]
    page.dispatch(item())
    page.root.render(render(false, false))
    expect(page.nodes()[0].p?.hidden).toBe(true)
    page.root.render(render(true, false))
    expect(item().cn![0].v).toBe('1')
    page.root.render(render(false, true))
    expect(page.nodes()).toEqual([])
    page.root.render(render(true, true))
    expect(item().cn![0].v).toBe('0')
  })
})

describe('React action sheets', () => {
  const actions = [
    { name: 'Disabled', disabled: true },
    { name: 'Pending', loading: true },
    { name: 'Available', value: 0, description: 'Ready' },
  ]

  it('preserves the selected item and index and never selects pending or disabled actions', () => {
    const select = vi.fn()
    const close = vi.fn()
    const page = mount(<VActionSheet defaultVisible actions={actions} onClose={close} onSelect={select} />)
    const buttons = page.nodes()[0].cn![1].cn!
    page.dispatch(buttons[0])
    page.dispatch(buttons[1])
    expect(select).not.toHaveBeenCalled()
    page.dispatch(buttons[2].cn!.at(-1)!)
    expect(select).toHaveBeenCalledExactlyOnceWith({ index: 2, item: actions[2] })
    expect(close).toHaveBeenCalledExactlyOnceWith('select')
    expect(page.nodes()).toEqual([])
  })

  it('keeps selection open on request and reports cancel and backdrop exactly once each', () => {
    const events: unknown[] = []
    const page = mount(
      <VActionSheet
        visible
        actions={actions}
        closeOnSelect={false}
        cancelText="Cancel"
        onSelect={({ item }) => events.push(item.value)}
        onCancel={() => events.push('cancel-click')}
        onVisibleChange={visible => events.push(visible)}
        onClose={reason => events.push(reason)}
      />,
    )
    const [background, panel] = page.nodes()[0].cn!
    page.dispatch(panel.cn![2])
    expect(events).toEqual([0])
    page.dispatch(panel.cn![3])
    page.dispatch(background)
    expect(events).toEqual([0, 'cancel-click', false, 'cancel', false, 'overlay'])
  })
})
