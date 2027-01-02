// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { AppointmentBookingProps } from '../src/components/blocks/appointment-booking'
import type { BookingIntent } from '../src/components/blocks/appointment-booking-actions'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { AppointmentBooking } from '../src/components/blocks/appointment-booking'

const first = { id: 'private-a', label: '周六' }
const second = { id: 'private-b', label: '周日' }
const morning = { dateId: first.id, id: 'morning', label: '09:00', detail: '南门', available: true }
const afternoon = { dateId: first.id, id: 'afternoon', label: '14:00', available: true }
const sunday = { ...morning, dateId: second.id, detail: '北门' }

function depth(node: SerializedHostNode): number { return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0 }
function text(node: SerializedHostNode): string { return node.v ?? node.cn?.map(text).join('') ?? '' }

function booking() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const onIntent = vi.fn<(intent: BookingIntent) => void>()
  function render(props: Partial<AppointmentBookingProps> = {}) {
    root.render(
      <View onTap={parent}>
        <AppointmentBooking
          dates={[first, second]}
          slots={[morning, afternoon, sunday]}
          dateId={first.id}
          slotId={morning.id}
          statusLabel="演练"
          canSubmit
          canCancel
          onIntent={onIntent}
          {...props}
        />
      </View>,
    )
    const panel = root.getSnapshot().cn[0].cn![0]
    const nodes = [panel]
    for (const node of nodes) { if (node.cn) { nodes.push(...node.cn) } }
    const parts = (name: string) => nodes.filter(node => node.cl?.split(' ').includes(`varo-${name}`))
    return {
      panel,
      dates: parts('time-select__date'),
      slots: parts('time-select__slot'),
      submit: parts('appointment-booking__submit')[0],
      cancel: parts('appointment-booking__cancel')[0],
    }
  }
  function tap(...targets: SerializedHostNode[]) {
    for (const { sid } of targets) { root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid } }, detail: {} }) }
  }
  return { render, tap, onIntent, parent }
}

it('keeps selection controlled and submits only the displayed date and slot, not an unaccepted request', () => {
  const { render, tap, onIntent, parent } = booking()
  const page = render({ error: '请核对时间', submitText: '确认改约', cancelText: '撤销' })
  expect(depth(page.panel)).toBeLessThanOrEqual(4)
  expect(text(page.panel)).toMatch(/演练.*请核对时间.*南门.*撤销.*确认改约/s)
  expect(text(page.panel)).not.toContain('北门')
  expect(JSON.stringify(page.panel)).not.toContain('private-')
  tap(page.dates[0], page.slots[0], page.dates[1], page.slots[1], page.submit.cn![0], page.cancel)
  expect(onIntent.mock.calls).toEqual([
    [{ action: 'date', dateId: second.id }],
    [{ action: 'slot', dateId: first.id, slotId: afternoon.id }],
    [{ action: 'submit', dateId: first.id, slotId: morning.id }],
    [{ action: 'cancel' }],
  ])
  expect(parent).not.toHaveBeenCalled()
  const changed = render({ dateId: second.id, slotId: '' })
  expect(text(changed.panel)).not.toContain('南门')
  tap(changed.submit, changed.slots[0])
  expect(onIntent.mock.calls.slice(4)).toEqual([[{ action: 'slot', dateId: second.id, slotId: sunday.id }]])
})

it.each(['disabled', 'busy', 'loading'] as const)('keeps an explicit cancel available during %s and rejects delayed submissions', (lock) => {
  const { render, tap, onIntent, parent } = booking()
  const initial = render()
  const locked = render({ [lock]: true })
  tap(initial.submit, ...locked.dates, ...locked.slots, locked.submit, locked.cancel.cn![0])
  const active = render()
  tap(initial.submit, locked.submit, active.submit)
  expect(onIntent.mock.calls).toEqual([[{ action: 'cancel' }], [{ action: 'submit', dateId: first.id, slotId: morning.id }]])
  expect(parent).not.toHaveBeenCalled()
})

it.each([
  { canSubmit: false },
  { slotId: '' },
  { dates: [second] },
  { dates: [{ ...first, disabled: true }] },
  { slots: [sunday] },
  { slots: [{ ...morning, busy: true }] },
  { slots: [{ ...morning, available: false }] },
  { onIntent: undefined },
])('does not submit missing, unavailable or ungranted offers: %o', (change) => {
  const { render, tap, onIntent } = booking()
  const before = render()
  const blocked = render({ ...change, canCancel: false })
  expect(blocked.cancel).toBeUndefined()
  expect(blocked.submit.p?.disabled).toBe(true)
  tap(before.submit, before.cancel, blocked.submit)
  const now = render()
  tap(before.submit, before.cancel, blocked.submit)
  expect(onIntent).not.toHaveBeenCalled()
  tap(now.submit)
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'submit', dateId: first.id, slotId: morning.id })
})

it('requires explicit grants and never replays a revoked action after restoration', () => {
  const { render, tap, onIntent } = booking()
  const granted = render()
  // @ts-expect-error A service may return a string instead of the required boolean.
  const cancelOnly = render({ canSubmit: 'false' })
  tap(granted.submit, cancelOnly.submit, cancelOnly.cancel)
  const restored = render()
  tap(granted.submit, cancelOnly.submit)
  expect(onIntent.mock.calls).toEqual([[{ action: 'cancel' }]])

  // @ts-expect-error A truthy non-boolean is not a cancellation grant.
  const submitOnly = render({ canCancel: 'true' })
  expect(submitOnly.cancel).toBeUndefined()
  tap(restored.cancel, submitOnly.submit)
  const latest = render()
  tap(restored.cancel, latest.cancel)
  expect(onIntent.mock.calls.slice(1)).toEqual([
    [{ action: 'submit', dateId: first.id, slotId: morning.id }],
    [{ action: 'cancel' }],
  ])
})

it.each([
  { dateId: second.id },
  { slots: [{ ...morning, label: '10:30' }] },
  { slots: [{ ...morning, detail: '西门' }] },
  { dates: [{ ...first, label: '下周六' }] },
  { statusLabel: '新预约' },
])('does not retarget either previous action to a replacement offer: %o', (change) => {
  const { render, tap, onIntent } = booking()
  const previous = render()
  const updated = render(change)
  tap(previous.submit, previous.cancel)
  const restored = render()
  tap(previous.submit, updated.submit, updated.cancel)
  expect(onIntent).not.toHaveBeenCalled()
  tap(restored.cancel)
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'cancel' })
})
