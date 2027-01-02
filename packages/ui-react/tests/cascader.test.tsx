// @vitest-environment node
import type { VCascaderProps } from '../src'
import { describe, expect, it, vi } from 'vitest'
import { VCascader } from '../src'
import { mount } from './host'

const options = [
  { value: 0, label: 'A', children: [{ label: 'A1', value: '' }, { label: 'A2', value: 1, disabled: true }] },
  { value: '0', label: 'B', children: [{ label: 'B1', value: '' }] },
  { value: 'c', label: 'C', disabled: true },
] as const

function cascader(props: VCascaderProps) {
  const page = mount(<VCascader {...props} />)
  function part(name: string, label?: string) {
    const parts = page.nodes()[0].cn!.flatMap(row => row.cn ?? [])
    const node = parts.find(item => item.cl?.split(' ').includes(`varo-cascader__${name}`) && (label == null || item.cn?.[0]?.v === label))
    if (!node) { throw new Error(`Missing ${name}: ${label}`) }
    return node
  }
  return { ...page, part, tap: (name: string, label?: string) => page.dispatch(part(name, label)) }
}

describe('WeChat React cascader', () => {
  it('prevents partial commits and selects by full path even when leaf identifiers repeat', () => {
    const onChange = vi.fn()
    const onDraftChange = vi.fn()
    const onConfirm = vi.fn()
    const onVisibleChange = vi.fn()
    const page = cascader({ options, defaultVisible: true, onChange, onDraftChange, onConfirm, onVisibleChange })
    page.tap('option', 'C')
    page.tap('option', 'A')
    page.tap('option', 'A2')
    page.tap('confirm')
    expect(onDraftChange).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ value: [0] }))
    expect(onConfirm).not.toHaveBeenCalled()
    page.tap('option', 'A1')
    page.tap('tab', 'A')
    page.tap('option', 'B')
    expect(page.part('confirm').p?.disabled).toBe(true)
    page.tap('option', 'B1')
    expect(onChange).not.toHaveBeenCalled()
    page.tap('confirm')
    expect(onChange).toHaveBeenCalledExactlyOnceWith(['0', ''])
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith({ value: ['0', ''], labels: ['B', 'B1'], options: [options[1], options[1].children[0]] })
    expect(onChange).toHaveBeenCalledBefore(onConfirm)
    expect(onConfirm).toHaveBeenCalledBefore(onVisibleChange)
    expect(onVisibleChange).toHaveBeenCalledExactlyOnceWith(false)
    expect(page.nodes()).toEqual([])
  })

  it.each([1, 'removed'])('allows leaving a disabled or missing leaf (%s) without confirming its prefix', (leaf) => {
    const onChange = vi.fn()
    const onConfirm = vi.fn()
    const page = cascader({ visible: true, options, value: [0, leaf], onChange, onConfirm })
    page.tap('confirm')
    expect(onConfirm).not.toHaveBeenCalled()
    page.tap('tab', 'A')
    page.tap('option', 'B')
    page.tap('option', 'B1')
    page.tap('confirm')
    expect(onChange).toHaveBeenCalledExactlyOnceWith(['0', ''])
  })

  it('retires old native taps when changing between parents that share a leaf key', () => {
    const props = { visible: true, options, onConfirm: vi.fn() }
    const page = cascader({ ...props, value: [0] })
    const delayed = page.part('option', 'A1')
    page.root.render(<VCascader {...props} value={['0']} />)
    page.dispatch(delayed)
    page.tap('confirm')
    expect(props.onConfirm).not.toHaveBeenCalled()
    page.tap('option', 'B1')
    page.tap('confirm')
    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ labels: ['B', 'B1'] }))
  })

  it('keeps internal paths separate from mutable event payloads', () => {
    const confirmed = vi.fn()
    const page = cascader({
      visible: true,
      options,
      onDraftChange: ({ value }) => { value[0] = '0' },
      onChange: path => path.reverse(),
      onConfirm: ({ value, labels, options }) => {
        confirmed(value.slice(), labels, options.pop()?.label)
        value.pop()
      },
    })
    page.tap('option', 'A')
    page.tap('option', 'A1')
    page.tap('confirm')
    page.tap('confirm')
    page.tap('confirm')
    expect(confirmed.mock.calls).toEqual(Array.from({ length: 3 }, () => [[0, ''], ['A', 'A1'], 'A1']))
    expect(page.part('option', 'A1').cl).toContain('varo-active-true')
  })

  it('restores the controlled selection after cancellation and a rejected commit', () => {
    const props = { options, value: [0, ''], visible: true, onCancel: vi.fn(), onChange: vi.fn(), onConfirm: vi.fn() }
    const page = cascader(props)
    page.tap('tab', 'A')
    page.tap('option', 'B')
    page.tap('cancel')
    expect(props.onCancel).toHaveBeenCalledOnce()
    expect(page.part('option', 'A1').cl).toContain('varo-active-true')
    page.tap('confirm')
    expect(props.onChange).not.toHaveBeenCalled()
    expect(props.onConfirm).toHaveBeenCalledOnce()
    page.tap('tab', 'A')
    page.tap('option', 'B')
    page.tap('option', 'B1')
    page.tap('confirm')
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith(['0', ''])
    expect(page.part('option', 'A1').cl).toContain('varo-active-true')
  })

  it('drops stale branches after replacement, parent updates and reopening', () => {
    const props = { options, visible: true, value: [], onChange: vi.fn(), onConfirm: vi.fn() }
    const page = cascader(props)
    page.tap('option', 'A')
    page.tap('option', 'A1')
    page.root.render(<VCascader {...props} options={[{ label: 'New leaf', value: 0 }]} />)
    page.tap('confirm')
    page.root.render(<VCascader {...props} />)
    page.tap('confirm')
    expect(props.onConfirm).not.toHaveBeenCalled()
    page.tap('option', 'A')
    page.root.render(<VCascader {...props} value={['0', '']} />)
    expect(page.part('option', 'B1').cl).toContain('varo-active-true')
    page.tap('tab', 'B')
    page.tap('option', 'A')
    page.root.render(<VCascader {...props} visible={false} />)
    page.root.render(<VCascader {...props} />)
    expect(page.part('confirm').p?.disabled).toBe(true)
    expect(props.onChange).not.toHaveBeenCalled()
  })

  it.each(['disabled', 'readOnly'] as const)('blocks %s edits without trapping the user', (lock) => {
    const props = { options, [lock]: true, defaultValue: [0, ''], defaultVisible: true, onDraftChange: vi.fn(), onConfirm: vi.fn() }
    const page = cascader(props)
    page.tap('tab', 'A')
    page.tap('option', 'A1')
    page.tap('confirm')
    expect(props.onDraftChange).not.toHaveBeenCalled()
    expect(props.onConfirm).not.toHaveBeenCalled()
    page.tap('cancel')
    expect(page.nodes()).toEqual([])
  })
})
