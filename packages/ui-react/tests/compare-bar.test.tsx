// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ComponentProps } from 'react'
import { View } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VCompareBar } from '../src'
import { mount } from './host'

const pack = { id: 'pack', label: 'Pack' }
const lamp = { id: 'lamp', label: 'Lamp' }
const map = { id: 'map', label: 'Map' }
const pair = [pack, lamp] as const

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function label(button: SerializedHostNode) {
  return button.cn!.find(child => child.cl !== 'varo-compare-bar__remove-label' && text(child))!
}

function tray(initial: ComponentProps<typeof VCompareBar>) {
  const onCompare = vi.fn<(ids: string[]) => void>()
  const onClear = vi.fn<(ids: string[]) => void>()
  const onRemove = vi.fn<(id: string) => void>()
  const render = (props: ComponentProps<typeof VCompareBar>) => (
    <VCompareBar onCompare={onCompare} onClear={onClear} onRemove={onRemove} {...props} />
  )
  const page = mount(render(initial))
  function parts(name: string) {
    const matches: SerializedHostNode[] = []
    function visit(node: SerializedHostNode) {
      if (node.cl?.split(' ').includes(`varo-compare-bar__${name}`)) { matches.push(node) }
      else { node.cn?.forEach(visit) }
    }
    visit(page.nodes()[0])
    return matches
  }
  const chips = () => parts('item')
  const compare = () => parts('compare')[0]
  const clear = () => parts('clear')[0]
  const actions = () => [...chips(), compare(), clear()]
  function tapBoth(...buttons: SerializedHostNode[]) {
    for (const button of buttons) {
      page.dispatch(button)
      page.dispatch(label(button))
    }
  }
  return {
    ...page,
    onCompare,
    onClear,
    onRemove,
    parts,
    chips,
    compare,
    clear,
    actions,
    tapBoth,
    update: (props: ComponentProps<typeof VCompareBar>) => page.root.render(render(props)),
  }
}

describe('WeChat React comparison bar', () => {
  it('isolates nested removal, clear and compare taps from a clickable owner', () => {
    const parent = vi.fn()
    const onCompare = vi.fn()
    const onClear = vi.fn()
    const onRemove = vi.fn()
    const page = mount(
      <View onTap={parent}>
        <VCompareBar items={pair} onCompare={onCompare} onClear={onClear} onRemove={onRemove} />
      </View>,
    )
    const bar = page.nodes()[0].cn![0]
    const [chips, actions] = bar.cn!
    page.dispatch(label(chips.cn![0]))
    for (const button of actions.cn!.slice(1)) { page.dispatch(label(button)) }
    expect(onRemove).toHaveBeenCalledExactlyOnceWith('pack')
    expect(onClear).toHaveBeenCalledExactlyOnceWith(['pack', 'lamp'])
    expect(onCompare).toHaveBeenCalledExactlyOnceWith(['pack', 'lamp'])
    expect(parent).not.toHaveBeenCalled()
  })
  it('defaults to two items, allows a single-item range and has no implicit retail limit', () => {
    const page = tray({ items: [pack] })
    expect(page.compare().p?.disabled).toBe(true)
    page.tapBoth(page.compare())
    page.dispatch(label(page.clear()))
    expect(page.onCompare).not.toHaveBeenCalled()
    expect(page.onClear).toHaveBeenCalledExactlyOnceWith(['pack'])
    page.update({ items: [pack], min: 1, max: 1 })
    page.dispatch(label(page.compare()))
    page.update({ items: [...pair, map, { id: 'tent', label: 'Tent' }] })
    expect(page.parts('overflow')).toEqual([])
    page.dispatch(label(page.compare()))
    expect(page.onCompare.mock.calls).toEqual([[['pack']], [['pack', 'lamp', 'map', 'tent']]])
  })

  it('rechecks a changed minimum without requiring a membership change', () => {
    const page = tray({ items: pair })
    const before = page.compare()
    page.update({ items: pair, min: 3 })
    const blocked = page.compare()
    expect(blocked.p?.disabled).toBe(true)
    page.tapBoth(blocked)
    page.update({ items: pair, min: 2 })
    page.tapBoth(before, blocked)
    expect(page.onCompare).not.toHaveBeenCalled()
    page.dispatch(label(page.compare()))
    expect(page.onCompare).toHaveBeenCalledExactlyOnceWith(['pack', 'lamp'])
  })

  it('keeps every excess item actionable and recovers from empty and over-limit owner states', () => {
    const page = tray({ items: [], max: 2 })
    expect(page.chips()).toEqual([])
    expect(text(page.parts('count')[0])).toContain('0')
    expect(page.clear().p?.disabled).toBe(true)
    expect(page.compare().p?.disabled).toBe(true)
    page.tapBoth(page.compare(), page.clear())
    page.update({ items: [...pair, map], max: 2 })
    expect(page.parts('label').map(text)).toEqual(['Pack', 'Lamp', 'Map'])
    expect(text(page.parts('count')[0])).toContain('3')
    expect(text(page.parts('overflow')[0])).not.toBe('')
    expect(page.compare().p?.disabled).toBe(true)
    page.tapBoth(page.compare())
    page.dispatch(label(page.chips()[2]))
    expect(page.onRemove).toHaveBeenCalledExactlyOnceWith('map')
    page.dispatch(label(page.clear()))
    expect(page.onClear).toHaveBeenCalledExactlyOnceWith(['pack', 'lamp', 'map'])
    expect(page.onCompare).not.toHaveBeenCalled()
    expect(page.parts('label').map(text)).toEqual(['Pack', 'Lamp', 'Map'])
    page.update({ items: pair, max: 2 })
    expect(page.parts('overflow')).toEqual([])
    page.dispatch(label(page.compare()))
    expect(page.onCompare).toHaveBeenCalledExactlyOnceWith(['pack', 'lamp'])
  })

  it('reports the rendered order in independent snapshots and leaves owner decisions pending', () => {
    const items = [{ ...pack }, { ...lamp }]
    const page = tray({ items, compareText: 'Review', clearText: 'Reset', id: 'selection', style: 'color:red' })
    expect(page.nodes()[0]).toMatchObject({ p: { id: 'selection' }, st: 'color:red' })
    expect(text(page.compare())).toBe('Review')
    expect(text(page.clear())).toBe('Reset')
    items[0].id = 'changed'
    items.reverse()
    page.dispatch(label(page.chips()[0]))
    page.dispatch(label(page.compare()))
    expect(page.onCompare).toHaveBeenCalledExactlyOnceWith(['pack', 'lamp'])
    page.onCompare.mock.calls[0][0].pop()
    page.dispatch(label(page.clear()))
    expect(page.onClear).toHaveBeenCalledExactlyOnceWith(['pack', 'lamp'])
    page.onClear.mock.calls[0][0].reverse()
    page.dispatch(page.compare())
    page.dispatch(page.clear())
    expect(page.onCompare).toHaveBeenLastCalledWith(['pack', 'lamp'])
    expect(page.onClear).toHaveBeenLastCalledWith(['pack', 'lamp'])
    expect(page.parts('label').map(text)).toEqual(['Pack', 'Lamp'])
    page.update({ items: [lamp] })
    expect(page.parts('label').map(text)).toEqual(['Lamp'])
    expect(page.onCompare).toHaveBeenCalledTimes(2)
    expect(page.onClear).toHaveBeenCalledTimes(2)
    expect(page.onRemove).toHaveBeenCalledExactlyOnceWith('pack')
  })

  it('protects a nonremovable item from removal and clear without blocking comparison or other removals', () => {
    const page = tray({ items: pair })
    const before = [page.chips()[0], page.clear()]
    page.update({ items: [{ ...pack, removable: false }, lamp] })
    const protectedActions = [page.chips()[0], page.clear()]
    for (const button of protectedActions) { expect(button.p?.disabled).toBe(true) }
    page.tapBoth(...protectedActions)
    page.dispatch(label(page.compare()))
    page.dispatch(label(page.chips()[1]))
    page.update({ items: pair })
    page.tapBoth(...before, ...protectedActions)
    expect(page.onCompare).toHaveBeenCalledExactlyOnceWith(['pack', 'lamp'])
    expect(page.onRemove).toHaveBeenCalledExactlyOnceWith('lamp')
    expect(page.onClear).not.toHaveBeenCalled()
    page.dispatch(label(page.clear()))
    expect(page.onClear).toHaveBeenCalledExactlyOnceWith(['pack', 'lamp'])
  })

  it('hides clear and disables comparison and removal when their handlers are absent', () => {
    const page = tray({ items: pair, onClear: undefined, onCompare: undefined, onRemove: undefined })
    expect(page.clear()).toBeUndefined()
    const inactive = [...page.chips(), page.compare()]
    for (const button of inactive) { expect(button.p?.disabled).toBe(true) }
    page.update({ items: pair })
    page.tapBoth(...inactive)
    expect(page.onCompare).not.toHaveBeenCalled()
    expect(page.onRemove).not.toHaveBeenCalled()
  })

  it.each([
    { change: 'replacement', items: [pack, { ...lamp, id: 'led' }], ids: ['pack', 'led'] },
    { change: 'reorder', items: [lamp, pack], ids: ['lamp', 'pack'] },
  ])('retires all nested actions after a same-size $change, including surviving chips', ({ items, ids }) => {
    const page = tray({ items: pair })
    const old = page.actions()
    page.update({ items })
    page.tapBoth(...old)
    expect(page.onCompare).not.toHaveBeenCalled()
    expect(page.onClear).not.toHaveBeenCalled()
    expect(page.onRemove).not.toHaveBeenCalled()
    for (const button of page.actions()) { page.dispatch(label(button)) }
    expect(page.onCompare).toHaveBeenCalledExactlyOnceWith(ids)
    expect(page.onClear).toHaveBeenCalledExactlyOnceWith(ids)
    expect(page.onRemove.mock.calls).toEqual([[ids[0]], [ids[1]]])
  })

  it.each(['disabled', 'loading'] as const)('rejects taps during and across a %s interval', (lock) => {
    const page = tray({ items: pair })
    const before = page.actions()
    page.update({ items: pair, [lock]: true, loadingText: 'Preparing' })
    const blocked = page.actions()
    expect(depth(page.nodes()[0])).toBeLessThanOrEqual(4)
    if (lock === 'loading') { expect(text(page.compare())).toBe('Preparing') }
    for (const button of blocked) { expect(button.p?.disabled).toBe(true) }
    page.tapBoth(...blocked)
    page.update({ items: pair })
    page.tapBoth(...before, ...blocked)
    expect(page.onCompare).not.toHaveBeenCalled()
    expect(page.onClear).not.toHaveBeenCalled()
    expect(page.onRemove).not.toHaveBeenCalled()
    page.dispatch(label(page.compare()))
    page.dispatch(label(page.clear()))
    page.dispatch(label(page.chips()[1]))
    expect(page.onCompare).toHaveBeenCalledExactlyOnceWith(['pack', 'lamp'])
    expect(page.onClear).toHaveBeenCalledExactlyOnceWith(['pack', 'lamp'])
    expect(page.onRemove).toHaveBeenCalledExactlyOnceWith('lamp')
  })

  it.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])('rejects invalid bounds %s', (bound) => {
    expect(() => act(() => { mount(<VCompareBar items={[]} min={bound} />) })).toThrow(/min|integer/i)
    expect(() => act(() => { mount(<VCompareBar items={[]} min={1} max={bound} />) })).toThrow(/max|integer/i)
  })

  it.each([{ min: 3, max: 2 }, { max: 1 }])('rejects a maximum below the effective minimum %j', (range) => {
    expect(() => act(() => { mount(<VCompareBar items={pair} {...range} />) })).toThrow(/min|max/i)
  })

  it.each(['', '  ', 'pack'])('rejects a blank or duplicate ID %j even beyond the maximum', (id) => {
    const items = [...pair, { id, label: 'Extra' }]
    expect(() => act(() => { mount(<VCompareBar items={items} max={2} />) })).toThrow(/id|unique/i)
  })
})
