// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VCalendar, VCalendarCard, VDatePicker, VDateTimePicker, VPickerGroup, VPickerView } from '../src'
import { mount } from './host'

function surface(element: ReactNode) {
  const page = mount(element)
  function all(name: string, nodes: readonly SerializedHostNode[] = page.nodes()): SerializedHostNode[] {
    return nodes.flatMap(node => node.cl?.split(' ').includes(name) ? [node] : node.cn ? all(name, node.cn) : [])
  }
  const get = (name: string, index = 0) => all(name)[index]
  const day = (number: number) => all('varo-calendar-card__day').find(node => node.cn?.[0].v === String(number))!
  const option = (index: number, label: string) => get('varo-picker__column', index).cn!.find(node => node.cn?.[0].v === label)!
  const tap = (name: string, index = 0) => page.dispatch(get(name, index))
  return { ...page, get, day, option, tap, choose: (number: number) => page.dispatch(day(number)) }
}

const bounds = { minDate: '2024-02-28', maxDate: '2024-03-02' }

it('keeps calendar navigation and minute options within the stock four-level template', () => {
  function depth(node: SerializedHostNode): number {
    return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
  }
  for (const picker of [
    <VDatePicker visible value="2024-02-29" />,
    <VDateTimePicker visible mode="range" value={['2024-02-29 23:58', '2024-03-01 00:02']} />,
  ]) {
    const ui = surface(picker)
    expect(depth(ui.nodes()[0])).toBeLessThanOrEqual(4)
    expect(ui.get('varo-calendar-card__next-month').cn?.[0].v).toBe('下个月')
    ui.tap('varo-calendar-card__next-month')
    expect(ui.get('varo-calendar-card__title').cn?.[0].v).toBe('2024-03')
  }
})

describe('multi-day calendar selection', () => {
  it('orders reverse cross-month endpoints, accepts a same-day interval and restarts after a pair', () => {
    const onChange = vi.fn()
    const ui = surface(<VCalendarCard {...bounds} mode="range" defaultMonth="2024-03" onChange={onChange} />)
    ui.choose(3)
    ui.choose(2)
    ui.tap('varo-calendar-card__prev-month')
    ui.choose(27)
    ui.choose(28)
    expect(ui.day(29).cl).toContain('varo-in-range')
    ui.choose(29)
    ui.choose(29)
    expect(onChange.mock.calls).toEqual([
      [['2024-03-02']],
      [['2024-02-28', '2024-03-02']],
      [['2024-02-29']],
      [['2024-02-29', '2024-02-29']],
    ])
  })

  it('requires a complete bounded pair, discards cancelled endpoints and honours a declined controlled commit', () => {
    const props = { ...bounds, visible: true, value: ['2024-02-28', '2024-03-02'] as const, onChange: vi.fn(), onConfirm: vi.fn(), onCancel: vi.fn() }
    const ui = surface(<VCalendar mode="range" {...props} />)
    ui.choose(29)
    ui.tap('varo-calendar__confirm')
    expect(props.onConfirm).not.toHaveBeenCalled()
    ui.tap('varo-calendar__cancel')
    expect(ui.day(28).cl).toContain('varo-active-true')
    expect(props.onCancel).toHaveBeenCalledOnce()
    ui.choose(29)
    ui.tap('varo-calendar-card__next-month')
    ui.root.render(<VCalendar {...props} mode="range" value={['2024-02-28', '2024-03-02']} />)
    ui.choose(1)
    ui.tap('varo-calendar__confirm')
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith(['2024-02-29', '2024-03-01'])
    expect(props.onConfirm.mock.calls).toEqual(props.onChange.mock.calls)
    expect(ui.day(2).cl).toContain('varo-active-true')
    ui.root.render(<VCalendar {...props} mode="range" maxDate="2024-03-01" />)
    ui.tap('varo-calendar__confirm')
    expect(props.onConfirm).toHaveBeenCalledOnce()
  })

  it('toggles sorted dates across months and commits only the final multiple selection', () => {
    const props = { ...bounds, defaultVisible: true, onChange: vi.fn(), onConfirm: vi.fn(), onClose: vi.fn() }
    const ui = surface(<VDatePicker {...props} mode="multiple" defaultMonth="2024-03" />)
    ui.choose(2)
    ui.choose(2)
    ui.tap('varo-date-picker__confirm')
    expect(props.onClose).not.toHaveBeenCalled()
    ui.choose(1)
    ui.tap('varo-calendar-card__prev-month')
    ui.choose(29)
    expect(props.onChange).not.toHaveBeenCalled()
    ui.tap('varo-date-picker__confirm')
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith(['2024-02-29', '2024-03-01'])
    expect(props.onConfirm.mock.calls).toEqual(props.onChange.mock.calls)
    expect(props.onClose).toHaveBeenCalledOnce()
    expect(ui.nodes()).toHaveLength(0)
  })

  it('abandons a range on cancellation and never submits a partial or externally replaced draft', () => {
    const props = { ...bounds, visible: true, onCancel: vi.fn(), onChange: vi.fn(), onConfirm: vi.fn() }
    const ui = surface(<VDatePicker {...props} mode="range" value={['2024-02-28', '2024-02-29']} />)
    ui.choose(28)
    ui.tap('varo-date-picker__close')
    expect(props.onCancel).toHaveBeenCalledOnce()
    expect(ui.day(29).cl).toContain('varo-active-true')
    ui.choose(28)
    ui.choose(28)
    ui.root.render(<VDatePicker {...props} mode="range" value={['2024-03-02', '2024-03-01']} />)
    ui.tap('varo-date-picker__confirm')
    expect(props.onConfirm).not.toHaveBeenCalled()
    expect(props.onChange).not.toHaveBeenCalled()
  })
})

describe('local date and time', () => {
  it('edits both calendar day and minutes without crossing inclusive midnight bounds', () => {
    const props = { min: '2024-02-29 23:58', max: '2024-03-01 00:01', defaultVisible: true, onConfirm: vi.fn(), onChange: vi.fn() }
    const ui = surface(<VDateTimePicker {...props} defaultValue="2024-02-29 23:58" />)
    ui.dispatch(ui.option(1, '57'))
    ui.dispatch(ui.option(0, '22'))
    expect(ui.option(1, '58').cl).toContain('varo-active-true')
    ui.tap('varo-calendar-card__next-month')
    ui.choose(1)
    expect(ui.option(0, '00').cl).toContain('varo-active-true')
    expect(ui.option(1, '02').p?.disabled).toBe(true)
    ui.dispatch(ui.option(1, '01'))
    expect(props.onChange).not.toHaveBeenCalled()
    ui.tap('varo-date-time-picker__confirm')
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith('2024-03-01 00:01')
    expect(props.onConfirm.mock.calls).toEqual(props.onChange.mock.calls)
    expect(ui.nodes()).toHaveLength(0)
  })

  it('confines the second endpoint to the first, rolls back cancellation and honours a parent replacement', () => {
    const props = { visible: true, value: ['2024-02-29 09:30', '2024-02-29 09:45'] as const, onChange: vi.fn(), onConfirm: vi.fn(), onCancel: vi.fn() }
    const ui = surface(<VDateTimePicker mode="range" {...props} />)
    expect(ui.option(1, '46').p?.disabled).toBe(true)
    ui.dispatch(ui.option(1, '35'))
    ui.tap('varo-date-time-picker__endpoint', 1)
    expect(ui.option(1, '34').p?.disabled).toBe(true)
    ui.dispatch(ui.option(1, '40'))
    ui.tap('varo-date-time-picker__cancel')
    expect(props.onCancel).toHaveBeenCalledOnce()
    expect(ui.option(1, '30').cl).toContain('varo-active-true')
    ui.dispatch(ui.option(1, '35'))
    ui.tap('varo-date-time-picker__endpoint', 1)
    ui.dispatch(ui.option(1, '40'))
    ui.tap('varo-date-time-picker__confirm')
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith(['2024-02-29 09:35', '2024-02-29 09:40'])
    expect(ui.option(1, '30').cl).toContain('varo-active-true')
    ui.dispatch(ui.option(1, '31'))
    ui.root.render(<VDateTimePicker {...props} mode="range" value={['2024-03-01 09:10', '2024-03-01 09:55']} />)
    ui.tap('varo-date-time-picker__confirm')
    expect(props.onConfirm).toHaveBeenLastCalledWith(['2024-03-01 09:10', '2024-03-01 09:55'])
    expect(props.onChange).toHaveBeenCalledOnce()
  })

  it('blocks malformed dates, reversed ranges and newly invalid minutes without silently substituting values', () => {
    const props = { visible: true, onConfirm: vi.fn(), onVisibleChange: vi.fn() }
    const ui = surface(<VDateTimePicker {...props} mode="range" value={['2024-03-01 10:00', '2024-03-01 09:59']} />)
    ui.tap('varo-date-time-picker__confirm')
    for (const value of ['', '2023-02-29 10:00', '2024-02-29 24:00', '2024-02-29 01:60', '2024-02-29T10:00']) {
      ui.root.render(<VDateTimePicker {...props} value={value} />)
      ui.tap('varo-date-time-picker__confirm')
    }
    ui.root.render(<VDateTimePicker {...props} value="2024-02-29 10:00" />)
    ui.dispatch(ui.option(1, '15'))
    ui.root.render(<VDateTimePicker {...props} value="2024-02-29 10:00" max="2024-02-29 10:14" />)
    ui.tap('varo-date-time-picker__confirm')
    expect(props.onConfirm).not.toHaveBeenCalled()
    expect(props.onVisibleChange).not.toHaveBeenCalled()
    expect(() => act(() => { mount(<VDateTimePicker min="2024-04-31 09:30" />) })).toThrow(RangeError)
  })

  it.each(['readOnly', 'disabled'] as const)('allows cancellation but no %s selection', (state) => {
    const props = { [state]: true, defaultVisible: true, value: '2024-02-29 10:00', onCancel: vi.fn(), onConfirm: vi.fn() }
    const ui = surface(<VDateTimePicker {...props} />)
    ui.choose(28)
    ui.dispatch(ui.option(1, '10'))
    ui.tap('varo-date-time-picker__confirm')
    expect(props.onConfirm).not.toHaveBeenCalled()
    expect(ui.option(1, '00').cl).toContain('varo-active-true')
    ui.tap('varo-date-time-picker__cancel')
    expect(props.onCancel).toHaveBeenCalledOnce()
  })
})

const rooms = [{ label: 'A', value: 0 }, { label: 'B', value: '0' }, { label: 'C', value: 1, disabled: true }]
const days = [{ label: 'Sat', value: '' }, { label: 'Sun', value: 'Sun' }]
const items = [{ title: 'Room', columns: rooms }, { title: 'Schedule', columns: [days, rooms] }]

describe('embedded and grouped pickers', () => {
  it('emits complete values immediately, preserving scalar types and respecting the controlled view', () => {
    const change = vi.fn()
    const ui = surface(<VPickerView columns={[days, rooms]} value={['', 0]} onChange={change} />)
    ui.dispatch(ui.option(1, 'C'))
    ui.dispatch(ui.option(1, 'A'))
    ui.dispatch(ui.option(1, 'B'))
    expect(change).toHaveBeenCalledExactlyOnceWith(['', '0'])
    expect(ui.option(1, 'A').cl).toContain('varo-active-true')
    ui.root.render(<VPickerView columns={days} defaultValue="Sun" onChange={change} />)
    ui.dispatch(ui.option(0, 'Sat'))
    expect(change).toHaveBeenLastCalledWith('')
    expect(ui.option(0, 'Sat').cl).toContain('varo-active-true')
  })

  it('preserves edits across tabs and commits one typed snapshot in tab order', () => {
    const props = { items, defaultVisible: true, onChange: vi.fn(), onConfirm: vi.fn(), onActiveChange: vi.fn() }
    const ui = surface(<VPickerGroup {...props} />)
    ui.dispatch(ui.option(0, 'B'))
    ui.tap('varo-picker-group__tab', 1)
    ui.tap('varo-picker-group__tab', 1)
    expect(props.onActiveChange).toHaveBeenCalledExactlyOnceWith(1)
    ui.dispatch(ui.option(0, 'Sun'))
    ui.tap('varo-picker-group__tab')
    expect(ui.option(0, 'B').cl).toContain('varo-active-true')
    expect(props.onChange).not.toHaveBeenCalled()
    ui.tap('varo-picker-group__confirm')
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith(['0', ['Sun', 0]])
    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith([
      { value: '0', option: rooms[1] },
      { value: ['Sun', 0], option: [days[1], rooms[0]] },
    ])
    expect(ui.nodes()).toHaveLength(0)
  })

  it('revalidates inactive columns, never resurrects removed selections and discards cancelled drafts', () => {
    const props = { items, visible: true, value: [0, ['', 0]], onChange: vi.fn(), onConfirm: vi.fn(), onCancel: vi.fn() }
    const ui = surface(<VPickerGroup {...props} />)
    ui.dispatch(ui.option(0, 'B'))
    ui.tap('varo-picker-group__tab', 1)
    ui.dispatch(ui.option(0, 'Sun'))
    ui.root.render(<VPickerGroup {...props} items={[{ title: 'Room', columns: [rooms[2]] }, items[1]]} />)
    ui.tap('varo-picker-group__confirm')
    expect(props.onConfirm).not.toHaveBeenCalled()
    ui.root.render(<VPickerGroup {...props} />)
    ui.tap('varo-picker-group__confirm')
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith([0, ['Sun', 0]])
    ui.dispatch(ui.option(0, 'Sun'))
    ui.tap('varo-picker-group__cancel')
    expect(props.onCancel).toHaveBeenCalledOnce()
    expect(ui.option(0, 'Sat').cl).toContain('varo-active-true')
    ui.root.render(<VPickerGroup {...props} disabled />)
    ui.dispatch(ui.option(0, 'Sun'))
    ui.tap('varo-picker-group__confirm')
    expect(props.onConfirm).toHaveBeenCalledOnce()
  })
})
