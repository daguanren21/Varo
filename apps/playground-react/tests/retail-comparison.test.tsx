// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { RetailComparisonProps } from '../src/components/blocks/retail-comparison'
import type { RetailComparisonEntry } from '../src/components/blocks/retail-comparison.types'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { RetailComparison } from '../src/components/blocks/retail-comparison'
import { normalizeRetailProduct } from '../src/lib/retail'

function entry(id: string, values: Record<string, string> = {}): RetailComparisonEntry {
  return {
    product: normalizeRetailProduct({ id, name: id, price: 199, stock: 0 }),
    canView: true,
    canRemove: true,
    values,
  }
}

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function comparison() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const onView = vi.fn()
  const onRemove = vi.fn()
  function render(items: RetailComparisonEntry[], props: Partial<RetailComparisonProps> = {}) {
    root.render(
      <View onTap={parent}>
        <RetailComparison items={items} fields={[{ id: 'constructor', label: 'Materials' }]} onView={onView} onRemove={onRemove} {...props} />
      </View>,
    )
  }
  function parts(name: string) {
    const matches: SerializedHostNode[] = []
    function visit(node: SerializedHostNode) {
      if (node.cl?.split(' ').includes(`varo-retail-comparison__${name}`)) { matches.push(node) }
      else { node.cn?.forEach(visit) }
    }
    root.getSnapshot().cn.forEach(visit)
    return matches
  }
  function tapLabel(button: SerializedHostNode) {
    root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid: button.cn![0].sid } }, detail: {} })
  }
  return { render, parts, tapLabel, parent, onView, onRemove }
}

describe('installed WeChat React comparison', () => {
  it('keeps all four rows actionable and restores own values only after the owner removes a product', () => {
    const page = comparison()
    const items = [entry('A'), entry('B', { constructor: '' }), entry('C', { constructor: 'linen\ncotton' }), entry('D')]
    page.render(items)
    expect(page.parts('item').map(row => text(row)[0])).toEqual(['A', 'B', 'C', 'D'])
    expect(text(page.parts('overflow')[0])).toContain('4 件')
    expect(page.parts('field')).toEqual([])
    page.tapLabel(page.parts('remove')[3])
    expect(page.onRemove).toHaveBeenCalledExactlyOnceWith('D')
    expect(page.parts('item')).toHaveLength(4)
    page.render(items.slice(0, 3))
    expect(page.parts('overflow')).toEqual([])
    expect(page.parts('value').map(text)).toEqual(['未提供', '', 'linen\ncotton'])
  })

  it('isolates granted row actions and retires taps after permissions or busy state change', () => {
    const page = comparison()
    const items = [entry('A'), entry('B')]
    page.render(items)
    const oldView = page.parts('view')[0]
    const oldRemove = page.parts('remove')[1]
    page.render([{ ...items[0], canView: false }, { ...items[1], canRemove: false }])
    page.tapLabel(page.parts('view')[0])
    page.tapLabel(page.parts('remove')[1])
    page.tapLabel(page.parts('remove')[0])
    page.tapLabel(page.parts('view')[1])
    const beforeBusy = page.parts('view')[1]
    page.render(items, { busy: true })
    const duringBusy = page.parts('remove')[0]
    page.tapLabel(duringBusy)
    page.render(items)
    for (const stale of [oldView, oldRemove, beforeBusy, duringBusy]) { page.tapLabel(stale) }
    expect(page.onView).toHaveBeenCalledExactlyOnceWith('B')
    expect(page.onRemove).toHaveBeenCalledExactlyOnceWith('A')
    expect(page.parent).not.toHaveBeenCalled()
  })
})
