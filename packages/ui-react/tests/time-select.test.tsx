// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { TimeSelectDate, TimeSelectSlot, TimeSelectValue, VTimeSelectProps } from '../src'
import { View } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VTimeSelect } from '../src'
import { mount } from './host'

const saturday = { id: ' private:sat ', label: '周六' }
const sunday = { id: 'private:sun', label: '周日' }
const dates: readonly TimeSelectDate[] = [saturday, sunday]
const morning = { dateId: saturday.id, id: 'private:am', label: '09:30', available: true, detail: '东门取件' }
const afternoon = { ...morning, id: 'private:pm', label: '14:30', detail: '南门取件' }
const tomorrow = { ...morning, dateId: sunday.id, label: '10:30' }
const slots: readonly TimeSelectSlot[] = [afternoon, tomorrow, morning]
const day = { dateId: saturday.id, slotId: '' }
const booked = { ...day, slotId: morning.id }

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function picker(initial: Partial<VTimeSelectProps> = {}) {
  const outside = vi.fn()
  const onChange = vi.fn<(value: TimeSelectValue) => void>()
  const render = (props: Partial<VTimeSelectProps>) => (
    <View onTap={outside}>
      <VTimeSelect dates={dates} slots={slots} onChange={onChange} {...props} />
    </View>
  )
  const page = mount(render(initial))
  const control = () => page.nodes()[0].cn![0]
  const parts = (name: string) => control().cn!.filter(node => node.cl?.split(' ').includes(`varo-time-select__${name}`))
  const active = () => control().cn!.filter(node => node.cl?.split(' ').includes('varo-active-true'))
  const update = (props: Partial<VTimeSelectProps>) => page.root.render(render(props))
  function tap(...nodes: SerializedHostNode[]) {
    for (const node of nodes) { page.dispatch(node) }
  }
  return { ...page, control, parts, active, tap, update, outside, onChange }
}

describe('WeChat React time selection', () => {
  it('starts empty, selects only on tap and clears the slot on each date change', () => {
    const page = picker({ id: 'pickup', className: ['compact', { local: true }], style: 'width:280px' })
    expect(page.control()).toMatchObject({ nn: 'view', p: { id: 'pickup' }, st: 'width:280px' })
    expect(page.control().cl?.split(' ')).toEqual(expect.arrayContaining(['varo-time-select', 'compact', 'local']))
    expect(page.parts('date').map(text)).toEqual(['周六', '周日'])
    expect(page.active()).toEqual([])
    expect(page.parts('slot')).toEqual([])
    expect(text(page.parts('message')[0])).toContain('选择日期')
    page.tap(page.control(), page.parts('message')[0], page.parts('date')[0].cn![0])
    expect(page.active().map(text)).toEqual(['周六已选'])
    expect(page.parts('slot').map(node => text(node.cn![0]))).toEqual(['14:30', '09:30'])
    expect(page.onChange.mock.calls).toEqual([[day]])
    page.tap(page.parts('date')[0], page.parts('slot')[1].cn![2])
    expect(page.active().map(text)).toEqual(['周六已选', expect.stringContaining('09:30已选')])
    page.tap(page.parts('slot')[1], page.parts('date')[1])
    expect(page.active().map(text)).toEqual(['周日已选'])
    expect(page.parts('slot').map(text)).toEqual([expect.stringContaining('10:30')])
    page.tap(page.parts('slot')[0])
    expect(page.onChange.mock.calls).toEqual([
      [day],
      [booked],
      [{ dateId: sunday.id, slotId: '' }],
      [{ dateId: sunday.id, slotId: morning.id }],
    ])
    expect(page.outside).not.toHaveBeenCalled()
    const host = JSON.stringify([page.nodes(), page.setData.mock.calls])
    expect(host).not.toContain('private:')
  })

  it('keeps full labels, status and multiline detail within the stock nested host depth', () => {
    const label = '自提点'.repeat(45)
    const detail = `请出示取件码\n  ${'ABCDEFGHIJK'.repeat(25)}`
    const page = picker({ dates: [{ ...saturday, label }], slots: [{ ...morning, label, detail }], value: booked })
    expect(depth(page.control())).toBeLessThanOrEqual(3)
    expect(page.active().map(button => button.nn)).toEqual(['button', 'button'])
    for (const button of page.active()) {
      expect(button.cn![0].nn).toBe('text')
      expect(button.cn![0].cn![0].nn).toBe('#text')
      expect(text(button.cn![0])).toBe(label)
      expect(text(button)).toContain('已选')
    }
    expect(text(page.parts('slot')[0])).toContain(detail)
  })

  it('uses the initial value once and isolates local state from inputs and changed callback payloads', () => {
    const original = Object.freeze({ ...booked })
    const seen: TimeSelectValue[] = []
    const page = picker({
      defaultValue: original,
      dates: Object.freeze([Object.freeze({ ...saturday })]),
      slots: Object.freeze([Object.freeze({ ...afternoon }), Object.freeze({ ...morning })]),
      onChange(value) {
        seen.push({ ...value })
        value.dateId = sunday.id
        value.slotId = ''
      },
    })
    expect(page.active().map(text)).toEqual(['周六已选', expect.stringContaining('09:30已选')])
    page.tap(page.parts('slot')[0])
    page.update({ defaultValue: booked })
    expect(page.active().map(text)).toEqual(['周六已选', expect.stringContaining('14:30已选')])
    expect(seen).toEqual([{ ...day, slotId: afternoon.id }])
    expect(original).toEqual(booked)
  })

  it('leaves refused changes to the owner and treats explicit undefined as a controlled clear', () => {
    const page = picker({ value: undefined, defaultValue: booked })
    page.tap(page.parts('date')[0])
    expect(page.active()).toEqual([])
    expect(page.parts('slot')).toEqual([])
    page.update({ value: booked })
    page.tap(page.parts('slot')[0], page.parts('slot')[0], page.parts('date')[1])
    expect(page.active().map(text)).toEqual(['周六已选', expect.stringContaining('09:30已选')])
    page.update({ value: undefined })
    expect(page.active()).toEqual([])
    expect(page.onChange.mock.calls).toEqual([
      [day],
      [{ ...day, slotId: afternoon.id }],
      [{ ...day, slotId: afternoon.id }],
      [{ dateId: sunday.id, slotId: '' }],
    ])
  })

  it('locks controlled display without a handler but allows standalone local choices', () => {
    const page = picker({ value: day, onChange: undefined })
    for (const target of [...page.parts('date'), ...page.parts('slot')]) { expect(target.p?.disabled).toBe(true) }
    page.update({ onChange: undefined })
    page.tap(page.parts('date')[0])
    page.tap(page.parts('slot')[0])
    expect(page.active().map(text)).toEqual(['周六已选', expect.stringContaining('14:30已选')])
  })

  it('distinguishes missing dates, missing slots, loading and empty choices without auto-selecting or emitting', () => {
    const page = picker({ dates: [], value: booked, loading: true })
    expect(text(page.control())).toContain('加载')
    expect(text(page.control())).not.toContain('暂无')
    page.update({ dates: [], value: booked })
    expect(text(page.control())).toContain('暂无可选日期')
    page.update({ dates: [sunday], value: booked })
    expect(page.parts('slot')).toEqual([])
    expect(text(page.control())).toContain('重新选择')
    page.update({ value: booked, slots: [tomorrow] })
    expect(text(page.control())).toContain('暂无时段')
    page.update({ value: booked, slots: [afternoon] })
    expect(page.active().map(text)).toEqual(['周六已选'])
    page.update({ value: booked })
    expect(page.active().map(text)).toEqual(['周六已选', expect.stringContaining('09:30已选')])
    expect(page.onChange).not.toHaveBeenCalled()
  })

  it('preserves a selected unavailable slot, blocks busy slots and locks every slot on a disabled date', () => {
    const unavailable = { ...morning, available: false }
    const busy = { ...afternoon, busy: true }
    const page = picker({ value: booked })
    const before = page.parts('slot')[0]
    page.update({ value: booked, slots: [busy, unavailable] })
    const pending = page.parts('slot')[0]
    expect(text(pending)).toContain('处理中')
    expect(text(page.active()[1])).toContain('已选 · 不可用')
    expect(page.parts('slot').map(node => node.p?.disabled)).toEqual([true, true])
    page.tap(before, pending, page.parts('slot')[1])
    page.update({ value: day, slots: [unavailable, afternoon] })
    page.tap(page.parts('slot')[0])
    page.update({ value: day, dates: [{ ...saturday, disabled: true }, sunday] })
    expect(page.parts('slot').map(node => node.p?.disabled)).toEqual([true, true])
    page.tap(...page.parts('slot'))
    page.update({ value: day, dates: [saturday, { ...sunday, disabled: true }] })
    page.tap(page.parts('date')[1])
    page.update({ value: booked })
    page.tap(before, pending, page.parts('slot')[0])
    expect(page.onChange.mock.calls).toEqual([[{ ...day, slotId: afternoon.id }]])
    expect(page.outside).not.toHaveBeenCalled()
  })

  it.each(['disabled', 'loading', 'readOnly'] as const)('rejects current and queued taps across %s, unlock and unmount', (lock) => {
    const page = picker({ value: day })
    const before = [page.parts('date')[1], page.parts('slot')[0], page.parts('slot')[1].cn![0]]
    page.update({ value: day, [lock]: true })
    const blocked = [...page.parts('date'), ...page.parts('slot')]
    expect(blocked.map(button => button.p?.disabled)).toEqual([true, true, true, true])
    page.tap(...before, ...blocked, blocked[2].cn![1])
    page.update({ value: day })
    page.tap(...before, ...blocked, page.parts('slot')[1])
    const current = page.parts('date')[1]
    page.root.render(null)
    page.tap(current)
    expect(page.onChange.mock.calls).toEqual([[booked]])
    expect(page.outside).not.toHaveBeenCalled()
  })

  it('retires identical slot targets when switching dates and back without a controlled value', () => {
    const page = picker({ defaultValue: day, slots: [morning, { ...morning, dateId: sunday.id }] })
    const first = page.parts('slot')[0]
    page.tap(page.parts('date')[1])
    const second = page.parts('slot')[0]
    page.tap(first, first.cn![0], page.parts('date')[0])
    page.tap(first, second, second.cn![0], page.parts('slot')[0])
    expect(page.onChange.mock.calls).toEqual([[{ dateId: sunday.id, slotId: '' }], [day], [booked]])
    expect(page.outside).not.toHaveBeenCalled()
  })

  it.each<Partial<VTimeSelectProps>>([
    { value: { dateId: sunday.id, slotId: '' } },
    { value: booked },
    { dates: [sunday] },
    { slots: [] },
    { dates: [{ ...saturday, label: '下周六' }, sunday] },
    { dates: [{ ...saturday, disabled: true }, sunday] },
    { slots: [morning, afternoon] },
    { slots: [afternoon, { ...morning, id: 'new' }] },
    { slots: [afternoon, { ...morning, label: '08:00' }] },
    { slots: [afternoon, { ...morning, detail: '北门' }] },
    { slots: [afternoon, { ...morning, available: false }] },
    { slots: [afternoon, { ...morning, busy: true }] },
  ])('never retargets prior slot or nested SIDs on replacement or restoration: %j', (change) => {
    const page = picker({ value: day })
    const before = page.parts('slot')[1]
    page.update({ value: day, ...change })
    page.tap(before, ...before.cn!)
    page.update({ value: day })
    page.tap(before, ...before.cn!, page.parts('slot')[1])
    expect(page.onChange.mock.calls).toEqual([[booked]])
    expect(page.outside).not.toHaveBeenCalled()
  })

  it.each([{ id: 'new' }, { label: '下周日' }, { disabled: true }])('retires queued dates across replacement and restoration: %j', (change) => {
    const page = picker({ value: day })
    const before = page.parts('date')[1]
    page.update({ value: day, dates: [saturday, { ...sunday, ...change }] })
    page.tap(before, before.cn![0])
    page.update({ value: day })
    page.tap(before, before.cn![0], page.parts('date')[1])
    expect(page.onChange.mock.calls).toEqual([[{ dateId: sunday.id, slotId: '' }]])
    expect(page.outside).not.toHaveBeenCalled()
  })

  it.each<Partial<VTimeSelectProps>>([
    { dates: [saturday, saturday] },
    { dates: [{ ...saturday, id: ' ' }] },
    { dates: [{ ...saturday, label: '\t' }] },
    { slots: [tomorrow, tomorrow] },
    { slots: [{ ...morning, id: '\t' }] },
    { slots: [{ ...morning, dateId: ' ' }] },
    { slots: [{ ...tomorrow, label: '\n' }] },
    { dates: [saturday], slots: [tomorrow, tomorrow] },
  ])('rejects ambiguous IDs and blank labels even while locked or not yet selected: %j', (props) => {
    expect(() => act(() => { mount(<VTimeSelect dates={dates} slots={slots} loading {...props} />) })).toThrow(/VTimeSelect/)
  })

  it('does not turn the string false from a service response into an available slot', () => {
    // @ts-expect-error Simulate a non-boolean value received over the wire.
    const invalid: TimeSelectSlot = { ...morning, available: 'false' }
    expect(() => act(() => { mount(<VTimeSelect dates={dates} slots={[invalid]} value={day} />) })).toThrow(/boolean slot availability/)
  })
})
