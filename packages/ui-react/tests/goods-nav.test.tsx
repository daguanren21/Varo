// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { VGoodsNavAction, VGoodsNavOption } from '../src'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VGoodsNav } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

describe('WeChat React goods navigation', () => {
  it('keeps icons, badges and action labels inside stock host depth and routes nested taps separately', () => {
    const options = [
      { id: 1, text: 'Cart', icon: 'cart', badge: 120 },
      { id: 2, text: 'Help', icon: 'info', badge: 0 },
      { id: 3, text: 'Saved', badge: 0, showZero: true },
      { id: 4, text: 'Inbox', badge: 12, dot: true },
      { id: 5, text: 'Offers', badge: 'New' },
    ] as const satisfies readonly VGoodsNavOption[]
    const actions = [
      { id: 1, text: 'Buy', tone: 'warning', variant: 'outline' },
      { id: 2, text: 'Save', loading: true },
    ] as const satisfies readonly VGoodsNavAction[]
    const select = vi.fn()
    const action = vi.fn()
    const page = mount(<VGoodsNav options={options} actions={actions} onSelect={select} onAction={action} />)
    const [root] = page.nodes()
    expect(depth(root)).toBeLessThanOrEqual(4)
    const [shortcuts, buttons] = root.cn!
    expect(shortcuts.cn!.map(text)).toEqual(['Cart99+', 'Help', 'Saved0', 'Inbox', 'OffersNew'])
    const [cart, help, , inbox] = shortcuts.cn!
    expect(cart.cn![0].st).toContain('data:image/svg+xml')
    expect(inbox.cn!.at(-1)!.cl).toContain('varo-dot-true')
    page.dispatch(cart.cn!.at(-1)!)
    page.dispatch(help.cn![0])
    page.dispatch(inbox.cn![0])
    expect(action).not.toHaveBeenCalled()
    const [buy, saving] = buttons.cn!
    page.dispatch(saving.cn!.at(-1)!)
    expect(buy.cl).toContain('varo-tone-warning')
    expect(buy.cl).toContain('varo-variant-outline')
    expect(text(buy)).toBe('Buy')
    page.dispatch(buy.cn![0])
    expect(action).toHaveBeenCalledExactlyOnceWith({ item: actions[0], index: 0 })
    expect(select.mock.calls).toEqual([
      [{ item: options[0], index: 0 }],
      [{ item: options[1], index: 1 }],
      [{ item: options[3], index: 3 }],
    ])
  })

  it('keeps numeric and string IDs independent and retires removed targets rather than tapping their replacements', () => {
    const select = vi.fn()
    const action = vi.fn()
    const options = [{ id: 1, text: 'Help' }, { id: '1', text: 'Cart' }]
    const actions = [{ id: 1, text: 'Add' }, { id: '1', text: 'Buy' }]
    const page = mount(<VGoodsNav options={options} actions={actions} onSelect={select} onAction={action} />)
    const [shortcuts, buttons] = page.nodes()[0].cn!
    const help = shortcuts.cn![0].cn![0]
    const add = buttons.cn![0].cn![0]
    const nextOptions = [options[1], { id: 1, text: 'Chat' }]
    const nextActions = [actions[1], { id: 1, text: 'Save' }]
    page.root.render(<VGoodsNav options={nextOptions} actions={nextActions} onSelect={select} onAction={action} />)
    page.dispatch(help)
    page.dispatch(add)
    expect(select).toHaveBeenCalledExactlyOnceWith({ item: nextOptions[1], index: 1 })
    expect(action).toHaveBeenCalledExactlyOnceWith({ item: nextActions[1], index: 1 })
    expect(select.mock.calls[0][0].item).toBe(nextOptions[1])
    expect(action.mock.calls[0][0].item).toBe(nextActions[1])

    page.root.render(
      <VGoodsNav
        options={[options[1], { id: 2, text: 'Info' }]}
        actions={[actions[1], { id: 2, text: 'Pay' }]}
        onSelect={select}
        onAction={action}
      />,
    )
    page.dispatch(help)
    page.dispatch(add)
    expect(select).toHaveBeenCalledOnce()
    expect(action).toHaveBeenCalledOnce()
    page.dispatch(page.nodes()[0].cn![1].cn![1])
    expect(action).toHaveBeenLastCalledWith({ item: { id: 2, text: 'Pay' }, index: 1 })
  })

  it('blocks host and nested taps while disabled or loading, then accepts the enabled controls', () => {
    const select = vi.fn()
    const action = vi.fn()
    const render = (disabled: boolean, locked: boolean) => (
      <VGoodsNav
        disabled={disabled}
        options={[{ id: 0, text: 'Cart', badge: 1, disabled: locked }]}
        actions={[
          { id: 'add', text: 'Add', disabled: locked },
          { id: 'buy', text: 'Buy', loading: locked, loadingText: 'Processing' },
        ]}
        onSelect={select}
        onAction={action}
      />
    )
    const page = mount(render(false, false))
    const controls = () => page.nodes()[0].cn!.flatMap(group => group.cn!)
    const targets = controls()
    page.root.render(render(false, true))
    expect(text(controls()[2])).toBe('Processing')
    expect(depth(page.nodes()[0])).toBeLessThanOrEqual(4)
    for (const control of controls()) {
      expect(control.p?.disabled).toBe(true)
      page.dispatch(control.cn!.at(-1)!)
    }
    page.root.render(render(true, false))
    for (const control of targets) { page.dispatch(control) }
    expect(select).not.toHaveBeenCalled()
    expect(action).not.toHaveBeenCalled()
    page.root.render(render(false, false))
    for (const control of controls()) { page.dispatch(control) }
    expect(select).toHaveBeenCalledOnce()
    expect(action.mock.calls.map(([event]) => event.item.id)).toEqual(['add', 'buy'])
  })

  const duplicates = [{ id: 0, text: 'First' }, { id: 0, text: 'Second' }]
  it.each([{ options: duplicates }, { actions: duplicates }])('rejects duplicate IDs in %j', (props) => {
    expect(() => act(() => { mount(<VGoodsNav {...props} />) })).toThrow(/unique/)
  })
})
