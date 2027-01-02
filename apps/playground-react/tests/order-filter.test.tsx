// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { OrderFilterProps, OrderFilterValue } from '../src/components/blocks/order-filter'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { act } from 'react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { OrderFilter } from '../src/components/blocks/order-filter'

const statuses = [{ label: '数字', value: 0 }, { label: '文本', value: '0' }, { label: '布尔', value: false }]
const all = { statuses: [], minPrice: 0, maxPrice: 9999 }
function text(node: SerializedHostNode): string { return node.v ?? node.cn?.map(text).join('') ?? '' }
function depth(node: SerializedHostNode): number { return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0 }

function filters() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const onApply = vi.fn<(value: OrderFilterValue) => void>()
  const onReset = vi.fn<(value: OrderFilterValue) => void>()
  const onCancel = vi.fn()
  function render(props: OrderFilterProps = {}, key = 'first') {
    root.render(
      <View onTap={parent} onInput={parent} onChange={parent}>
        <OrderFilter key={key} onApply={onApply} onReset={onReset} onCancel={onCancel} {...props} />
      </View>,
    )
  }
  function fields() {
    const panel = root.getSnapshot().cn[0].cn![0]
    const nodes = [panel]
    for (const node of nodes) { if (node.cn) { nodes.push(...node.cn) } }
    const parts = (name: string) => nodes.filter(item => item.cl?.split(' ').includes(`varo-order-filter__${name}`))
    const part = (name: string) => parts(name)[0]
    const price = (bound: 'min' | 'max', control = 'input') => part(bound).cn!.find(node => node.cl?.split(' ').includes(`varo-input-number__${control}`))!
    return {
      panel,
      price,
      statuses: parts('status'),
      count: part('count'),
      active: part('active'),
      rangeError: part('range-error'),
      statusError: part('status-error'),
      apply: part('apply'),
      reset: part('reset'),
      cancel: part('cancel'),
    }
  }
  function send({ sid }: SerializedHostNode, type: 'tap' | 'input' | 'change', value?: string) {
    root.dispatchEvent({ type, currentTarget: { dataset: { sid } }, detail: { value } })
  }
  function tap(...items: SerializedHostNode[]) { for (const item of items) { send(item, 'tap') } }
  return { render, fields, send, tap, parent, onApply, onReset, onCancel }
}

it('owns the mount snapshot and gives count and each Apply independent values', () => {
  const { render, fields, tap, onApply } = filters()
  const expected = { statuses: [0], minPrice: 12.35, maxPrice: 80 }
  const initialValue = { ...expected, statuses: [...expected.statuses] }
  const resultCount = vi.fn((draft: OrderFilterValue) => draft.statuses.length)
  render({ statuses, initialValue, resultCount })
  expect(resultCount).toHaveBeenLastCalledWith(expected)
  expect(text(fields().count)).toBe('预计 1 条结果')
  initialValue.statuses.pop()
  initialValue.minPrice = 0
  const counted = resultCount.mock.lastCall![0]
  counted.statuses.push(false)
  counted.maxPrice = 1
  render({ statuses, initialValue: all, resultCount, error: '请稍后重试' })
  expect(text(fields().panel)).toContain('请稍后重试')
  expect(depth(fields().panel)).toBeLessThanOrEqual(4)
  tap(fields().apply.cn![0])
  expect(onApply).toHaveBeenCalledExactlyOnceWith(expected)
  const submitted = onApply.mock.calls[0][0]
  submitted.statuses.pop()
  submitted.minPrice = 0
  tap(fields().apply)
  expect(onApply).toHaveBeenNthCalledWith(2, expected)
  render({ initialValue: all }, 'next')
  tap(fields().apply)
  expect(onApply).toHaveBeenNthCalledWith(3, all)
})

it('keeps typed selections distinct, retires previous actions and contains native events', () => {
  const { render, fields, send, tap, parent, onApply, onReset } = filters()
  render({ statuses, resultCount: 0 })
  tap(fields().statuses[0])
  const earlier = fields()
  tap(earlier.statuses[1])
  tap(earlier.apply, earlier.reset)
  tap(fields().statuses[2])
  expect(text(fields().active)).toBe('3 项条件')
  expect(text(fields().count)).toBe('预计 0 条结果')
  tap(fields().statuses[0])
  tap(fields().price('min', 'plus'))
  const beforeInput = fields()
  send(beforeInput.price('max'), 'input', '122.35')
  send(fields().price('max'), 'change', '122.35')
  tap(beforeInput.apply.cn![0], beforeInput.reset)
  expect(onApply).not.toHaveBeenCalled()
  expect(onReset).not.toHaveBeenCalled()
  tap(fields().price('max', 'minus'))
  tap(fields().apply)
  expect(onApply).toHaveBeenCalledExactlyOnceWith({ statuses: ['0', false], minPrice: 50, maxPrice: 72.35 })
  expect(parent).not.toHaveBeenCalled()
})

it('preserves a zero ceiling, blocks inverted ranges and resets only the draft, once', () => {
  const { render, fields, tap, onApply, onReset } = filters()
  const resultCount = vi.fn((_draft: OrderFilterValue) => 2)
  render({ initialValue: { maxPrice: 0 }, resultCount })
  expect(resultCount).toHaveBeenLastCalledWith({ ...all, maxPrice: 0 })
  resultCount.mockClear()
  tap(fields().price('min', 'plus'))
  const invalid = fields()
  expect(invalid.rangeError).toBeDefined()
  expect(invalid.count).toBeUndefined()
  expect(invalid.apply.p?.disabled).toBe(true)
  tap(invalid.apply)
  expect(resultCount).not.toHaveBeenCalled()
  tap(invalid.reset)
  expect(onReset).toHaveBeenCalledExactlyOnceWith(all)
  const reset = onReset.mock.calls[0][0]
  reset.statuses.push('done')
  reset.maxPrice = 0
  tap(fields().reset)
  expect(onReset).toHaveBeenCalledOnce()
  expect(onApply).not.toHaveBeenCalled()
  expect(fields().rangeError).toBeUndefined()
  expect(resultCount).toHaveBeenLastCalledWith(all)
  tap(fields().apply)
  expect(onApply).toHaveBeenCalledExactlyOnceWith(all)
})

it('previews and applies the accepted ceiling while its input is temporarily empty', () => {
  const { render, fields, send, tap, onApply } = filters()
  render({ initialValue: { maxPrice: 14 }, resultCount: value => value.maxPrice === 14 ? 2 : 0 })
  const input = fields().price('max')
  send(input, 'input', '')
  expect(fields().price('max').p?.placeholder).toBe('14')
  expect(text(fields().count)).toBe('预计 2 条结果')
  tap(fields().apply)
  send(input, 'input', '2')
  expect(text(fields().count)).toBe('预计 0 条结果')
  tap(fields().apply)
  expect(onApply.mock.calls.map(([value]) => value.maxPrice)).toEqual([14, 2])
})

it('discards numeric inputs from before Reset and choices queued under a replaced status label', () => {
  const { render, fields, send, tap, onApply } = filters()
  render({ statuses, initialValue: { minPrice: 2 } })
  const stale = fields()
  tap(stale.reset)
  send(stale.price('min'), 'input', '300')
  send(stale.price('max'), 'change', '600')
  const original = fields().statuses[0]
  render({ statuses: [{ value: 0, label: '新状态' }] })
  const replacement = fields().statuses[0]
  render({ statuses })
  tap(original, replacement, fields().apply)
  expect(onApply).toHaveBeenCalledExactlyOnceWith(all)
})

it.each(['disabled', 'loading'] as const)('blocks mutations and Apply during %s but leaves Cancel available', (lock) => {
  const { render, fields, send, tap, onApply, onReset, onCancel } = filters()
  const initialValue = { ...all, statuses: ['pending_ship'] }
  render({ initialValue })
  const before = fields()
  render({ [lock]: true })
  const locked = fields()
  send(locked.price('max'), 'input', '100')
  tap(locked.statuses[0], locked.price('min', 'plus'), locked.apply, locked.reset, locked.cancel.cn![0])
  expect(onCancel).toHaveBeenCalledOnce()
  expect(depth(locked.panel)).toBeLessThanOrEqual(4)
  render()
  tap(before.apply, locked.apply, before.reset, locked.reset)
  expect(onApply).not.toHaveBeenCalled()
  expect(onReset).not.toHaveBeenCalled()
  tap(fields().apply)
  expect(onApply).toHaveBeenCalledExactlyOnceWith(initialValue)
})

it.each(['withdrawn', 'disabled'])('rechecks a %s selection live and on a same-array render until Reset', (reason) => {
  const { render, fields, tap, onApply, onReset } = filters()
  const options = [{ value: 0, label: '数字', disabled: false }, { value: '0', label: '文本', disabled: false }]
  const resultCount = vi.fn(() => 1)
  const props = { statuses: options, initialValue: { statuses: [0] }, resultCount }
  render(props)
  const valid = fields()
  expect(valid.apply.p?.disabled).toBe(false)
  resultCount.mockClear()
  if (reason === 'withdrawn') { options.shift() }
  else { options[0].disabled = true }
  tap(valid.apply)
  render(props)
  const invalid = fields()
  expect(invalid.statusError).toBeDefined()
  expect(invalid.apply.p?.disabled).toBe(true)
  expect(invalid.count).toBeUndefined()
  tap(invalid.apply)
  expect(resultCount).not.toHaveBeenCalled()
  expect(onApply).not.toHaveBeenCalled()
  tap(invalid.reset)
  expect(onReset).toHaveBeenCalledExactlyOnceWith(all)
  expect(fields().statusError).toBeUndefined()
  if (reason === 'disabled') { tap(fields().statuses[0]) }
  tap(fields().apply)
  expect(onApply).toHaveBeenCalledExactlyOnceWith(all)
})

it.each([
  { statuses: [statuses[0], statuses[0]] },
  { statuses: [{ value: false, label: ' ' }] },
  { initialValue: { minPrice: -1 } },
  { initialValue: { maxPrice: 10000 } },
  { initialValue: { minPrice: Number.NaN } },
  { initialValue: { maxPrice: 0.001 } },
])('rejects invalid configuration %o', (props) => {
  const { render } = filters()
  expect(() => act(() => render(props))).toThrow()
})
