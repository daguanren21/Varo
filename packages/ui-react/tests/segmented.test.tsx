// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { VRadioGroupProps, VSegmentedOption } from '../src'
import { Text } from '@weapp-vite/react'
import { act, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VRadio, VRadioGroup, VSegmented } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

it.each(['segmented', 'options', 'children'])('keeps explicit undefined controlled before and after a reset (%s)', (kind) => {
  const change = vi.fn()
  const render = (value?: number) => {
    const props = { value, defaultValue: 0, onChange: change }
    if (kind === 'segmented') { return <VSegmented {...props} options={[0, 1]} /> }
    if (kind === 'options') { return <VRadioGroup {...props} options={[0, 1]} /> }
    return (
      <VRadioGroup {...props}>
        <VRadio value={0} />
        <VRadio value={1} />
      </VRadioGroup>
    )
  }
  const page = mount(render())
  const active = () => page.nodes()[0].cn!.findIndex(button => /varo-(?:checked|active)-true/.test(button.cl ?? ''))
  expect(active()).toBe(-1)
  page.dispatch(page.nodes()[0].cn![1])
  expect(change).toHaveBeenCalledOnce()
  expect(active()).toBe(-1)
  page.root.render(render(1))
  expect(active()).toBe(1)
  page.root.render(render())
  expect(active()).toBe(-1)
  expect(change).toHaveBeenCalledOnce()
})

describe('WeChat React segmented selection', () => {
  it('adopts late choices silently and keeps the selected identity when labels or order change', () => {
    const change = vi.fn()
    const render = (options: readonly VSegmentedOption<number>[]) => <VSegmented options={options} onChange={change} />
    const page = mount(render([]))
    expect(page.nodes()).toEqual([])
    const entries = () => page.nodes()[0].cn!
    const active = () => entries().filter(node => node.cl?.includes('varo-active-true')).map(text)
    const locked = [{ value: 1, label: 'Full', disabled: true }, { value: 2, label: 'Booked', readOnly: true }]
    page.root.render(render(locked))
    expect(active()).toEqual([])
    const small = { value: 0, label: 'Small' }
    const large = { value: 3, label: <Text>Large</Text> }
    page.root.render(render([...locked, small, large]))
    expect(active()).toEqual(['Small'])
    for (const entry of entries().slice(0, 3)) { page.dispatch(entry) }
    expect(change).not.toHaveBeenCalled()
    const largeLabel = entries()[3].cn![0]
    page.dispatch(largeLabel)
    expect(change).toHaveBeenCalledExactlyOnceWith(3, 3)
    page.root.render(render([{ ...large, label: <Text>Family</Text> }, small]))
    expect(active()).toEqual(['Family'])
    page.dispatch(entries()[1])
    page.dispatch(largeLabel)
    expect(change.mock.calls).toEqual([[3, 3], [0, 1], [3, 0]])
    page.root.render(render([]))
    page.root.render(render([small, large]))
    expect(active()).toEqual(['Large'])
    page.root.render(render([small]))
    page.dispatch(largeLabel)
    expect(active()).toEqual(['Small'])
    expect(change).toHaveBeenCalledTimes(3)
  })

  it('infers the full union from mixed primitive and labelled choices and dispatches each exact value', () => {
    const options = [{ value: false, label: 'Off' }, { value: 0, label: 'Zero' }, '0'] as const
    const values: (false | 0 | '0')[] = []
    const page = mount(
      <>
        <VSegmented options={options} onChange={value => values.push(value)} />
        <VRadioGroup options={options} onChange={value => values.push(value)} />
      </>,
    )
    for (const group of page.nodes()) {
      for (const item of group.cn!.slice(1)) { page.dispatch(item) }
      page.dispatch(group.cn![0])
    }
    expect(values).toEqual([0, '0', false, 0, '0', false])
  })

  it('retains explicit controlled false and missing values, even when a request is refused', () => {
    const change = vi.fn()
    const options = [false, 0, '0', ''] as const
    const render = (value: string | number | boolean, disabled = false, readOnly = false) => (
      <VSegmented options={options} defaultValue="0" value={value} disabled={disabled} readOnly={readOnly} onChange={change} />
    )
    const page = mount(render(false))
    const buttons = () => page.nodes()[0].cn!
    const active = () => buttons().findIndex(node => node.cl?.includes('varo-active-true'))
    expect(active()).toBe(0)
    page.dispatch(buttons()[0])
    page.dispatch(buttons()[1])
    page.dispatch(buttons()[1])
    expect(active()).toBe(0)
    expect(change.mock.calls).toEqual([[0, 1], [0, 1]])
    page.root.render(render(0, true))
    expect(active()).toBe(1)
    page.dispatch(buttons()[2])
    page.root.render(render('0', false, true))
    expect(active()).toBe(2)
    page.dispatch(buttons()[3])
    expect(change).toHaveBeenCalledTimes(2)
    page.root.render(render('missing'))
    expect(active()).toBe(-1)
    page.dispatch(buttons()[3])
    expect(change).toHaveBeenLastCalledWith('', 3)
    page.root.render(render(''))
    expect(active()).toBe(3)
  })

  it('reports the values rendered by the host even when the input records were edited before dispatch', () => {
    const segment = vi.fn()
    const radio = vi.fn()
    const options = [{ value: 'one', label: 'One' }, { value: 'two', label: 'Two' }]
    const page = mount(
      <>
        <VSegmented options={options} value="one" onChange={segment} />
        <VRadioGroup options={options} value="one" onChange={radio} />
      </>,
    )
    options[1].value = 'three'
    page.dispatch(page.nodes()[0].cn![1])
    page.dispatch(page.nodes()[1].cn![1])
    expect(segment).toHaveBeenCalledExactlyOnceWith('two', 1)
    expect(radio).toHaveBeenCalledExactlyOnceWith('two')
  })

  it('rejects injected style declarations and preserves option labels and explicit styling', () => {
    const page = mount(
      <VSegmented
        options={[{ value: false, label: 0 }]}
        type="text"
        activeColor="red;display:none"
        inactiveColor="var(--hint)"
        style={{ marginTop: 8 }}
      />,
    )
    const root = page.nodes()[0]
    expect(text(root)).toBe('0')
    expect(root.st).toContain('--varo-segmented-inactive:var(--hint)')
    expect(root.st).toContain('margin-top:8px')
    expect(root.st).not.toContain('display')
  })
})

describe('WeChat React radio options', () => {
  it('connects inferred option types to React setters without forwarding unrelated option props', () => {
    const unrelated = vi.fn()
    const options = [{ value: 1, label: 'One', disabled: true }, { value: 2, label: 'Two', onChange: unrelated, children: 'Wrong' }]
    function Amount() {
      const [amount, setAmount] = useState<number>()
      return <VRadioGroup options={options} shape="button" value={amount} onChange={setAmount} />
    }
    const page = mount(<Amount />)
    const buttons = () => page.nodes()[0].cn!
    const active = () => buttons().filter(node => node.cl?.includes('varo-checked-true')).map(text)
    expect(active()).toEqual([])
    page.dispatch(buttons()[0])
    expect(active()).toEqual([])
    page.dispatch(buttons()[1].cn![0])
    expect(active()).toEqual(['Two'])
    expect(unrelated).not.toHaveBeenCalled()
    expect(buttons()[1].cl).toContain('varo-shape-button')
  })

  it('keeps JSX callbacks broad and permits per-radio shape and label overrides', () => {
    const onChange = vi.fn()
    const page = mount(
      <VRadioGroup
        shape="button"
        onChange={(value) => {
        // @ts-expect-error JSX children can supply values from any supported domain.
          const nominal: string = value
          onChange(nominal)
        }}
      >
        <VRadio value={false} label="No" />
        <VRadio value={0} shape="round" label="Unused">Zero</VRadio>
      </VRadioGroup>,
    )
    const [first, last] = page.nodes()[0].cn!
    expect(first.cl).toContain('varo-shape-button')
    expect(last.cl).not.toContain('varo-shape-button')
    expect(text(last)).toBe('Zero')
    page.dispatch(first)
    page.dispatch(last)
    expect(onChange.mock.calls).toEqual([[false], [0]])
    // @ts-expect-error Narrow callbacks require a typed option array, not arbitrary children.
    const unsafe: VRadioGroupProps<string> = { children: <VRadio value={0} /> }
    expect(() => act(() => { page.root.render(<VRadioGroup {...unsafe} options={['yes']} />) })).toThrow(/options or children/)
  })

  it('retires button and label targets when a JSX radio value changes type in the same slot', () => {
    const change = vi.fn()
    const render = (value: number | string) => (
      <VRadioGroup onChange={change}><VRadio value={value} label="Choose" /></VRadioGroup>
    )
    const page = mount(render(0))
    const old = page.nodes()[0].cn![0]
    page.root.render(render('0'))
    page.dispatch(old)
    page.dispatch(old.cn![1])
    expect(change).not.toHaveBeenCalled()
    page.dispatch(page.nodes()[0].cn![0])
    expect(change).toHaveBeenCalledExactlyOnceWith('0')
  })

  it('does not select a disabled replacement from an old event or commit a refused option', () => {
    const change = vi.fn()
    const render = (disabled: boolean) => <VRadioGroup value={0} options={[0, { value: 1, label: 'One', disabled }]} onChange={change} />
    const page = mount(render(false))
    const target = page.nodes()[0].cn![1]
    page.dispatch(target)
    expect(change).toHaveBeenCalledExactlyOnceWith(1)
    expect(page.nodes()[0].cn![0].cl).toContain('varo-checked-true')
    page.root.render(render(true))
    page.dispatch(target)
    page.root.render(<VRadioGroup options={[2, 3]} onChange={change} />)
    page.dispatch(target)
    expect(change).toHaveBeenCalledOnce()
  })
})

it.each([[1, 1], ['x', 'x'], [NaN], [Infinity]])('rejects ambiguous option identities (%j)', (...options) => {
  expect(() => act(() => { mount(<VSegmented options={options} />) })).toThrow(/choice/i)
})
