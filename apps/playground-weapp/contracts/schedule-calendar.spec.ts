// @vitest-environment node
import { resolve } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { artifactFromProject, createTestProject } from 'weapp-vite/test'

it('retires native schedule buttons instead of targeting the replacement in the same list position', async () => {
  const project = createTestProject({ artifact: artifactFromProject(resolve(__dirname, '../devtools/build')) })
  onTestFinished(() => project.close())
  const first = '2028-01-30'
  const second = '2028-01-31'
  const slot = { id: 'a', date: first, label: 'Morning', available: true }
  const schedule = await project.renderComponent('/blocks-lab/components/blocks/schedule-calendar', {
    properties: { minDate: first, maxDate: '2028-02-01', mode: 'day', viewDate: first, selectedDate: '2028-02-01', events: [slot] },
    events: ['intent'],
  })
  const button = (name: string) => schedule.screen.getByRole('button', { name, exact: true })
  const original = button('Choose Morning')
  const oldDate = button(`Choose date ${first}`)
  await schedule.setProps({ events: [{ ...slot, label: 'Afternoon' }] })
  const replacement = button('Choose Afternoon')
  expect(original.isConnected).toBe(false)
  expect(schedule.emitted('intent')).toEqual([])
  await schedule.user.tap(replacement)
  expect(schedule.emitted('intent')).toEqual([{ action: 'choose', id: slot.id, date: first }])

  await schedule.setProps({ viewDate: second, events: [{ ...slot, date: second, label: 'Afternoon' }] })
  expect(oldDate.isConnected).toBe(false)
  expect(replacement.isConnected).toBe(false)
  expect(schedule.emitted('intent')).toHaveLength(1)
  await schedule.user.tap(button(`Choose date ${second}`))
  await schedule.user.tap(button('Choose Afternoon'))
  expect(schedule.emitted('intent').slice(1)).toEqual([
    { action: 'date', date: second },
    { action: 'choose', id: slot.id, date: second },
  ])

  const active = { ...slot, date: second, label: 'Afternoon' }
  for (const [change, restore] of [
    [{ busy: true }, { busy: false }],
    [{ disabledDates: [second] }, { disabledDates: [] }],
    [{ selectedEventId: slot.id }, { selectedEventId: '' }],
    [{ events: [{ ...active, disabled: true }] }, { events: [active] }],
    [{ events: [{ ...active, available: false }] }, { events: [active] }],
    [{ events: [{ ...active, label: 'Evening' }] }, { events: [active] }],
  ]) {
    const previous = button('Choose Afternoon')
    await schedule.setProps(change)
    expect(previous.isConnected).toBe(false)
    await schedule.setProps(restore)
    expect(previous.isConnected).toBe(false)
    const count = schedule.emitted('intent').length
    await schedule.user.tap(button('Choose Afternoon'))
    expect(schedule.emitted('intent').slice(count)).toEqual([{ action: 'choose', id: slot.id, date: second }])
  }
  const previous = button(`Choose date ${second}`)
  await schedule.setProps({ selectedDate: second })
  expect(previous.isConnected).toBe(false)
  await schedule.setProps({ selectedDate: first })
  expect(previous.isConnected).toBe(false)
  await schedule.user.tap(button(`Choose date ${second}`))
  expect(schedule.emitted('intent').at(-1)).toEqual({ action: 'date', date: second })
})
