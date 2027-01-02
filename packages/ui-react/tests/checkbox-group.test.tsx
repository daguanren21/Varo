// @vitest-environment node
import type { CheckboxGroupInstance, CheckboxValue, VCheckboxGroupProps, VCheckboxOption } from '../src'
import { act, Activity, createRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VCheckbox, VCheckboxGroup } from '../src'
import { mount } from './host'

const names = ['Map', 'Water']
const options: readonly VCheckboxOption<string>[] = names.map(value => ({ value, label: value }))

describe('WeChat React checkbox groups', () => {
  it('refuses missing and repeated child identifiers instead of sharing selection accidentally', () => {
    const page = mount(null)
    expect(() => act(() => {
      page.root.render(<VCheckboxGroup><VCheckbox>Missing</VCheckbox></VCheckboxGroup>)
    })).toThrow(/with a value/)
    act(() => { page.root.render(null) })
    expect(() => act(() => {
      page.root.render(
        <VCheckboxGroup>
          <VCheckbox value={0} />
          <VCheckbox value={0} />
        </VCheckboxGroup>,
      )
    })).toThrow(/duplicate/i)
    act(() => { page.root.render(null) })
  })

  it('binds typed options to a string state setter and renders shallow master and item labels', () => {
    function PackingList() {
      const [packed, setPacked] = useState<string[]>(['Map'])
      return (
        <VCheckboxGroup<string>
          id="packing"
          className="kit"
          style={{ color: 'red' }}
          direction="horizontal"
          value={packed}
          options={options}
          onChange={setPacked}
          selectAllLabel="All"
        />
      )
    }
    const page = mount(<PackingList />)
    const buttons = () => page.nodes()[0].cn!
    expect(page.nodes()[0]).toMatchObject({ p: { id: 'packing' }, st: 'color:red' })
    expect(page.nodes()[0].cl).toContain('varo-checkbox-group varo-direction-horizontal')
    expect(page.nodes()[0].cl).toContain('kit')
    expect(buttons().map(button => button.cn![1].v)).toEqual(['All', 'Map', 'Water'])
    expect(buttons()[0].cl).toContain('varo-checkbox-group__all')
    expect(buttons()[0].cl).toContain('varo-state-indeterminate')
    expect(buttons()[1].cl).toContain('varo-checkbox-group__item')
    expect(buttons()[1].cl).toContain('varo-checked-true')
    page.dispatch(buttons()[0].cn![0])
    expect(buttons().every(button => button.cl?.includes('varo-state-checked'))).toBe(true)
    page.dispatch(buttons()[0])
    expect(buttons().every(button => button.cl?.includes('varo-state-unchecked'))).toBe(true)
  })

  it('keeps refused controlled requests on the owner value and notifies an item only for its own accepted tap', () => {
    const change = vi.fn()
    const item = vi.fn()
    const group = (value: readonly string[]) => (
      <VCheckboxGroup value={value} defaultValue={['Water']} selectAllLabel="All" onChange={change}>
        <VCheckbox value="Map" checked label="Ignored" onChange={item}>Map</VCheckbox>
        <><VCheckbox value="Water" defaultChecked label="Water" /></>
      </VCheckboxGroup>
    )
    const page = mount(group([]))
    const buttons = () => page.nodes()[0].cn!
    expect(buttons()[1].cn![1].v).toBe('Map')
    page.dispatch(buttons()[1])
    expect(buttons()[1].cl).toContain('varo-state-unchecked')
    page.dispatch(buttons()[2])
    page.dispatch(buttons()[0])
    expect(change.mock.calls).toEqual([[['Map']], [['Water']], [['Map', 'Water']]])
    page.root.render(group(['Map']))
    expect(buttons()[1].cl).toContain('varo-state-checked')
    expect(item).toHaveBeenCalledExactlyOnceWith(true)
    page.dispatch(buttons()[1])
    expect(item.mock.calls).toEqual([[true], [false]])
    expect(change).toHaveBeenLastCalledWith([])
  })

  it('retires the old select-all button when a filter replaces typed values with identical text', () => {
    const change = vi.fn()
    const render = (values: CheckboxValue[]) => (
      <VCheckboxGroup
        selectAllLabel="All"
        options={values.map(value => ({ value, label: String(value) }))}
        onChange={change}
      />
    )
    const page = mount(render([1, 'a,b']))
    const old = page.nodes()[0].cn![0]
    page.root.render(render(['1', 'a', 'b']))
    page.dispatch(old)
    expect(change).not.toHaveBeenCalled()
    page.dispatch(page.nodes()[0].cn![0])
    expect(change).toHaveBeenCalledExactlyOnceWith(['1', 'a', 'b'])
  })

  it('does not treat arbitrary metadata in option records as React props or callbacks', () => {
    const records = [{ value: 'bag', label: 'Luggage', children: 'private', onChange: 'audit', indeterminate: true }]
    const change = vi.fn()
    const page = mount(<VCheckboxGroup options={records} onChange={next => change(next[0].toUpperCase())} />)
    const button = page.nodes()[0].cn![0]
    expect(button.cn![1].v).toBe('Luggage')
    expect(button.cl).toContain('varo-state-unchecked')
    page.dispatch(button)
    expect(change).toHaveBeenCalledExactlyOnceWith('BAG')
  })

  it('keeps JSX child values heterogeneous and reserves narrow callbacks for typed options', () => {
    const change = vi.fn()
    const page = mount(
      <VCheckboxGroup onChange={(values) => {
        // @ts-expect-error JSX children do not prove that all selected values are strings.
        const strings: string[] = values
        change(strings)
      }}
      >
        <VCheckbox value={0} />
      </VCheckboxGroup>,
    )
    page.dispatch(page.nodes()[0].cn![0])
    expect(change).toHaveBeenCalledExactlyOnceWith([0])
    // @ts-expect-error A narrow generic requires options, not untyped JSX children.
    const unsafe = <VCheckboxGroup<string> onChange={change}><VCheckbox value={false} /></VCheckboxGroup>
    page.root.render(unsafe)
    page.dispatch(page.nodes()[0].cn![0])
    expect(change).toHaveBeenLastCalledWith([0, false])
  })

  it('reads the latest uncontrolled selection across batched actions, taps and callback re-entry', () => {
    const ref = createRef<CheckboxGroupInstance>()
    const changes: CheckboxValue[][] = []
    const item = vi.fn()
    const page = mount(
      <VCheckboxGroup
        ref={ref}
        defaultValue={['Map']}
        onChange={(next) => {
          changes.push(next.slice())
          next.splice(0, next.length, 'dirty')
          if (changes.length === 1) { ref.current!.reverse() }
        }}
      >
        <VCheckbox value="Map" label="Map" onChange={item} />
        <VCheckbox value="Water" label="Water" />
      </VCheckboxGroup>,
    )
    const api = ref.current!
    const map = page.nodes()[0].cn![0]
    act(() => {
      expect(api.toggle(true)).toBe(true)
      expect(api.toggle(false)).toBe(false)
      page.dispatch(map)
      expect(api.reverse()).toBe(true)
    })
    expect(changes).toEqual([['Map', 'Water'], [], ['Map'], ['Water']])
    expect(item).toHaveBeenCalledExactlyOnceWith(true)
    expect(page.nodes()[0].cn![1].cl).toContain('varo-state-checked')
  })

  it('preserves typed identity on option moves and retires removed targets without dropping hidden selections', () => {
    const change = vi.fn()
    const group = (values: CheckboxValue[]) => (
      <VCheckboxGroup<CheckboxValue>
        defaultValue={[0, '']}
        options={values.map(value => ({ value, label: String(value) }))}
        onChange={change}
      />
    )
    const page = mount(group([0, '0', false, '']))
    const [number, string, flag, empty] = page.nodes()[0].cn!
    page.root.render(group([false, '0', 0, '']))
    expect(page.nodes()[0].cn!.map(node => node.sid)).toEqual([flag.sid, string.sid, number.sid, empty.sid])
    page.dispatch(flag)
    page.root.render(group(['0', true]))
    page.dispatch(number)
    page.dispatch(flag)
    page.dispatch(string)
    expect(change.mock.calls).toEqual([[[0, '', false]], [[0, '', false, '0']]])
    page.root.render(group(['', 0]))
    expect(page.nodes()[0].cn!.every(node => node.cl?.includes('varo-state-checked'))).toBe(true)
  })

  it('uses the latest nested child order and handlers for retained targets and bulk actions', () => {
    const ref = createRef<CheckboxGroupInstance>()
    const retired = vi.fn()
    const active = vi.fn()
    const change = vi.fn()
    const page = mount(
      <VCheckboxGroup ref={ref} onChange={change}>
        <VCheckbox value={0} onChange={retired} />
        <VCheckbox value={false} />
      </VCheckboxGroup>,
    )
    const api = ref.current!
    const [number, flag] = page.nodes()[0].cn!
    page.root.render(
      <VCheckboxGroup ref={ref} onChange={change}>
        <>
          <VCheckbox value={false} />
          <VCheckbox value="" />
        </>
        <VCheckbox value={0} onChange={active} />
      </VCheckboxGroup>,
    )
    expect(page.nodes()[0].cn![0].sid).toBe(flag.sid)
    page.dispatch(number)
    act(() => { expect(api.reverse()).toBe(true) })
    expect(change.mock.calls).toEqual([[[0]], [[false, '']]])
    expect(retired).not.toHaveBeenCalled()
    expect(active).toHaveBeenCalledExactlyOnceWith(true)
  })

  it('rejects limits atomically while preserving disabled, read-only and off-screen values', () => {
    const ref = createRef<CheckboxGroupInstance>()
    const change = vi.fn()
    const item = vi.fn()
    const page = mount(
      <VCheckboxGroup ref={ref} min={3} max={4} defaultValue={['Hidden', 'Locked', 'Saved']} selectAllLabel="All" onChange={change}>
        <VCheckbox value="Locked" disabled />
        <VCheckbox value="Saved" readOnly />
        <VCheckbox value="Map" />
        <VCheckbox value="Water" onChange={item} />
      </VCheckboxGroup>,
    )
    const buttons = () => page.nodes()[0].cn!
    for (const index of [0, 1, 2]) {
      expect(buttons()[index].p?.disabled).toBe(true)
      page.dispatch(buttons()[index])
    }
    const api = ref.current!
    expect(api.toggle(true)).toBe(false)
    expect(api.reverse()).toBe(false)
    page.dispatch(buttons()[3])
    expect(buttons()[0].cl).toContain('varo-state-indeterminate')
    expect(buttons()[4].p?.disabled).toBe(true)
    page.dispatch(buttons()[4])
    act(() => { expect(api.reverse()).toBe(true) })
    expect(item).not.toHaveBeenCalled()
    expect(change.mock.calls).toEqual([
      [['Hidden', 'Locked', 'Saved', 'Map']],
      [['Hidden', 'Locked', 'Saved', 'Water']],
    ])
  })

  it('projects option metadata and blocks the last eligible removal at the minimum', () => {
    const change = vi.fn()
    const page = mount(
      <VCheckboxGroup
        defaultValue={['Map']}
        options={[
          { value: 'Map', label: 'Map', className: 'essential', invalid: true },
          { value: 'Water', label: 'Water', readOnly: true },
          { value: 'Compass', label: 'Compass', disabled: true },
        ]}
        min={1}
        selectAllLabel="All"
        onChange={change}
      />,
    )
    const [all, map, water, compass] = page.nodes()[0].cn!
    expect(all.cl).toContain('varo-state-checked')
    expect(map.cl).toContain('essential')
    expect(map.cl).toContain('varo-invalid-true')
    expect(water.cl).toContain('varo-readonly-true')
    expect(compass.cl).toContain('varo-disabled-true')
    for (const button of [all, map, water, compass]) {
      expect(button.p?.disabled).toBe(true)
      page.dispatch(button)
    }
    expect(change).not.toHaveBeenCalled()
  })

  it('preserves the initial uncontrolled snapshot and ignores queued taps while hidden', () => {
    const initial = ['Map']
    const onChange = vi.fn()
    const render = (mode: 'visible' | 'hidden') => (
      <Activity mode={mode}>
        <VCheckboxGroup defaultValue={initial} options={options} selectAllLabel="All" onChange={onChange} />
      </Activity>
    )
    const page = mount(render('visible'))
    const buttons = () => page.nodes()[0].cn!
    initial.push('Water')
    page.root.render(render('visible'))
    expect(buttons()[0].cl).toContain('varo-state-indeterminate')
    page.root.render(render('hidden'))
    page.dispatch(buttons()[0])
    page.dispatch(buttons()[1])
    expect(onChange).not.toHaveBeenCalled()
    page.root.render(render('visible'))
    page.dispatch(buttons()[2])
    expect(onChange).toHaveBeenCalledExactlyOnceWith(['Map', 'Water'])
  })

  it('keeps retained handles subject to current locks and retires them on unmount', () => {
    const ref = createRef<CheckboxGroupInstance>()
    const change = vi.fn()
    const group = (locks: Pick<VCheckboxGroupProps<string>, 'disabled' | 'readOnly'>) => (
      <VCheckboxGroup ref={ref} options={options} onChange={change} invalid selectAllLabel="All" {...locks} />
    )
    const page = mount(group({}))
    const api = ref.current!
    for (const lock of [{ disabled: true }, { readOnly: true }]) {
      page.root.render(group(lock))
      expect(api.toggle()).toBe(false)
      expect(api.reverse()).toBe(false)
      for (const button of page.nodes()[0].cn!) {
        expect(button.cl).toContain('varo-invalid-true')
        expect(button.p?.disabled).toBe(true)
        page.dispatch(button)
      }
    }
    page.root.render(group({}))
    act(() => { expect(api.toggle()).toBe(true) })
    page.root.render(null)
    expect(ref.current).toBeNull()
    expect(api.toggle(false)).toBe(false)
    expect(api.reverse()).toBe(false)
    expect(change).toHaveBeenCalledExactlyOnceWith(names)
  })
})
