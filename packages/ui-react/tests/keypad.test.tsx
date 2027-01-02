// @vitest-environment node
import type { ReactNode } from 'react'
import { expect, it, vi } from 'vitest'
import { VNumberKeyboard, VShortPassword } from '../src'
import { mount } from './host'

function mountKeypad(element: ReactNode) {
  const { dispatch, nodes, root } = mount(element)
  function parts(name: string) {
    const all = [...nodes()]
    for (const node of all) {
      if (node.cn) { all.push(...node.cn) }
    }
    return all.filter(node => node.cl?.split(' ').includes(name))
  }
  function press(...labels: string[]) {
    for (const label of labels) {
      const button = parts('varo-number-keyboard')[0]?.cn?.find(node => node.cn?.[0]?.v === label)
      if (!button) { throw new Error(`Missing key: ${label}`) }
      dispatch(button)
    }
  }
  return { nodes, root, parts, press, open: () => dispatch(parts('varo-short-password__cells')[0]) }
}

it('emits extra keys verbatim, separates deletion from dismissal and hides an uncontrolled keyboard', () => {
  const onInput = vi.fn()
  const onDelete = vi.fn()
  const onVisibleChange = vi.fn()
  const onClose = vi.fn()
  const props = { onInput, onDelete, onVisibleChange, onClose }
  const page = mountKeypad(<VNumberKeyboard {...props} defaultVisible extraKey="00" deleteText="Erase" closeText="Hide" />)
  page.press('0', '00', 'Erase', 'Hide')
  expect(onInput.mock.calls).toEqual([['0'], ['00']])
  expect(onDelete).toHaveBeenCalledExactlyOnceWith()
  expect(onVisibleChange).toHaveBeenCalledExactlyOnceWith(false)
  expect(onVisibleChange).toHaveBeenCalledBefore(onClose)
  expect(onClose).toHaveBeenCalledExactlyOnceWith()
  expect(page.nodes()).toEqual([])
})

it('blocks every disabled action and keeps the keyboard controlled without blank or duplicate digits', () => {
  const onInput = vi.fn()
  const onDelete = vi.fn()
  const onVisibleChange = vi.fn()
  const onClose = vi.fn()
  const props = { onInput, onDelete, onVisibleChange, onClose }
  const page = mountKeypad(<VNumberKeyboard {...props} visible disabled extraKey="." />)
  page.press('1', '.', 'Delete', 'Done')
  expect(onInput).not.toHaveBeenCalled()
  expect(onDelete).not.toHaveBeenCalled()
  expect(onVisibleChange).not.toHaveBeenCalled()
  expect(onClose).not.toHaveBeenCalled()
  for (const extraKey of ['0', '  ']) {
    page.root.render(<VNumberKeyboard {...props} visible extraKey={extraKey} />)
    const keys = page.parts('varo-number-keyboard__key').map(node => node.cn?.[0]?.v)
    expect(keys.sort()).toEqual([...'0123456789'])
  }
  page.press('Done', '0')
  expect(onVisibleChange).toHaveBeenCalledExactlyOnceWith(false)
  expect(onClose).toHaveBeenCalledExactlyOnceWith()
  expect(onInput).toHaveBeenCalledExactlyOnceWith('0')
  page.root.render(<VNumberKeyboard defaultVisible visible={false} />)
  expect(page.nodes()).toEqual([])
})

it('preserves leading zeroes and only completes after a change that fills the last cell', () => {
  const events: string[] = []
  const onVisibleChange = vi.fn()
  const page = mountKeypad(
    <VShortPassword
      length={3}
      defaultValue="a0"
      onChange={value => events.push(`change:${value}`)}
      onComplete={value => events.push(`complete:${value}`)}
      onVisibleChange={onVisibleChange}
    />,
  )
  page.open()
  page.open()
  page.press('0', '5', '1', 'Done')
  expect(page.parts('varo-number-keyboard')).toHaveLength(0)
  expect(page.parts('varo-short-password__dot')).toHaveLength(3)
  expect(events).toEqual(['change:00', 'change:005', 'complete:005'])
  page.open()
  page.press('Delete', '4')
  expect(events.slice(3)).toEqual(['change:00', 'change:004', 'complete:004'])
  expect(onVisibleChange.mock.calls).toEqual([[true], [false], [true]])
})

it('serializes identical masked hosts for distinct codes and respects a controlled clear or rejected edit', () => {
  const onChange = vi.fn()
  const onComplete = vi.fn()
  const props = { onChange, onComplete, defaultValue: '145', defaultVisible: true }
  const page = mountKeypad(<VShortPassword {...props} value="03-91742" />)
  expect(page.parts('varo-short-password__dot')).toHaveLength(6)
  const masked = page.nodes()
  expect(JSON.stringify(masked)).not.toContain('039174')
  page.root.render(<VShortPassword {...props} value="816524" />)
  expect(page.nodes()).toEqual(masked)
  page.press('0', 'Delete')
  expect(page.parts('varo-short-password__dot')).toHaveLength(6)
  page.root.render(<VShortPassword {...props} value="" />)
  page.press('Delete', '0', '1')
  expect(page.parts('varo-short-password__dot')).toHaveLength(0)
  expect(onChange.mock.calls).toEqual([['81652'], ['0'], ['1']])
  expect(onComplete).not.toHaveBeenCalled()
})

it.each(['disabled', 'readOnly'] as const)('guards opening and visible keypad actions when %s', (lock) => {
  const onChange = vi.fn()
  const onComplete = vi.fn()
  const onVisibleChange = vi.fn()
  const props = { [lock]: true, length: 2, value: '0', onChange, onComplete, onVisibleChange }
  const page = mountKeypad(<VShortPassword {...props} />)
  page.open()
  expect(page.parts('varo-number-keyboard')).toHaveLength(0)
  page.root.render(<VShortPassword {...props} visible />)
  page.press('1', 'Delete', 'Done')
  expect(onVisibleChange).not.toHaveBeenCalled()
  expect(onChange).not.toHaveBeenCalled()
  expect(onComplete).not.toHaveBeenCalled()
})
