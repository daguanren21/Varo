// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VDateField, VTimeField } from '../src'
import { mount } from './host'

function mountField(element: ReactNode) {
  const page = mount(element)
  function find(name: string, nodes: readonly SerializedHostNode[] = page.nodes()): SerializedHostNode | undefined {
    for (const node of nodes) {
      if (node.cl?.split(' ').includes(name)) { return node }
      if (node.cn) {
        const match = find(name, node.cn)
        if (match) { return match }
      }
    }
  }
  function column(index: number) {
    return find('varo-picker')!.cn!.filter(node => node.cl?.includes('varo-picker__column'))[index].cn!
  }
  function option(index: number, label: string) {
    return column(index).find(node => node.cn?.[0].v === label)!
  }
  const tap = (name: string) => page.dispatch(find(name)!)
  const choose = (index: number, label: string) => page.dispatch(option(index, label))
  return { ...page, choose, column, find, option, tap }
}

describe('React date fields', () => {
  it('clamps a day across shorter months and leap years without committing the intermediate date', () => {
    const change = vi.fn()
    const draft = vi.fn()
    const confirm = vi.fn()
    const visible = vi.fn()
    const page = mountField(
      <VDateField
        defaultValue="2024-01-31"
        minYear={2023}
        maxYear={2024}
        onChange={change}
        onDraftChange={draft}
        onConfirm={confirm}
        onVisibleChange={visible}
      />,
    )
    page.tap('varo-date-field__control')
    page.choose(1, '02')
    expect(page.column(2)).toHaveLength(29)
    page.choose(0, '2023')
    expect(page.column(2)).toHaveLength(28)
    expect(draft.mock.calls).toEqual([['2024-02-29'], ['2023-02-28']])
    expect(change).not.toHaveBeenCalled()
    expect(page.find('varo-date-field__value')!.cn![0].v).toBe('2024-01-31')
    page.tap('varo-picker__confirm')
    expect(change).toHaveBeenCalledExactlyOnceWith('2023-02-28')
    expect(confirm).toHaveBeenCalledExactlyOnceWith('2023-02-28')
    expect(visible.mock.calls).toEqual([[true], [false]])
    expect(page.find('varo-picker')).toBeUndefined()
    expect(page.find('varo-date-field__value')!.cn![0].v).toBe('2023-02-28')
  })

  it('drops a cancelled draft even when the parent keeps the picker open and replaces the date', () => {
    const props = { visible: true, minYear: 2024, maxYear: 2025, onChange: vi.fn(), onCancel: vi.fn(), onConfirm: vi.fn(), onVisibleChange: vi.fn() }
    const page = mountField(<VDateField {...props} value="2024-03-31" />)
    page.choose(1, '04')
    page.tap('varo-picker__cancel')
    expect(props.onCancel).toHaveBeenCalledExactlyOnceWith()
    expect(props.onVisibleChange).toHaveBeenCalledExactlyOnceWith(false)
    expect(page.column(2)).toHaveLength(31)
    page.tap('varo-picker__confirm')
    page.choose(1, '02')
    page.root.render(<VDateField {...props} value="2025-01-15" />)
    page.tap('varo-picker__confirm')
    expect(props.onConfirm.mock.calls).toEqual([['2024-03-31'], ['2025-01-15']])
    expect(props.onChange).not.toHaveBeenCalled()
  })
})

describe('React time fields', () => {
  it('reconciles minutes across midnight and commits an inclusive endpoint only once', () => {
    const change = vi.fn()
    const draft = vi.fn()
    const page = mountField(
      <VTimeField
        defaultVisible
        defaultValue="23:45"
        min="22:30"
        max="02:15"
        minuteStep={15}
        onChange={change}
        onDraftChange={draft}
      />,
    )
    page.choose(0, '12')
    page.choose(0, '02')
    expect(page.option(1, '30').p?.disabled).toBe(true)
    page.choose(1, '15')
    page.choose(1, '15')
    expect(draft.mock.calls).toEqual([['02:00'], ['02:15']])
    expect(change).not.toHaveBeenCalled()
    page.tap('varo-picker__confirm')
    expect(change).toHaveBeenCalledExactlyOnceWith('02:15')
    expect(page.find('varo-time-field__value')!.cn![0].v).toBe('02:15')
  })

  it('starts an off-step draft in the original hour and restarts a seven-minute step each hour', () => {
    const change = vi.fn()
    const draft = vi.fn()
    const page = mountField(
      <VTimeField value="09:03" visible minuteStep={7} onChange={change} onDraftChange={draft} />,
    )
    expect(page.find('varo-time-field__value')!.cn![0].v).toBe('09:03')
    expect(draft).not.toHaveBeenCalled()
    page.tap('varo-picker__confirm')
    expect(change).toHaveBeenCalledExactlyOnceWith('09:00')
    page.choose(1, '56')
    page.choose(0, '10')
    expect(draft.mock.calls).toEqual([['09:56'], ['10:56']])
  })

  it('preserves an off-step value through an empty domain and recovers on a boundary update', () => {
    const props = { visible: true, value: '10:07', min: '10:01', minuteStep: 15, onChange: vi.fn(), onConfirm: vi.fn(), onVisibleChange: vi.fn() }
    const page = mountField(<VTimeField {...props} max="10:14" />)
    expect(page.find('varo-picker__confirm')!.p?.disabled).toBe(true)
    page.tap('varo-picker__confirm')
    expect(props.onVisibleChange).not.toHaveBeenCalled()
    page.root.render(<VTimeField {...props} max="10:15" />)
    expect(props.onChange).not.toHaveBeenCalled()
    page.tap('varo-picker__confirm')
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith('10:15')
    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith('10:15')
    expect(props.onVisibleChange).toHaveBeenCalledExactlyOnceWith(false)
    expect(page.find('varo-time-field__value')!.cn![0].v).toBe('10:07')
  })

  it('honors controlled visibility and discards edits on external close and rejected confirmation', () => {
    const props = { value: '09:30', minuteStep: 15, onConfirm: vi.fn(), onChange: vi.fn(), onVisibleChange: vi.fn() }
    const page = mountField(<VTimeField {...props} visible={false} defaultVisible />)
    page.tap('varo-time-field__control')
    expect(props.onVisibleChange).toHaveBeenCalledExactlyOnceWith(true)
    expect(page.find('varo-picker')).toBeUndefined()
    page.root.render(<VTimeField {...props} visible />)
    page.choose(1, '45')
    page.root.render(<VTimeField {...props} visible={false} />)
    page.root.render(<VTimeField {...props} visible />)
    page.tap('varo-picker__confirm')
    page.choose(1, '15')
    page.tap('varo-picker__confirm')
    page.tap('varo-picker__confirm')
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith('09:15')
    expect(props.onConfirm.mock.calls).toEqual([['09:30'], ['09:15'], ['09:30']])
  })

  it('clears a nonempty time independently of confirmation and respects controlled empty strings', () => {
    const props = { clearable: true, defaultValue: '09:30', onClear: vi.fn(), onDraftChange: vi.fn(), onChange: vi.fn(), onConfirm: vi.fn() }
    const page = mountField(<VTimeField {...props} defaultVisible value="invalid" />)
    page.tap('varo-time-field__clear')
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith('')
    expect(props.onDraftChange).toHaveBeenCalledExactlyOnceWith('')
    expect(props.onClear).toHaveBeenCalledExactlyOnceWith()
    expect(props.onConfirm).not.toHaveBeenCalled()
    expect(page.find('varo-picker')).toBeUndefined()
    expect(page.find('varo-time-field__value')!.cn![0].v).toBe('invalid')
    page.root.render(<VTimeField {...props} value="" placeholder="Choose a time" />)
    expect(page.find('varo-time-field__clear')).toBeUndefined()
    expect(page.find('varo-time-field__placeholder')!.cn![0].v).toBe('Choose a time')
  })
})

it.each(['readOnly', 'disabled'] as const)('blocks %s fields but allows a forced-open picker to be cancelled', (state) => {
  const props = { [state]: true, onChange: vi.fn(), onDraftChange: vi.fn(), onConfirm: vi.fn(), onCancel: vi.fn(), onVisibleChange: vi.fn() }
  const date = mountField(<VDateField {...props} minYear={2024} maxYear={2025} defaultValue="2024-01-01" defaultVisible />)
  const time = mountField(<VTimeField {...props} defaultValue="09:30" defaultVisible clearable />)
  time.tap('varo-time-field__clear')
  for (const page of [date, time]) {
    page.dispatch(page.column(0)[1])
    page.tap('varo-picker__confirm')
    page.tap('varo-picker__cancel')
  }
  date.tap('varo-date-field__control')
  time.tap('varo-time-field__control')
  expect(props.onChange).not.toHaveBeenCalled()
  expect(props.onDraftChange).not.toHaveBeenCalled()
  expect(props.onConfirm).not.toHaveBeenCalled()
  expect(props.onCancel).toHaveBeenCalledTimes(2)
  expect(props.onVisibleChange.mock.calls).toEqual([[false], [false]])
})
