// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VCalendar, VCalendarCard } from '../src'
import { mount } from './host'

function calendar(element: ReactNode) {
  const page = mount(element)
  function find(name: string, nodes: readonly SerializedHostNode[] = page.nodes()): SerializedHostNode | undefined {
    for (const node of nodes) {
      if (node.cl?.split(' ').includes(name)) { return node }
      if (node.cn) {
        const child = find(name, node.cn)
        if (child) { return child }
      }
    }
  }
  const cells = () => find('varo-calendar-card__days')!.cn!
  const day = (number: number) => cells().find(node => node.cl?.includes('varo-calendar-card__day') && node.cn?.[0].v === String(number))!
  const choose = (number: number) => page.dispatch(day(number))
  const tap = (name: string) => page.dispatch(find(name)!)
  const title = () => find('varo-calendar-card__title')!.cn![0].v
  const active = () => find('varo-active-true')?.cn?.[0].v
  return { ...page, active, cells, choose, day, find, tap, title }
}

describe('React calendar card', () => {
  it('aligns the leap day under Thursday and only accepts changed dates in the inclusive interval', () => {
    const onChange = vi.fn()
    const onSelect = vi.fn()
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const ui = calendar(
      <VCalendarCard
        defaultValue="2024-02-15"
        weekdays={weekdays}
        minDate="2024-02-10"
        maxDate="2024-02-29"
        onChange={onChange}
        onSelect={onSelect}
      />,
    )
    expect(ui.cells().slice(0, 7).map(node => node.cn![0].v)).toEqual(weekdays)
    expect(ui.cells()[7 + 4].cn![0].v).toBe('1')
    expect(ui.cells()[7 + 4 + 28].cn![0].v).toBe('29')
    expect(ui.day(30)).toBeUndefined()
    expect(ui.day(9).p?.disabled).toBe(true)
    ui.choose(9)
    ui.choose(15)
    ui.choose(10)
    ui.choose(10)
    ui.choose(29)
    expect(ui.active()).toBe('29')
    expect(onChange.mock.calls).toEqual([['2024-02-10'], ['2024-02-29']])
    expect(onSelect.mock.calls).toEqual(onChange.mock.calls)
  })

  it('navigates across December without changing the selection and guards whole-month or year jumps', () => {
    const onMonthChange = vi.fn()
    const onChange = vi.fn()
    const ui = calendar(
      <VCalendarCard
        defaultMonth="2023-12"
        value="2024-01-03"
        minDate="2023-12-31"
        maxDate="2025-01-02"
        onMonthChange={onMonthChange}
        onChange={onChange}
      />,
    )
    ui.tap('varo-calendar-card__prev-month')
    ui.tap('varo-calendar-card__prev-year')
    ui.tap('varo-calendar-card__next-month')
    expect(ui.title()).toBe('2024-01')
    expect(ui.active()).toBe('3')
    ui.tap('varo-calendar-card__next-year')
    expect(ui.title()).toBe('2025-01')
    ui.tap('varo-calendar-card__next-year')
    ui.tap('varo-calendar-card__next-month')
    ui.choose(3)
    expect(onChange).not.toHaveBeenCalled()
    ui.choose(2)
    expect(onChange).toHaveBeenCalledExactlyOnceWith('2025-01-02')
    expect(ui.active()).toBeUndefined()
    ui.tap('varo-calendar-card__prev-year')
    expect(ui.active()).toBe('3')
    expect(onMonthChange.mock.calls).toEqual([['2024-01'], ['2025-01'], ['2024-01']])
  })

  it('leaves controlled months to the parent and never emits a three- or five-digit year', () => {
    const onMonthChange = vi.fn()
    const ui = calendar(<VCalendarCard month="1000-01" onMonthChange={onMonthChange} />)
    ui.tap('varo-calendar-card__prev-year')
    ui.tap('varo-calendar-card__prev-month')
    ui.tap('varo-calendar-card__next-month')
    expect(ui.title()).toBe('1000-01')
    ui.root.render(<VCalendarCard month="9999-12" onMonthChange={onMonthChange} />)
    ui.tap('varo-calendar-card__next-month')
    ui.tap('varo-calendar-card__next-year')
    ui.tap('varo-calendar-card__prev-month')
    expect(ui.title()).toBe('9999-12')
    expect(onMonthChange.mock.calls).toEqual([['1000-02'], ['9999-11']])
    ui.root.render(<VCalendarCard month="2100-02" />)
    expect(ui.day(29)).toBeUndefined()
  })

  it.each([
    { minDate: '2024-2-01' },
    { maxDate: '2023-02-29' },
    { minDate: '2024-04-31' },
    { minDate: '2024-12-01', maxDate: '2024-11-30' },
    { month: '2024-13' },
  ])('rejects malformed calendar configuration %o', (props) => {
    expect(() => act(() => { mount(<VCalendarCard {...props} />) })).toThrow(RangeError)
  })
})

describe('React calendar confirmation', () => {
  it('reveals an externally replaced date unless the app owns month navigation', () => {
    const ui = calendar(<VCalendar visible value="2025-05-12" />)
    ui.choose(14)
    ui.root.render(<VCalendar visible value="2025-06-21" />)
    expect(ui.title()).toBe('2025-06')
    expect(ui.active()).toBe('21')
    ui.tap('varo-calendar-card__next-month')
    ui.root.render(<VCalendar visible value="2025-06-20" />)
    expect(ui.active()).toBe('20')
    ui.root.render(<VCalendarCard value="2025-06-01" />)
    ui.root.render(<VCalendarCard value="2025-07-02" />)
    expect(ui.title()).toBe('2025-07')
    expect(ui.active()).toBe('2')
    ui.root.render(<VCalendarCard month="2025-08" value="2025-09-08" />)
    expect(ui.title()).toBe('2025-08')
  })

  it('stages the selection until confirmation and reopens on the committed date', () => {
    const props = { defaultVisible: true, defaultValue: '2024-01-31', onSelect: vi.fn(), onChange: vi.fn(), onConfirm: vi.fn(), onVisibleChange: vi.fn() }
    const ui = calendar(<VCalendar {...props} />)
    ui.tap('varo-calendar-card__next-month')
    ui.choose(29)
    ui.choose(29)
    expect(props.onSelect).toHaveBeenCalledExactlyOnceWith('2024-02-29')
    expect(props.onChange).not.toHaveBeenCalled()
    ui.tap('varo-calendar__confirm')
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith('2024-02-29')
    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith('2024-02-29')
    expect(props.onVisibleChange).toHaveBeenCalledExactlyOnceWith(false)
    expect(ui.nodes()).toHaveLength(0)
    ui.root.render(<VCalendar {...props} visible />)
    expect(ui.title()).toBe('2024-02')
    expect(ui.active()).toBe('29')
    ui.tap('varo-calendar__confirm')
    expect(props.onChange).toHaveBeenCalledTimes(1)
    expect(props.onConfirm).toHaveBeenCalledTimes(2)
  })

  it('discards drafts on cancel, external close, parent replacement and a declined controlled commit', () => {
    const props = { value: '2025-05-12', visible: true, cancelText: 'Discard', confirmText: 'Save', onCancel: vi.fn(), onChange: vi.fn(), onVisibleChange: vi.fn() }
    const ui = calendar(<VCalendar {...props} />)
    expect(ui.find('varo-calendar__cancel')!.cn![0].v).toBe('Discard')
    expect(ui.find('varo-calendar__confirm')!.cn![0].v).toBe('Save')
    ui.choose(14)
    ui.tap('varo-calendar__cancel')
    expect(props.onCancel).toHaveBeenCalledExactlyOnceWith()
    expect(props.onVisibleChange).toHaveBeenCalledExactlyOnceWith(false)
    expect(ui.active()).toBe('12')
    ui.choose(15)
    ui.root.render(<VCalendar {...props} visible={false} />)
    expect(ui.nodes()).toHaveLength(0)
    ui.root.render(<VCalendar {...props} />)
    expect(ui.active()).toBe('12')
    ui.choose(16)
    ui.root.render(<VCalendar {...props} value="2025-05-20" />)
    expect(ui.active()).toBe('20')
    ui.choose(17)
    ui.tap('varo-calendar__confirm')
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith('2025-05-17')
    expect(ui.active()).toBe('20')
  })

  it('refuses empty, invalid, and newly out-of-range dates until the user chooses an allowed day', () => {
    const props = { visible: true, month: '2025-02', onChange: vi.fn(), onConfirm: vi.fn(), onVisibleChange: vi.fn() }
    const ui = calendar(<VCalendar {...props} />)
    ui.tap('varo-calendar__confirm')
    ui.root.render(<VCalendar {...props} value="2025-02-29" />)
    ui.tap('varo-calendar__confirm')
    ui.choose(15)
    ui.root.render(<VCalendar {...props} value="2025-02-29" maxDate="2025-02-14" />)
    expect(ui.find('varo-calendar__confirm')!.p?.disabled).toBe(true)
    ui.tap('varo-calendar__confirm')
    expect(props.onVisibleChange).not.toHaveBeenCalled()
    expect(props.onConfirm).not.toHaveBeenCalled()
    ui.choose(14)
    ui.tap('varo-calendar__confirm')
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith('2025-02-14')
    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith('2025-02-14')
  })

  it.each(['disabled', 'readOnly'] as const)('blocks synthetic %s mutations but keeps cancellation available', (state) => {
    const props = { [state]: true, defaultVisible: true, value: '2025-02-06', onMonthChange: vi.fn(), onSelect: vi.fn(), onConfirm: vi.fn(), onCancel: vi.fn() }
    const ui = calendar(<VCalendar {...props} />)
    ui.choose(15)
    ui.tap('varo-calendar-card__next-month')
    ui.tap('varo-calendar__confirm')
    expect(props.onSelect).not.toHaveBeenCalled()
    expect(props.onMonthChange).not.toHaveBeenCalled()
    expect(props.onConfirm).not.toHaveBeenCalled()
    ui.tap('varo-calendar__cancel')
    expect(props.onCancel).toHaveBeenCalledExactlyOnceWith()
    expect(ui.nodes()).toHaveLength(0)
  })
})
