// @vitest-environment node
import type { VSelectProps } from '../src'
import { expect, it, vi } from 'vitest'
import { VSelect } from '../src'
import { mount } from './host'

const options = [
  { label: 'Zero', value: 0 },
  { label: 'String zero', value: '0' },
  { label: 'Blank', value: '' },
  { label: 'Locked', value: 'locked', disabled: true },
]

function mountSelect(props: VSelectProps) {
  const { root, nodes, dispatch } = mount(<VSelect options={options} {...props} />)
  function parts(name: string) {
    const queue = [...nodes()]
    for (const node of queue) {
      if (node.cn) { queue.push(...node.cn) }
    }
    return queue.filter(node => node.cl?.split(' ').includes(`varo-select__${name}`))
  }
  function get(name: string, label?: string) {
    const node = parts(name).find(node => label === undefined || node.cn?.[0].v === label)
    if (!node) { throw new Error(`Missing select ${name}: ${label ?? ''}`) }
    return node
  }
  return {
    parts,
    get,
    dispatch,
    tap: (name: string, label?: string) => dispatch(get(name, label)),
    input: (value: string) => dispatch(get('filter-input'), 'input', value),
    render: (next: VSelectProps) => root.render(<VSelect options={options} {...next} />),
  }
}

it('keeps the selected keys independent of mutable event payloads', () => {
  const page = mountSelect({
    multiple: true,
    defaultOpen: true,
    onChange(value) { if (Array.isArray(value)) { value.pop() } },
  })
  page.tap('option', 'Zero')
  expect(page.get('option', 'Zero').cl).toContain('varo-active-true')
})

it('closes an unchanged single selection, ignores disabled options and preserves typed values across renders', () => {
  const onChange = vi.fn()
  const onOpenChange = vi.fn()
  const page = mountSelect({ defaultValue: 0, defaultOpen: true, onChange, onOpenChange })
  expect(page.get('option', 'Zero').cl).toContain('varo-active-true')
  expect(page.get('option', 'String zero').cl).toContain('varo-active-false')
  page.tap('option', 'Locked')
  page.tap('option', 'Zero')
  expect(page.parts('panel')).toHaveLength(0)
  expect(onChange).not.toHaveBeenCalled()
  page.tap('control')
  page.tap('option', 'String zero')
  expect(page.get('control').cn?.[0].v).toBe('String zero')
  page.tap('control')
  page.tap('option', 'Blank')
  page.render({ defaultValue: 0, options: [{ label: 'Empty key', value: '' }] })
  expect(page.get('control').cn?.[0].v).toBe('Empty key')
  expect(onChange.mock.calls).toEqual([['0'], ['']])
  expect(onOpenChange.mock.calls).toEqual([[false], [true], [false], [true], [false]])
})

it('keeps rejected controlled clears and treats explicit undefined as controlled empty, even with a default', () => {
  const onChange = vi.fn()
  const onClear = vi.fn()
  const props = { clearable: true, defaultValue: '0', placeholder: 'Choose', onChange, onClear }
  const page = mountSelect({ ...props, value: '' })
  page.tap('clear')
  expect(onChange).toHaveBeenCalledExactlyOnceWith(undefined)
  expect(onClear).toHaveBeenCalledExactlyOnceWith()
  expect(page.get('control').cn?.[0].v).toBe('Blank')
  expect(page.parts('panel')).toHaveLength(0)
  page.render({ ...props, value: undefined })
  expect(page.parts('clear')).toHaveLength(0)
  page.tap('control')
  page.tap('option', 'Zero')
  expect(onChange.mock.calls).toEqual([[undefined], [0]])
  expect(page.get('control').cn?.[0].v).toBe('Choose')
  page.render({ ...props, value: 0 })
  expect(page.get('control').cn?.[0].v).toBe('Zero')
})

it.each([
  { multiple: false, first: 0, next: '0', empty: undefined },
  { multiple: true, first: [0, ''], next: ['0', ''], empty: [] },
])('retires queued clears on a typed selection change without remounting the search input: %#', ({ multiple, first, next, empty }) => {
  const onChange = vi.fn()
  const props = { multiple, clearable: true, filterable: true, onChange }
  const page = mountSelect({ ...props, value: first })
  const clear = page.get('clear')
  const input = page.get('filter-input')
  page.render({ ...props, value: next })
  page.dispatch(clear)
  expect(onChange).not.toHaveBeenCalled()
  expect(page.get('filter-input').sid).toBe(input.sid)
  page.tap('clear')
  expect(onChange).toHaveBeenCalledExactlyOnceWith(empty)
})

it('commits each multiple toggle immediately, closes without resubmitting and clears to an empty array', () => {
  const onChange = vi.fn()
  const onClear = vi.fn()
  const page = mountSelect({ multiple: true, defaultValue: [0], clearable: true, placeholder: 'Pick', onChange, onClear })
  page.tap('control')
  page.tap('option', 'Blank')
  expect(page.get('control').cn?.[0].v).toBe('Zero, Blank')
  page.tap('option', 'Zero')
  expect(page.get('option', 'Zero').cl).toContain('varo-active-false')
  page.tap('confirm')
  expect(page.parts('panel')).toHaveLength(0)
  page.tap('clear')
  expect(page.get('control').cn?.[0].v).toBe('Pick')
  expect(page.parts('clear')).toHaveLength(0)
  expect(onChange.mock.calls).toEqual([[[0, '']], [['']], [[]]])
  expect(onClear).toHaveBeenCalledExactlyOnceWith()
})

it('filters labels independently of the value, allows a tap exit with no matches and resets the query', () => {
  const onSearch = vi.fn()
  const onOpenChange = vi.fn()
  const onChange = vi.fn()
  const page = mountSelect({ defaultValue: 0, filterable: true, clearable: true, onSearch, onOpenChange, onChange })
  page.tap('filter-input')
  page.tap('filter-input')
  expect(page.get('filter-input').p?.value).toBe('Zero')
  page.input('missing')
  expect(page.parts('option')).toHaveLength(0)
  expect(page.get('empty').cn?.[0].v).toBe('暂无匹配项')
  page.tap('toggle')
  expect(page.get('filter-input').p?.value).toBe('Zero')
  page.tap('toggle')
  expect(page.parts('option')).toHaveLength(options.length)
  page.input('  BLan  ')
  expect(page.parts('option')).toHaveLength(1)
  page.input('')
  expect(page.parts('option')).toHaveLength(options.length)
  expect(onChange).not.toHaveBeenCalled()
  page.input('blan')
  page.tap('option', 'Blank')
  expect(page.get('filter-input').p?.value).toBe('Blank')
  expect(onSearch.mock.calls).toEqual([['missing'], ['  BLan  '], [''], ['blan']])
  expect(onOpenChange.mock.calls).toEqual([[true], [false], [true], [false]])
  page.input('zero')
  page.tap('clear')
  expect(page.parts('option')).toHaveLength(options.length)
  expect(page.get('filter-input').p?.value).toBe('')
  expect(onChange.mock.calls).toEqual([[''], [undefined]])
})

it('follows controlled visibility, retaining the query on a rejected dismissal but not after closing', () => {
  const onOpenChange = vi.fn()
  const props = { open: false, defaultOpen: true, onOpenChange, filterable: true, value: 0 }
  const page = mountSelect(props)
  page.input('rejected')
  expect(page.parts('panel')).toHaveLength(0)
  expect(page.get('filter-input').p?.value).toBe('Zero')
  page.render({ ...props, open: true })
  page.input('blank')
  page.tap('dismiss')
  expect(page.get('filter-input').p?.value).toBe('blank')
  expect(page.parts('option')).toHaveLength(1)
  page.render(props)
  page.render({ ...props, open: true })
  expect(page.get('filter-input').p?.value).toBe('Zero')
  expect(page.parts('option')).toHaveLength(options.length)
  expect(onOpenChange.mock.calls).toEqual([[true], [false]])
})

it('allows read-only browsing, drops the filter when locked, and prevents disabled opening and edits', () => {
  const onChange = vi.fn()
  const onOpenChange = vi.fn()
  const onSearch = vi.fn()
  const props = { value: 0, filterable: true, clearable: true, onChange, onOpenChange, onSearch }
  const page = mountSelect(props)
  page.input('blank')
  page.render({ ...props, readOnly: true })
  expect(page.parts('filter-input')).toHaveLength(0)
  expect(page.parts('clear')).toHaveLength(0)
  expect(page.parts('option')).toHaveLength(options.length)
  page.tap('option', 'Blank')
  page.tap('dismiss')
  page.tap('control')
  page.render(props)
  expect(page.get('filter-input').p?.value).toBe('Zero')
  page.tap('toggle')
  page.render({ ...props, disabled: true })
  page.tap('control')
  page.tap('toggle')
  page.input('locked')
  expect(page.parts('clear')).toHaveLength(0)
  expect(page.parts('panel')).toHaveLength(0)
  expect(onSearch).toHaveBeenCalledExactlyOnceWith('blank')
  expect(onChange).not.toHaveBeenCalled()
  expect(onOpenChange.mock.calls).toEqual([[true], [false], [true], [false]])
})
