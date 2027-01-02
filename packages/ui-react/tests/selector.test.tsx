// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { VSelectorOption, VSelectorProps } from '../src'
import { View } from '@weapp-vite/react'
import { act, useState } from 'react'
import { describe, expect, expectTypeOf, it, vi } from 'vitest'
import { VSelector } from '../src'
import { mount } from './host'

const options = [
  { value: false, label: '关闭' },
  { value: 0, label: '数字零', description: '数字' },
  { value: '0', label: '字符零' },
  { value: '', label: '空字符' },
] as const
type Value = typeof options[number]['value']

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function selector(initial: VSelectorProps) {
  const outside = vi.fn()
  const render = (props: VSelectorProps) => <View onTap={outside}><VSelector {...props} /></View>
  const page = mount(render(initial))
  const control = () => page.nodes()[0].cn![0]
  const buttons = () => control().cn!
  const active = () => buttons().filter(button => button.cl?.split(' ').includes('varo-active-true')).map(button => text(button.cn![0]))
  const update = (props: VSelectorProps) => page.root.render(render(props))
  function tap(...targets: SerializedHostNode[]) {
    for (const target of targets) { page.dispatch(target) }
  }
  return { ...page, control, buttons, active, update, tap, outside }
}

describe('WeChat React selector', () => {
  it('infers exact mixed unions and passes scalar and array updates to their owners', () => {
    const singles: Value[] = []
    const multiples: Value[][] = []
    function Preferences() {
      const [one, setOne] = useState<Value>()
      const [many, setMany] = useState<Value[]>([])
      return (
        <>
          <VSelector
            options={options}
            value={one}
            onChange={(value) => {
              expectTypeOf(value).toEqualTypeOf<Value>()
              singles.push(value)
              setOne(value)
            }}
          />
          <VSelector
            multiple
            options={options}
            value={many}
            onChange={(values) => {
              expectTypeOf(values).toEqualTypeOf<Value[]>()
              multiples.push(values)
              setMany(values)
            }}
          />
        </>
      )
    }
    const page = mount(<Preferences />)
    for (const index of [0, 1, 2, 3, 1]) {
      page.dispatch(page.nodes()[0].cn![index].cn![0])
      page.dispatch(page.nodes()[1].cn![index])
    }
    expect(singles).toEqual([false, 0, '0', '', 0])
    expect(multiples).toEqual([[false], [false, 0], [false, 0, '0'], [false, 0, '0', ''], [false, '0', '']])
  })

  it('renders no empty control, never auto-selects and retains a hidden local choice by value', () => {
    const onChange = vi.fn()
    const page = selector({ options: [], onChange })
    expect(page.nodes()[0].cn ?? []).toEqual([])
    page.update({ options, onChange })
    expect(page.active()).toEqual([])
    page.tap(page.buttons()[1].cn![1])
    expect(page.active()).toEqual(['数字零'])
    expect(page.buttons()[1].p?.disabled).toBe(true)
    page.tap(page.control(), page.buttons()[1], ...page.buttons()[1].cn!)
    page.update({ options: [options[2]], defaultValue: '0', onChange })
    expect(page.active()).toEqual([])
    page.update({ options: [options[2], { ...options[1], label: '零' }], onChange })
    expect(page.active()).toEqual(['零'])
    expect(onChange).toHaveBeenCalledExactlyOnceWith(0)
    expect(page.outside).not.toHaveBeenCalled()
  })

  it('uses only native buttons and direct text for long labels, descriptions and visible selected states', () => {
    const label = '物品列表'.repeat(45)
    const description = `请核对以下标识：\n${'ABCDEFGHIJK'.repeat(25)}`
    const metadata = vi.fn()
    const records = [{ value: 'private:item', label, description, className: ['local', { custom: true }], onChange: metadata, children: 'private:data' }]
    const page = selector({
      options: records,
      multiple: true,
      defaultValue: ['private:item'],
      id: 'items',
      columns: 4,
      className: ['compact', { theme: true }],
      style: { marginTop: 8 },
    })
    expect(page.control()).toMatchObject({ nn: 'view', p: { id: 'items' }, st: 'margin-top:8px' })
    expect(page.control().cl?.split(' ')).toEqual(expect.arrayContaining(['varo-selector', 'varo-columns-4', 'compact', 'theme']))
    expect(depth(page.control())).toBeLessThanOrEqual(3)
    const [button] = page.buttons()
    expect(button.nn).toBe('button')
    expect(button.cl?.split(' ')).toEqual(expect.arrayContaining(['varo-selector__option', 'varo-active-true', 'custom', 'local']))
    expect(button.cn!.map(node => node.nn)).toEqual(['text', 'text', 'text'])
    expect(button.cn!.map(text)).toEqual([label, '已选', description])
    page.tap(button.cn![1])
    expect(page.active()).toEqual([])
    expect(text(page.control())).not.toContain('已选')
    expect(metadata).not.toHaveBeenCalled()
    expect(page.outside).not.toHaveBeenCalled()
    expect(JSON.stringify([page.nodes(), page.setData.mock.calls])).not.toContain('private:')
  })

  it('keeps explicit undefined controlled in either mode, honors refused requests and retires old mode targets', () => {
    const onChange = vi.fn()
    const single = { options, value: undefined, defaultValue: 0, onChange }
    const multi = { options, multiple: true, value: undefined, defaultValue: [false], onChange } as const
    const page = selector(single)
    expect(page.active()).toEqual([])
    const old = page.buttons()[1]
    page.tap(old, old)
    expect(page.active()).toEqual([])
    page.update({ ...single, value: false })
    expect(page.active()).toEqual(['关闭'])
    page.update(single)
    expect(page.active()).toEqual([])
    page.update(multi)
    expect(page.active()).toEqual([])
    const many = page.buttons()[2]
    page.tap(old, many, many)
    expect(page.active()).toEqual([])
    page.update({ ...multi, value: [0, ''] })
    expect(page.active()).toEqual(['数字零', '空字符'])
    page.update(multi)
    expect(page.active()).toEqual([])
    page.update(single)
    page.tap(old, many, page.buttons()[3])
    expect(onChange.mock.calls).toEqual([[0], [0], [['0']], [['0']], ['']])
    expect(page.outside).not.toHaveBeenCalled()
  })

  it('retires a local toggle after selection and keeps the original typed value until a new render', () => {
    const records = [{ value: 0, label: '零' }, { value: 1, label: '一' }]
    const onChange = vi.fn()
    const page = selector({ options: records, multiple: true, onChange })
    const old = page.buttons()[1]
    records[1].value = 2
    page.tap(old)
    expect(onChange).toHaveBeenCalledExactlyOnceWith([1])
    page.update({ options: [...records], multiple: true, onChange })
    expect(page.active()).toEqual([])
    page.tap(old, old.cn![0], page.buttons()[1])
    expect(onChange.mock.calls).toEqual([[[1]], [[1, 2]]])
    expect(page.outside).not.toHaveBeenCalled()
  })

  it('locks controlled display without a handler but allows local editing in both modes', () => {
    const page = selector({ options, value: false })
    for (const props of [{ options, value: false }, { options, multiple: true, value: [false] }] as const) {
      page.update(props)
      for (const button of page.buttons()) {
        expect(button.p?.disabled).toBe(true)
        page.tap(button, ...button.cn!)
      }
      expect(page.active()).toEqual(['关闭'])
    }
    page.update({ options })
    page.tap(page.buttons()[2])
    expect(page.active()).toEqual(['字符零'])
    page.update({ options, multiple: true })
    page.tap(page.buttons()[1])
    expect(page.active()).toEqual(['数字零'])
    expect(page.outside).not.toHaveBeenCalled()
  })

  it('counts hidden and locked values at both limits and isolates defaults and emitted arrays', () => {
    const choices: readonly VSelectorOption<string>[] = [
      { value: 'a', label: '已锁定', disabled: true },
      { value: 'b', label: '只读', readOnly: true },
      { value: 'c', label: '方式' },
      { value: 'd', label: '天数' },
    ]
    const defaults = ['hidden', 'a', 'b']
    const changes: string[][] = []
    const props: VSelectorProps<string> = {
      multiple: true,
      options: choices,
      defaultValue: defaults,
      min: 3,
      max: 4,
      onChange(values) {
        changes.push(values.slice())
        values.splice(0, values.length, 'dirty')
      },
    }
    const page = mount(<VSelector<string> {...props} />)
    const buttons = () => page.nodes()[0].cn!
    defaults.push('d')
    page.root.render(<VSelector {...props} />)
    expect(buttons().map(button => !!button.p?.disabled)).toEqual([true, true, false, false])
    for (const index of [0, 1, 2, 3]) { page.dispatch(buttons()[index]) }
    expect(buttons().map(button => !!button.p?.disabled)).toEqual([true, true, false, true])
    expect(buttons().filter(button => text(button).includes('已选')).map(text)).toEqual(['已锁定已选', '只读已选', '方式已选'])
    page.dispatch(buttons()[2])
    page.dispatch(buttons()[3])
    expect(changes).toEqual([['hidden', 'a', 'b', 'c'], ['hidden', 'a', 'b'], ['hidden', 'a', 'b', 'd']])
    page.root.render(<VSelector {...props} min={4} />)
    expect(buttons()[3].p?.disabled).toBe(true)
    page.dispatch(buttons()[3])
    expect(changes).toHaveLength(3)
  })

  it('does not let custom serialization hide a replacement option or a changed selection from queued taps', () => {
    const onChange = vi.fn()
    const toJSON = vi.fn(() => 'stable')
    const item = { value: 'photo', label: '相机', toJSON }
    const value = Object.assign(['other'], { toJSON })
    const base = { multiple: true, value, options: [item], onChange } as const
    const page = selector(base)
    const first = page.buttons()[0]
    page.update({ ...base, options: [{ ...item, label: '镜头' }] })
    page.tap(first, first.cn![0])
    const second = page.buttons()[0]
    page.update({ ...base, options: [{ ...item, label: '镜头' }], value: Object.assign(['new'], { toJSON }) })
    page.tap(second)
    page.update(base)
    page.tap(first, second)
    expect(onChange).not.toHaveBeenCalled()
    page.tap(page.buttons()[0])
    expect(onChange).toHaveBeenCalledExactlyOnceWith(['other', 'photo'])
    expect(toJSON).not.toHaveBeenCalled()
  })

  it.each([false, true])('drops obsolete button and nested taps across changes and restoration (multiple: %s)', (multiple) => {
    const onChange = vi.fn()
    const base: VSelectorProps = multiple ? { options, multiple, value: [false], onChange } : { options, value: false, onChange }
    const page = selector(base)
    const replacements: VSelectorProps[] = [
      { ...base, disabled: true },
      { ...base, readOnly: true },
      { ...base, onChange: undefined },
      { ...base, options: [options[1], options[0]] },
      { ...base, options: [options[0]] },
      ...[{ disabled: true }, { readOnly: true }, { label: '新标签' }, { description: '新描述' }, { value: 'replacement' }]
        .map(change => ({ ...base, options: [options[0], { ...options[1], ...change }, options[2], options[3]] })),
    ]
    if (base.multiple) {
      replacements.push({ ...base, value: [false, 'hidden'] }, { ...base, min: 1 }, { ...base, max: 3 })
    }
    else { replacements.push({ ...base, value: '0' }) }
    for (const replacement of replacements) {
      const before = page.buttons()[1]
      page.update(replacement)
      const during = page.buttons()[1]
      page.tap(before, ...before.cn!)
      if (during?.p?.disabled) { page.tap(during, ...during.cn!) }
      page.update(base)
      page.tap(before, ...before.cn!)
      if (during) { page.tap(during, ...during.cn!) }
    }
    expect(onChange).not.toHaveBeenCalled()
    const current = page.buttons()[1]
    page.tap(current.cn![0])
    page.root.render(null)
    page.tap(current, ...current.cn!)
    expect(onChange).toHaveBeenCalledExactlyOnceWith(multiple ? [false, 0] : 0)
    expect(page.outside).not.toHaveBeenCalled()
  })

  it.each<VSelectorProps>([
    { options: [{ value: 0, label: ' \t ' }] },
    { options: [{ value: 1, label: '' }], multiple: true },
    { options: [options[0], options[0]] },
    { options: [options[1], options[1]], multiple: true },
    { options: [{ value: Number.NaN, label: '坏值' }] },
    { options: [{ value: Infinity, label: '非有限值' }], multiple: true },
    { options, value: Infinity },
    { options, multiple: true, defaultValue: [Number.NaN] },
    { options, multiple: true, min: 2, max: 1 },
    { options, multiple: true, min: -1 },
  ])('rejects invalid configuration even when disabled: %j', (props) => {
    expect(() => act(() => { mount(<VSelector {...props} disabled />) })).toThrow(/label|choice|checkboxgroup/i)
  })

  it.each([0, 1.5, 5])('rejects invalid column count %d', (columns) => {
    // @ts-expect-error Simulate a number supplied by an untyped caller.
    const invalid: VSelectorProps = { options, columns }
    expect(() => act(() => { mount(<VSelector {...invalid} />) })).toThrow(/columns/i)
  })
})
