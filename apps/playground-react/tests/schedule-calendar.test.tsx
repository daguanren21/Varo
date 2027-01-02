// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ComponentProps } from 'react'
import type { ScheduleCalendarProps, ScheduleEvent, ScheduleIntent } from '../src/components/blocks/schedule-calendar-actions'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { ScheduleCalendar } from '../src/components/blocks/schedule-calendar'

const slot: ScheduleEvent = { id: 'private-a', date: '2028-02-27', label: '09:00', detail: '南门集合', available: true }
const schedule: ScheduleCalendarProps = {
  minDate: '2028-02-19',
  maxDate: '2028-03-09',
  viewDate: slot.date,
  selectedDate: '2028-02-26',
  mode: 'week',
  events: [slot],
}
type Changes = Partial<ComponentProps<typeof ScheduleCalendar>>

function text(node: SerializedHostNode): string { return node.v ?? node.cn?.map(text).join('') ?? '' }
function depth(node: SerializedHostNode): number { return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0 }

function calendar() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const onIntent = vi.fn<(intent: ScheduleIntent) => void>()
  function snapshot() {
    const block = root.getSnapshot().cn[0].cn![0]
    const nodes = [block]
    for (const node of nodes) { if (node.cn) { nodes.push(...node.cn) } }
    const parts = (name: string) => nodes.filter(node => node.cl?.split(' ').includes(`varo-schedule-calendar__${name}`))
    return {
      block,
      parts,
      buttons: nodes.filter(node => node.nn === 'button'),
      previous: parts('previous')[0],
      next: parts('next')[0],
      day: parts('day')[0],
      week: parts('week')[0],
      dates: parts('date'),
      slots: parts('choose'),
    }
  }
  function render(changes: Changes = {}) {
    root.render(<View onTap={parent}><ScheduleCalendar {...schedule} onIntent={onIntent} {...changes} /></View>)
    return snapshot()
  }
  function tap(...targets: SerializedHostNode[]) {
    for (const { sid } of targets) { root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid } }, detail: {} }) }
  }
  return { render, snapshot, tap, onIntent, parent }
}

it('requests a rolling leap week without changing the supplied view or selection, even with feedback', () => {
  const { render, snapshot, tap, onIntent, parent } = calendar()
  const hidden = { ...slot, id: 'private-b', date: '2028-03-05', label: '下周班次' }
  const week = render({ error: '请重新选择', events: [slot, hidden] })
  expect(depth(week.block)).toBeLessThanOrEqual(4)
  expect(text(week.block)).toContain('请重新选择')
  expect(text(week.block)).toContain(slot.detail)
  expect(text(week.block)).not.toContain(hidden.label)
  expect(week.slots).toHaveLength(1)
  expect(week.parts('empty')).toHaveLength(6)
  expect(week.week.p?.disabled).toBe(true)
  tap(week.week, week.previous, week.next, week.day, ...week.dates, week.slots[0].cn![0])
  expect(onIntent.mock.calls).toEqual([
    [{ action: 'view', mode: 'week', date: '2028-02-20' }],
    [{ action: 'view', mode: 'week', date: hidden.date }],
    [{ action: 'view', mode: 'day', date: slot.date }],
    ...['2028-02-27', '2028-02-28', '2028-02-29', '2028-03-01', '2028-03-02', '2028-03-03', '2028-03-04'].map(date => [{ action: 'date', date }]),
    [{ action: 'choose', id: slot.id, date: slot.date }],
  ])
  const unchanged = snapshot()
  expect(unchanged.dates).toHaveLength(7)
  expect(text(unchanged.parts('selection')[0])).toContain(schedule.selectedDate)
  expect(unchanged.parts('unavailable')).toHaveLength(0)
  expect(parent).not.toHaveBeenCalled()
})

it('moves one calendar day across leap day and allows browsing a disabled date', () => {
  const { render, tap, onIntent } = calendar()
  const leap = render({ mode: 'day', viewDate: '2028-02-29', disabledDates: ['2028-03-01'] })
  expect(leap.dates).toHaveLength(1)
  expect(leap.parts('empty')).toHaveLength(1)
  expect(leap.slots).toHaveLength(0)
  expect(leap.day.p?.disabled).toBe(true)
  tap(leap.day, leap.previous, leap.next, leap.week)
  expect(onIntent.mock.calls).toEqual([
    [{ action: 'view', mode: 'day', date: '2028-02-28' }],
    [{ action: 'view', mode: 'day', date: '2028-03-01' }],
    [{ action: 'view', mode: 'week', date: '2028-02-29' }],
  ])
})

it('clamps week steps to inclusive ISO limits and clips only the visible dates', () => {
  const { render, tap, onIntent } = calendar()
  const bounds = { minDate: '1970-01-01', maxDate: '2100-12-31' }
  tap(render({ ...bounds, viewDate: '1970-01-03' }).previous)
  const first = render({ ...bounds, viewDate: bounds.minDate })
  expect(first.previous.p?.disabled).toBe(true)
  tap(first.previous, first.dates[0])
  const end = render({ ...bounds, viewDate: '2100-12-29' })
  expect(end.dates).toHaveLength(3)
  tap(end.next, end.dates[2])
  const last = render({ ...bounds, viewDate: bounds.maxDate })
  expect(last.next.p?.disabled).toBe(true)
  expect(last.dates).toHaveLength(1)
  tap(last.next)
  expect(onIntent.mock.calls).toEqual([
    [{ action: 'view', mode: 'week', date: bounds.minDate }],
    [{ action: 'date', date: bounds.minDate }],
    [{ action: 'view', mode: 'week', date: bounds.maxDate }],
    [{ action: 'date', date: bounds.maxDate }],
  ])
})

it('keeps every visible offer readable but accepts only a different, explicitly granted slot on an enabled date', () => {
  const { render, tap, onIntent, parent } = calendar()
  const events: ScheduleEvent[] = [
    slot,
    { ...slot, id: 'private-b', label: '10:00', available: false },
    { ...slot, id: 'private-c', label: '11:00', disabled: true },
    { ...slot, id: 'private-d', label: '12:00', busy: true },
    // @ts-expect-error A truthy service value is not an explicit grant.
    { ...slot, id: 'private-e', label: '13:00', available: 'false' },
    { ...slot, id: 'private-f', label: '14:00' },
    { ...slot, id: 'private-g', label: '15:00', date: '2028-02-28' },
  ]
  const page = render({ events, selectedDate: slot.date, selectedEventId: slot.id, disabledDates: ['2028-02-28'] })
  expect(JSON.stringify(page.block)).not.toContain('private-')
  const content = text(page.block)
  for (const event of events) { expect(content).toContain(event.label) }
  expect(page.slots).toHaveLength(events.length)
  expect(page.slots.filter(button => button.p?.disabled)).toHaveLength(6)
  expect(page.dates[0].p?.disabled).toBe(true)
  expect(page.dates[1].p?.disabled).toBe(true)
  tap(page.dates[0], page.dates[1], ...page.slots)
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'choose', id: 'private-f', date: slot.date })
  expect(parent).not.toHaveBeenCalled()
})

it('retains a disabled or out-of-bounds selection until the caller replaces it', () => {
  const { render, tap, onIntent } = calendar()
  const disabled = render({ selectedDate: slot.date, disabledDates: [slot.date] })
  tap(disabled.dates[0], disabled.slots[0])
  const narrowed = { minDate: '2028-02-28', viewDate: '2028-02-28', events: [] }
  const removed = render({ ...narrowed, selectedDate: slot.date })
  for (const page of [disabled, removed]) {
    expect(text(page.parts('selection')[0])).toContain(slot.date)
    expect(page.parts('unavailable')).toHaveLength(1)
  }
  const accepted = render({ ...narrowed, selectedDate: narrowed.viewDate })
  expect(text(accepted.parts('selection')[0])).toContain(narrowed.viewDate)
  expect(accepted.parts('unavailable')).toHaveLength(0)
  expect(onIntent).not.toHaveBeenCalled()
})

it.each([
  ['loading', { loading: true }],
  ['busy', { busy: true }],
  ['disabled', { disabled: true }],
  ['permission removed', { onIntent: undefined }],
] satisfies [string, Changes][])('keeps controls disabled during %s and retires delayed native taps after restoration', (_, change) => {
  const { render, tap, onIntent, parent } = calendar()
  const before = render()
  const locked = render(change)
  expect(locked.buttons).toHaveLength(before.buttons.length)
  for (const button of locked.buttons) { expect(button.p?.disabled).toBe(true) }
  expect(text(locked.block)).toContain(slot.label)
  expect(locked.parts('empty')).toHaveLength('loading' in change ? 0 : 6)
  tap(...before.buttons, ...locked.buttons)
  const restored = render()
  tap(...before.buttons, ...locked.buttons)
  expect(onIntent).not.toHaveBeenCalled()
  expect(parent).not.toHaveBeenCalled()
  tap(restored.slots[0])
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'choose', id: slot.id, date: slot.date })
})

it('does not retarget a queued step or restore taps from a week that left the screen', () => {
  const { render, tap, onIntent, parent } = calendar()
  const week = render()
  const day = render({ mode: 'day', viewDate: '2028-03-06' })
  tap(week.next, week.dates[0], week.slots[0])
  const restored = render()
  tap(week.next, week.dates[0], week.slots[0], day.next, day.dates[0])
  expect(onIntent).not.toHaveBeenCalled()
  expect(parent).not.toHaveBeenCalled()
  tap(restored.next)
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'view', mode: 'week', date: '2028-03-05' })
})

it.each([
  { events: [{ ...slot, date: '2028-02-28' }] },
  { events: [{ ...slot, label: '晚班' }] },
  { events: [{ ...slot, available: false }] },
  { events: [{ ...slot, busy: true }] },
  { events: [{ ...slot, disabled: true }] },
  { selectedEventId: slot.id },
  { disabledDates: [slot.date] },
])('never redirects a queued choice across a changed offer and restoration: %o', (change) => {
  const { render, tap, onIntent, parent } = calendar()
  const [before] = render().slots
  const [during] = render(change).slots
  tap(before, before.cn![0])
  const [after] = render().slots
  tap(before, during)
  expect(onIntent).not.toHaveBeenCalled()
  expect(parent).not.toHaveBeenCalled()
  tap(after)
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'choose', id: slot.id, date: slot.date })
})

it('rechecks a revoked slot and date at dispatch even before another render', () => {
  const { render, tap, onIntent, parent } = calendar()
  const offer = { ...slot }
  const disabledDates: string[] = []
  const page = render({ events: [offer], disabledDates })
  offer.available = false
  tap(page.slots[0])
  offer.available = true
  disabledDates.push(slot.date)
  tap(page.dates[0], page.slots[0])
  expect(onIntent).not.toHaveBeenCalled()
  expect(parent).not.toHaveBeenCalled()
})

it.each([
  { viewDate: '2028-02-18' },
  { minDate: '1969-12-31' },
  { maxDate: '2101-01-01' },
  { selectedDate: '2027-02-29' },
  { disabledDates: ['2028-2-28'] },
  { events: [slot, slot] },
  { events: [{ ...slot, label: ' ' }] },
  { events: [{ ...slot, date: '2028-02-30' }] },
])('rejects invalid configuration without retaining actionable dates or offers: %o', (change) => {
  const { render, tap, onIntent } = calendar()
  const before = render()
  const invalid = render(change)
  expect(invalid.parts('configuration-error').map(text)).toEqual([expect.stringContaining('Schedule configuration rejected')])
  expect(invalid.dates).toHaveLength(0)
  expect(invalid.slots).toHaveLength(0)
  tap(...before.buttons, ...invalid.buttons)
  expect(onIntent).not.toHaveBeenCalled()
})

it('accepts the fiftieth event but rejects an extra event even outside the visible week', () => {
  const { render, tap, onIntent } = calendar()
  const events = Array.from({ length: 50 }, (_, index) => ({ ...slot, id: `private-${index}`, label: `班次 ${index}` }))
  const full = render({ events })
  expect(full.slots).toHaveLength(50)
  tap(full.slots[49])
  const invalid = render({ events: [...events, { ...slot, date: '2028-03-06' }] })
  expect(invalid.parts('configuration-error').map(text)).toEqual([expect.stringContaining('at most 50')])
  expect(invalid.slots).toHaveLength(0)
  tap(full.slots[0])
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'choose', id: events[49].id, date: slot.date })
})
