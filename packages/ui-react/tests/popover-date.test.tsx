// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { VDatePickerProps } from '../src'
import { Text, View } from '@weapp-vite/react'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VDatePicker, VPopoverClose, VPopoverContent, VPopoverRoot, VPopoverTrigger } from '../src'
import { mount } from './host'

describe('React popover', () => {
  it('contains taps and dismisses exactly once from the trigger, close button or outside', () => {
    const outer = vi.fn()
    const change = vi.fn()
    const close = vi.fn()
    const page = mount(
      <View onTap={outer}>
        <VPopoverRoot defaultOpen onOpenChange={change}>
          <VPopoverTrigger><Text>Details</Text></VPopoverTrigger>
          <VPopoverContent side="right" align="end">
            <Text>Delivery tomorrow</Text>
            <VPopoverClose onClick={close}>Done</VPopoverClose>
          </VPopoverContent>
        </VPopoverRoot>
      </View>,
    )
    const parts = () => page.nodes()[0].cn![0].cn!
    const toggle = () => page.dispatch(parts()[0].cn![0])
    expect(parts()[2].cl).toContain('varo-side-right')
    expect(parts()[2].cl).toContain('varo-align-end')
    page.dispatch(parts()[2].cn![0])
    expect(change).not.toHaveBeenCalled()
    toggle()
    expect(parts()).toHaveLength(1)
    toggle()
    page.dispatch(parts()[2].cn![1])
    expect(close).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'tap' }))
    expect(parts()).toHaveLength(1)
    toggle()
    const backdrop = parts()[1]
    page.dispatch(backdrop)
    page.dispatch(backdrop)
    expect(parts()).toHaveLength(1)
    expect(change.mock.calls).toEqual([[false], [true], [false], [true], [false]])
    expect(outer).not.toHaveBeenCalled()
  })

  it('leaves open decisions to the parent and blocks disabled controls and outside requests', () => {
    const change = vi.fn()
    const click = vi.fn()
    const popover = (open: boolean, disabled = false, buttonsDisabled = false) => (
      <VPopoverRoot defaultOpen open={open} disabled={disabled} onOpenChange={change}>
        <VPopoverTrigger disabled={buttonsDisabled} onClick={click}>Show</VPopoverTrigger>
        <VPopoverContent><VPopoverClose disabled={buttonsDisabled} onClick={click}>Close</VPopoverClose></VPopoverContent>
      </VPopoverRoot>
    )
    const page = mount(popover(false))
    const parts = () => page.nodes()[0].cn!
    page.dispatch(parts()[0])
    expect(parts()).toHaveLength(1)
    page.root.render(popover(true, true))
    expect(parts()[0].p?.disabled).toBe(true)
    expect(parts()[2].cn![0].p?.disabled).toBe(true)
    page.dispatch(parts()[0])
    page.dispatch(parts()[1])
    page.dispatch(parts()[2].cn![0])
    page.root.render(popover(true, false, true))
    page.dispatch(parts()[0])
    page.dispatch(parts()[2].cn![0])
    expect(click).toHaveBeenCalledOnce()
    expect(change).toHaveBeenCalledExactlyOnceWith(true)
    page.dispatch(parts()[1])
    expect(change.mock.calls).toEqual([[true], [false]])
    expect(parts()[2].cl).toContain('varo-state-open')
    page.root.render(popover(false))
    expect(parts()).toHaveLength(1)
  })

  it('rejects every part without a popover root', () => {
    for (const Part of [VPopoverTrigger, VPopoverContent, VPopoverClose]) {
      expect(() => act(() => { mount(<Part />) })).toThrow('Popover parts must be used inside VPopoverRoot')
    }
  })
})

type SingleDateProps = Extract<VDatePickerProps, { mode?: 'single' }>

function picker(props: SingleDateProps) {
  const page = mount(<VDatePicker {...props} />)
  const render = (next: SingleDateProps) => page.root.render(<VDatePicker {...props} {...next} />)
  function find(name: string, nodes: readonly SerializedHostNode[] = page.nodes()): SerializedHostNode | undefined {
    for (const node of nodes) {
      if (node.cl?.split(' ').includes(name)) { return node }
      if (node.cn) {
        const child = find(name, node.cn)
        if (child) { return child }
      }
    }
  }
  const tap = (name: string) => page.dispatch(find(name)!)
  const day = (number: number) => find('varo-calendar-card__days')!.cn!.find(node =>
    node.cl?.includes('varo-calendar-card__day') && node.cn?.[0].v === String(number),
  )!
  return { ...page, render, find, tap, day }
}

describe('React date picker', () => {
  it('changes immediately, preserves the choice on close and confirms without changing it again', () => {
    const props = {
      defaultVisible: true,
      defaultValue: '2024-01-31',
      closeText: 'Close',
      confirmText: 'Save',
      weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      onChange: vi.fn(),
      onMonthChange: vi.fn(),
      onConfirm: vi.fn(),
      onVisibleChange: vi.fn(),
      onClose: vi.fn(),
    }
    const ui = picker(props)
    expect(ui.find('varo-calendar-card__weekday')!.cn![0].v).toBe('Sun')
    expect(ui.find('varo-date-picker__close')!.cn![0].v).toBe('Close')
    expect(ui.find('varo-date-picker__confirm')!.cn![0].v).toBe('Save')
    ui.tap('varo-calendar-card__next-month')
    expect(props.onMonthChange).toHaveBeenCalledExactlyOnceWith('2024-02')
    ui.dispatch(ui.day(29))
    ui.dispatch(ui.day(29))
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith('2024-02-29')
    expect(props.onVisibleChange).not.toHaveBeenCalled()
    ui.tap('varo-date-picker__close')
    expect(props.onConfirm).not.toHaveBeenCalled()
    expect(ui.nodes()).toHaveLength(0)
    ui.render({ visible: true })
    expect(ui.day(29).cl).toContain('varo-active-true')
    ui.tap('varo-date-picker__confirm')
    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith('2024-02-29')
    expect(props.onChange).toHaveBeenCalledOnce()
    expect(props.onVisibleChange.mock.calls).toEqual([[false], [false]])
    expect(props.onClose).toHaveBeenCalledTimes(2)
    expect(ui.day(29).cl).toContain('varo-active-true')
  })

  it('confirms only the current parent value, including after a rejected selection or external month change', () => {
    const props = {
      defaultVisible: true,
      visible: false,
      value: '',
      defaultValue: '2024-05-10',
      onChange: vi.fn(),
      onConfirm: vi.fn(),
      onVisibleChange: vi.fn(),
    }
    const ui = picker(props)
    expect(ui.nodes()).toHaveLength(0)
    ui.render({ visible: true, month: '2024-05' })
    ui.dispatch(ui.day(16))
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith('2024-05-16')
    expect(ui.find('varo-active-true')).toBeUndefined()
    ui.tap('varo-date-picker__confirm')
    expect(props.onVisibleChange).not.toHaveBeenCalled()
    ui.render({ visible: true, value: '2024-06-12' })
    expect(ui.find('varo-calendar-card__title')!.cn![0].v).toBe('2024-06')
    expect(ui.day(12).cl).toContain('varo-active-true')
    ui.dispatch(ui.day(13))
    ui.tap('varo-date-picker__confirm')
    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith('2024-06-12')
    expect(props.onVisibleChange).toHaveBeenCalledExactlyOnceWith(false)
    expect(props.onConfirm).toHaveBeenCalledBefore(props.onVisibleChange)
    expect(props.onChange.mock.calls).toEqual([['2024-05-16'], ['2024-06-13']])
  })

  it('refuses impossible and out-of-range values, then closes once on a valid selection', () => {
    const props = {
      defaultVisible: true,
      month: '2025-02',
      minDate: '2025-02-10',
      maxDate: '2025-03-01',
      onChange: vi.fn(),
      onConfirm: vi.fn(),
      onVisibleChange: vi.fn(),
    }
    const ui = picker(props)
    for (const value of ['2025-02-29', '2025-02-09', '2025-03-02']) {
      ui.render({ value })
      expect(ui.find('varo-date-picker__confirm')!.p?.disabled).toBe(true)
      ui.tap('varo-date-picker__confirm')
    }
    expect(props.onVisibleChange).not.toHaveBeenCalled()
    ui.render({})
    ui.dispatch(ui.day(9))
    ui.dispatch(ui.day(10))
    const confirm = ui.find('varo-date-picker__confirm')!
    ui.dispatch(confirm)
    ui.dispatch(confirm)
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith('2025-02-10')
    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith('2025-02-10')
    expect(props.onVisibleChange).toHaveBeenCalledExactlyOnceWith(false)
    expect(ui.nodes()).toHaveLength(0)
  })

  it.each(['disabled', 'readOnly'] as const)('prevents %s mutations without trapping the panel', (state) => {
    const props = {
      [state]: true,
      defaultVisible: true,
      defaultValue: '2025-01-15',
      onChange: vi.fn(),
      onMonthChange: vi.fn(),
      onConfirm: vi.fn(),
      onVisibleChange: vi.fn(),
    }
    const ui = picker(props)
    ui.dispatch(ui.day(16))
    ui.tap('varo-calendar-card__next-month')
    ui.tap('varo-date-picker__confirm')
    expect(props.onChange).not.toHaveBeenCalled()
    expect(props.onMonthChange).not.toHaveBeenCalled()
    expect(props.onConfirm).not.toHaveBeenCalled()
    expect(props.onVisibleChange).not.toHaveBeenCalled()
    ui.tap('varo-date-picker__close')
    expect(props.onVisibleChange).toHaveBeenCalledExactlyOnceWith(false)
    expect(ui.nodes()).toHaveLength(0)
  })
})
