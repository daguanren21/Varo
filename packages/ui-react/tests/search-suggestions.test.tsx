// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { Ref } from 'react'
import type { SearchHistory, VSearchSuggestionsProps } from '../src'
import { View } from '@weapp-vite/react'
import { act, createRef, useImperativeHandle } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { useSearchHistory, VSearchSuggestions } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function History({ ref, limit }: { ref?: Ref<SearchHistory>, limit?: number }) {
  const history = useSearchHistory(limit)
  useImperativeHandle(ref, () => history)
  return <VSearchSuggestions history={history.items} onRemove={history.remove} onClear={history.clear} />
}

describe('WeChat React search history', () => {
  it('batches records newest first, trims only the ends and keeps the latest spelling', () => {
    const ref = createRef<SearchHistory>()
    const page = mount(<History ref={ref} />)
    const { record } = ref.current!
    act(() => {
      for (const term of ['old', '帽子', '雨伞', 'Ice Tea', ' ice  tea ', '背包', ' ICE  Tea ']) { record(term) }
    })
    expect(ref.current!.items).toEqual(['ICE  Tea', '背包', 'Ice Tea', '雨伞', '帽子'])
    page.setData.mockClear()
    act(() => { record(' \t'); record(' ICE  Tea '); ref.current!.remove('missing') })
    expect(page.setData).not.toHaveBeenCalled()
    act(() => { ref.current!.remove(' ice  TEA ') })
    expect(ref.current!.items).toEqual(['背包', 'Ice Tea', '雨伞', '帽子'])
    act(() => { ref.current!.clear() })
    expect(ref.current!.items).toEqual([])
  })

  it('permanently drops excess entries and never shares history across mounts', () => {
    const ref = createRef<SearchHistory>()
    const page = mount(<History ref={ref} limit={3} />)
    act(() => { ref.current!.record('A'); ref.current!.record('B'); ref.current!.record('C') })
    page.root.render(<History ref={ref} limit={1} />)
    expect(ref.current!.items).toEqual(['C'])
    page.root.render(<History ref={ref} limit={3} />)
    expect(ref.current!.items).toEqual(['C'])
    const previous = ref.current!
    page.root.render(null)
    page.root.render(<History ref={ref} />)
    expect(ref.current!.items).toEqual([])
    act(() => { ref.current!.record('new'); previous.clear(); previous.record('stale') })
    expect(ref.current!.items).toEqual(['new'])
  })

  it.each([0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])('rejects an invalid limit: %s', (limit) => {
    expect(() => act(() => { mount(<History limit={limit} />) })).toThrow()
  })
})

const tea = { value: ' Tea ', label: '热茶', description: '随行装' }
const history = [' tea ', '雨伞']
const items = [tea, { value: '背包' }]

function panel(initial: VSearchSuggestionsProps = {}) {
  const outside = vi.fn()
  const actions = { onSelect: vi.fn(), onRemove: vi.fn(), onClear: vi.fn(), onClose: vi.fn(), onRetry: vi.fn() }
  const render = (props: VSearchSuggestionsProps) => (
    <View onTap={outside}>
      <VSearchSuggestions history={history} items={items} {...actions} {...props} />
    </View>
  )
  const page = mount(render(initial))
  const list = () => page.nodes()[0].cn![0]
  function nodes() {
    const queue = [list()]
    for (const node of queue) { if (node.cn) { queue.push(...node.cn) } }
    return queue
  }
  const part = (name: string, index = 0) => nodes().filter(node => node.cl?.split(' ').includes(`varo-search-suggestions__${name}`))[index]
  const buttons = () => nodes().filter(node => node.nn === 'button')
  function tap(...targets: SerializedHostNode[]) {
    for (const target of targets) { page.dispatch(target) }
  }
  const update = (props: VSearchSuggestionsProps) => page.root.render(render(props))
  return { root: page.root, ...actions, actions, outside, list, part, buttons, tap, update }
}

describe('WeChat React search suggestions', () => {
  it('distinguishes matching terms by source, isolates nested taps and leaves changes to the owner', () => {
    const page = panel()
    expect(depth(page.list())).toBeLessThanOrEqual(4)
    expect(page.part('item').nn).toBe('button')
    expect(page.part('history-item').nn).toBe('button')
    expect(text(page.part('item'))).toContain(tea.label)
    expect(text(page.part('item'))).toContain(tea.description)
    expect(text(page.part('item', 1))).toBe('背包')
    page.tap(page.part('item').cn![0], page.part('history-item'), page.part('remove'), page.part('clear'), page.part('close'), page.list())
    expect(page.onSelect.mock.calls).toEqual([[tea.value, 'suggestion'], [history[0], 'history']])
    expect(page.onRemove.mock.calls).toEqual([[history[0]]])
    expect(page.onClear.mock.calls).toEqual([[]])
    expect(page.onClose.mock.calls).toEqual([[]])
    expect(text(page.part('history-item', 1))).toContain('雨伞')
    expect(page.outside).not.toHaveBeenCalled()
  })

  it('marks the displayed label and description without changing submitted values or highlighting history', () => {
    const item = { value: ' sku ', label: 'Hot tea', description: 'TEA · 330 mL' }
    const page = panel({ items: [item], highlight: 'tea' })
    expect(depth(page.list())).toBeLessThanOrEqual(4)
    const label = page.part('label').cn!.find(node => node.cl?.includes('varo-highlight__mark'))!
    const description = page.part('description').cn![0]
    expect(text(label)).toBe('tea')
    expect(text(description)).toBe('TEA')
    expect(page.part('history-item').cn?.map(node => node.nn)).toEqual(['#text'])
    page.tap(label, description)
    page.update({ items: [item], highlight: 'hot' })
    page.tap(label, description)
    expect(page.onSelect.mock.calls).toEqual([[' sku ', 'suggestion'], [' sku ', 'suggestion']])
    expect(page.outside).not.toHaveBeenCalled()
  })

  it('shows static content without permissions and offers no history actions on an empty history', () => {
    const page = panel({ onSelect: undefined, onRemove: undefined, onClear: undefined, onClose: undefined })
    expect(page.buttons()).toEqual([])
    expect(text(page.list())).toContain(tea.label)
    expect(text(page.list())).toContain('雨伞')
    page.tap(page.part('item'), page.part('history-item'))
    expect(page.outside).not.toHaveBeenCalled()
    page.update({ history: [], items: [], emptyText: '没有匹配项' })
    expect(text(page.part('empty'))).toBe('没有匹配项')
    expect(page.part('clear')).toBeUndefined()
    expect(page.part('remove')).toBeUndefined()
  })

  it('keeps history usable while loading or failed and retries only a current visible error', () => {
    const error = '无法加载'
    const page = panel({ error })
    const retry = page.part('retry')
    expect(text(page.part('error'))).toContain(error)
    expect(page.part('item')).toBeUndefined()
    page.tap(retry, page.part('history-item', 1))
    page.update({ error, loading: true })
    expect(page.part('loading')).toBeDefined()
    for (const part of ['item', 'error', 'retry', 'empty']) { expect(page.part(part)).toBeUndefined() }
    page.tap(retry, page.part('remove', 1), page.part('clear'))
    page.update({ error, onRetry: undefined })
    expect(page.part('retry')).toBeUndefined()
    page.update({ error })
    page.tap(retry)
    expect(page.onRetry.mock.calls).toEqual([[]])
    expect(page.onSelect.mock.calls).toEqual([['雨伞', 'history']])
    expect(page.onRemove.mock.calls).toEqual([['雨伞']])
    expect(page.onClear.mock.calls).toEqual([[]])
    expect(page.outside).not.toHaveBeenCalled()
  })

  it('blocks every action while disabled and discards queued taps across unlock and unmount', () => {
    const page = panel()
    for (const error of [undefined, '无法加载']) {
      page.update({ error })
      const before = page.buttons()
      page.update({ error, disabled: true })
      const locked = page.buttons()
      for (const button of locked) { expect(button.p?.disabled).toBe(true) }
      page.tap(...before, ...locked)
      page.update({ error })
      page.tap(...before, ...locked)
    }
    const queued = page.buttons()
    page.root.render(null)
    page.tap(...queued)
    for (const action of Object.values(page.actions)) { expect(action).not.toHaveBeenCalled() }
    expect(page.outside).not.toHaveBeenCalled()
  })

  it('disables only the affected suggestion and retires its old targets on unlock', () => {
    const page = panel()
    const before = page.part('item')
    page.update({ items: [{ ...tea, disabled: true }, items[1]] })
    const locked = page.part('item')
    expect(locked.p?.disabled).toBe(true)
    page.tap(before, locked, page.part('item', 1))
    page.update({})
    page.tap(before, locked, page.part('item'))
    expect(page.onSelect.mock.calls).toEqual([['背包', 'suggestion'], [tea.value, 'suggestion']])
  })

  it.each([
    { items: [{ ...tea, value: '咖啡' }, items[1]] },
    { items: [{ ...tea, label: '冰茶' }, items[1]] },
    { onSelect: undefined },
    { loading: true },
  ])('never redirects queued suggestion taps after a change and restoration: %j', (change) => {
    const page = panel()
    const item = page.part('item')
    page.update(change)
    page.tap(item, item.cn![0])
    page.update({})
    page.tap(item, item.cn![0], page.part('item', 1))
    expect(page.onSelect.mock.calls).toEqual([['背包', 'suggestion']])
  })

  it.each([{ history: ['coffee', '雨伞'] }, { history: [] }, { onSelect: undefined, onRemove: undefined, onClear: undefined }])(
    'rejects stale history selection, removal and clear: %j',
    (change) => {
      const page = panel()
      const queued = [page.part('history-item'), page.part('remove'), page.part('clear')]
      page.update(change)
      page.tap(...queued)
      page.update({})
      page.tap(...queued)
      expect(page.onSelect).not.toHaveBeenCalled()
      expect(page.onRemove).not.toHaveBeenCalled()
      expect(page.onClear).not.toHaveBeenCalled()
    },
  )

  it.each([
    { items: [{ value: ' ' }] },
    { items: [tea, { value: 'TEA' }] },
    { history: ['\t'] },
    { history: [' Tea', 'tea '] },
  ])('rejects blank and duplicate terms within each list: %j', (props) => {
    expect(() => act(() => { mount(<VSearchSuggestions {...props} />) })).toThrow()
  })
})
