// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { PickerColumn, VPickerProps } from '../src'
import { describe, expect, it, vi } from 'vitest'
import { VPicker } from '../src'
import { mount } from './host'

function picker(props: VPickerProps) {
  const page = mount(<VPicker {...props} />)
  const column = (index: number) => page.nodes()[0].cn![index + 1].cn!
  const toolbar = () => page.nodes()[0].cn![0].cn!
  const active = (index: number) => column(index).find(option => option.cl?.includes('varo-active-true'))?.cn?.[0].v
  return {
    active,
    cancel: () => page.dispatch(toolbar()[0]),
    confirm: () => page.dispatch(toolbar()[2]),
    confirmDisabled: () => toolbar()[2].p?.disabled,
    choose: (index: number, item: number) => page.dispatch(column(index)[item]),
    update: (next: Partial<VPickerProps>) => page.root.render(<VPicker {...props} {...next} />),
    visible: () => page.nodes().length > 0,
    depth: () => depth(page.nodes()[0]),
  }
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

const seats: PickerColumn = [
  { value: 'disabled', label: 'Closed', disabled: true },
  { value: 0, label: 'Zero' },
  { value: '0', label: 'String zero' },
  { value: '', label: 'Empty' },
]
const meals: PickerColumn = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]

describe('React picker draft lifecycle', () => {
  it('keeps ordering and options intact on a repeated confirmation without closing', () => {
    const confirmed = vi.fn()
    const ui = picker({
      visible: true,
      columns: [seats, meals],
      value: [0, 'b'],
      onConfirm: ({ option, value }) => {
        if (Array.isArray(option)) { confirmed(option.pop()?.label, value) }
      },
    })
    ui.confirm()
    ui.confirm()
    expect(confirmed.mock.calls).toEqual([['B', [0, 'b']], ['B', [0, 'b']]])
  })

  it('protects the accepted multi-column values when a confirmation handler consumes its array', () => {
    const ui = picker({
      columns: [seats, meals],
      defaultVisible: true,
      onConfirm: ({ value }) => { if (Array.isArray(value)) { value.reverse() } },
    })
    ui.choose(0, 2)
    ui.choose(1, 1)
    ui.confirm()
    ui.update({ visible: true })
    expect([ui.active(0), ui.active(1)]).toEqual(['String zero', 'B'])
  })

  it('separates a single-column draft from accepted values and ignores disabled or repeated taps', () => {
    const draft = vi.fn()
    const change = vi.fn()
    const confirm = vi.fn()
    const ui = picker({ columns: seats, defaultVisible: true, defaultValue: 0, onDraftChange: draft, onChange: change, onConfirm: confirm })
    ui.choose(0, 0)
    ui.choose(0, 1)
    expect(draft).not.toHaveBeenCalled()
    ui.choose(0, 2)
    expect(draft).toHaveBeenCalledExactlyOnceWith({ value: '0', option: seats[2] })
    expect(change).not.toHaveBeenCalled()
    ui.confirm()
    expect(ui.visible()).toBe(false)
    expect(change).toHaveBeenCalledExactlyOnceWith('0')
    expect(confirm).toHaveBeenCalledExactlyOnceWith({ value: '0', option: seats[2] })
    ui.update({ visible: true })
    expect(ui.active(0)).toBe('String zero')
    ui.confirm()
    expect(change).toHaveBeenCalledTimes(1)
    expect(confirm).toHaveBeenCalledTimes(2)
  })

  it('retains valid choices across option refreshes, discards removed values and respects external changes', () => {
    const draft = vi.fn()
    const change = vi.fn()
    const ui = picker({ columns: [seats, meals], value: ['0', 'a'], visible: true, onDraftChange: draft, onChange: change })
    expect(ui.depth()).toBeLessThanOrEqual(3)
    ui.choose(0, 3)
    ui.choose(1, 1)
    expect(draft).toHaveBeenLastCalledWith({ value: ['', 'b'], option: meals[1], columnIndex: 1 })
    ui.update({ value: ['0', 'a'], columns: [seats.slice(1), meals.slice(0, 1)] })
    expect([ui.active(0), ui.active(1)]).toEqual(['Empty', 'A'])
    ui.update({ columns: [seats, meals] })
    expect(ui.active(1)).toBe('A')
    ui.update({ value: [0, 'b'] })
    expect([ui.active(0), ui.active(1)]).toEqual(['Zero', 'B'])
    expect(draft).toHaveBeenCalledTimes(2)
    expect(change).not.toHaveBeenCalled()
  })

  it('confirms the typed options in column order, without overwriting a controlled value', () => {
    const confirm = vi.fn()
    const change = vi.fn()
    const ui = picker({ columns: [seats, meals], value: [0, 'b'], visible: true, onChange: change, onConfirm: confirm })
    ui.choose(1, 0)
    ui.choose(0, 3)
    ui.confirm()
    expect(change).toHaveBeenCalledExactlyOnceWith(['', 'a'])
    expect(confirm).toHaveBeenCalledExactlyOnceWith({ option: [seats[3], meals[0]], value: ['', 'a'] })
    ui.update({ visible: false })
    ui.update({ visible: true })
    expect([ui.active(0), ui.active(1)]).toEqual(['Zero', 'B'])
    ui.confirm()
    expect(change).toHaveBeenCalledTimes(1)
    expect(confirm).toHaveBeenCalledTimes(2)
  })

  it('allows cancel but never commits a partial selection or silently accepts a refused close', () => {
    const confirm = vi.fn()
    const cancel = vi.fn()
    const visibility = vi.fn()
    const ui = picker({ columns: [seats, []], value: [0, 'b'], visible: true, onCancel: cancel, onVisibleChange: visibility, onConfirm: confirm })
    expect(ui.confirmDisabled()).toBe(true)
    ui.confirm()
    ui.update({ columns: [seats, [seats[0]]] })
    ui.confirm()
    expect(visibility).not.toHaveBeenCalled()
    ui.update({ columns: [seats, meals], confirmDisabled: true })
    expect(ui.active(1)).toBe('B')
    ui.choose(0, 2)
    ui.confirm()
    expect(confirm).not.toHaveBeenCalled()
    ui.cancel()
    expect(cancel).toHaveBeenCalledExactlyOnceWith()
    expect(visibility).toHaveBeenCalledExactlyOnceWith(false)
    expect(ui.visible()).toBe(true)
    expect(ui.active(0)).toBe('Zero')
  })

  it('reopens from parent state after an external dismissal and rejects edits while disabled', () => {
    const change = vi.fn()
    const ui = picker({ columns: seats, visible: true, value: '', onChange: change })
    ui.choose(0, 1)
    ui.update({ visible: false })
    expect(ui.visible()).toBe(false)
    ui.update({ visible: true, disabled: true })
    ui.choose(0, 1)
    ui.confirm()
    expect(ui.active(0)).toBe('Empty')
    expect(change).not.toHaveBeenCalled()
  })
})
