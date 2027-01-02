// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import { describe, expect, it, vi } from 'vitest'
import { VBadge, VButton, VCard, VCell, VCellGroup, VCheckbox, VDivider, VInput, VInputNumber, VLoading, VProgress, VRadio, VRadioGroup, VSpace, VSwitch, VTag } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

describe('WeChat React controls', () => {
  it('gates nested taps and uses the latest handler after loading ends', () => {
    const before = vi.fn()
    const after = vi.fn()
    const page = mount(<VButton loading loadingText="Sending" onClick={before}>Send</VButton>)
    expect(page.nodes()[0].p?.disabled).toBe(true)
    page.dispatch(page.nodes()[0])
    page.root.render(<VButton disabled onClick={before}>Send</VButton>)
    page.dispatch(page.nodes()[0])
    expect(before).not.toHaveBeenCalled()
    page.root.render(<VButton onClick={after}>Send</VButton>)
    page.dispatch(page.nodes()[0].cn![0])
    expect(after).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'tap' }))
  })

  it('leaves rejected controlled edits at the supplied empty string and ignores read-only input', () => {
    const change = vi.fn()
    const page = mount(<VInput value="" defaultValue="ignored" onChange={change} />)
    const input = () => page.nodes()[0].cn![0].cn![0]
    page.dispatch(input(), 'input', 'draft')
    expect(change).toHaveBeenCalledExactlyOnceWith('draft')
    expect(input().p?.value).toBe('')
    page.root.render(<VInput value="confirmed" readOnly onChange={change} />)
    page.dispatch(input(), 'input', 'rejected')
    expect(change).toHaveBeenCalledTimes(1)
    expect(input().p?.value).toBe('confirmed')
  })

  it('retains an uncontrolled value across parent renders and suppresses duplicate host changes', () => {
    const change = vi.fn()
    const page = mount(<VInput defaultValue="start" onChange={change} />)
    const input = () => page.nodes()[0].cn![0].cn![0]
    page.dispatch(input(), 'input', '')
    page.dispatch(input(), 'change', '')
    page.root.render(<VInput defaultValue="new default" onChange={change} />)
    expect(change).toHaveBeenCalledExactlyOnceWith('')
    expect(input().p?.value).toBe('')
  })

  it('lets the user erase an amount before replacing it without inserting a stale suffix or submitting zero', () => {
    const onChange = vi.fn()
    const page = mount(<VInputNumber defaultValue={14} min={0} onChange={onChange} />)
    const field = () => page.nodes()[0].cn![1]
    const original = field()
    page.dispatch(original, 'input', '')
    expect(field().p?.value).toBe('')
    expect(field().p?.placeholder).toBe('14')
    expect(onChange).not.toHaveBeenCalled()
    page.dispatch(original, 'input', '2')
    page.dispatch(original, 'change', '2')
    expect(field().p?.value).toBe('2')
    expect(onChange.mock.calls).toEqual([[2]])
    page.dispatch(original, 'input', '')
    page.dispatch(page.nodes()[0].cn![2])
    expect(field().p?.value).toBe('3')
    expect(onChange.mock.calls).toEqual([[2], [3]])
  })

  it.each(['blur', 'change', 'confirm'])('restores an erased controlled number on %s, not on each keystroke', (event) => {
    const onChange = vi.fn()
    const render = (value: number, disabled = false) => <VInputNumber value={value} disabled={disabled} onChange={onChange} />
    const page = mount(render(0))
    const field = () => page.nodes()[0].cn![1]
    page.dispatch(field(), 'input', '')
    page.root.render(render(0))
    expect(field().p?.value).toBe('')
    page.dispatch(field(), event, '')
    expect(field().p?.value).toBe('0')
    page.dispatch(field(), 'input', '')
    page.root.render(render(8))
    expect(field().p?.value).toBe('8')
    page.dispatch(field(), 'input', '')
    page.root.render(render(8, true))
    page.root.render(render(8))
    expect(field().p?.value).toBe('8')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('applies step, precision, bounds and no-op rejection to buttons and typed numbers', () => {
    const change = vi.fn()
    const page = mount(<VInputNumber min={0} max={1} step={0.25} precision={2} onChange={change} />)
    const controls = () => page.nodes()[0].cn!
    page.dispatch(controls()[0])
    page.dispatch(controls()[2])
    page.dispatch(controls()[1], 'input', '0.256')
    page.dispatch(controls()[1], 'input', 'bad')
    expect(controls()[1].p?.value).toBe('0.26')
    page.dispatch(controls()[1], 'input', '9')
    page.dispatch(controls()[2])
    expect(controls()[1].p?.value).toBe('1')
    expect(controls()[2].p?.disabled).toBe(true)
    page.root.render(<VInputNumber value={0} defaultValue={3} disabled onChange={change} />)
    page.dispatch(controls()[1], 'input', '1')
    expect(controls()[1].p?.value).toBe('0')
    expect(change.mock.calls).toEqual([[0.25], [0.26], [1]])
  })

  it.each([
    { index: 0, bound: 0, next: 0 },
    { index: 2, bound: 2, next: 2 },
  ])('retires queued step taps across the $bound boundary without replacing the input', ({ index, bound, next }) => {
    const change = vi.fn()
    const render = (value: number) => <VInputNumber min={0} max={2} value={value} onChange={change} />
    const page = mount(render(1))
    const controls = () => page.nodes()[0].cn!
    const original = controls()[index]
    const input = controls()[1]
    page.root.render(render(bound))
    const blocked = controls()[index]
    page.root.render(render(1))
    page.dispatch(original)
    page.dispatch(blocked)
    expect(change).not.toHaveBeenCalled()
    page.dispatch(controls()[index])
    expect(change).toHaveBeenCalledExactlyOnceWith(next)
    page.dispatch(input, 'input', '0')
    expect(change.mock.calls).toEqual([[next], [0]])
  })

  it('treats the full label as a switch target and ignores taps queued before relabeling or locking', () => {
    const change = vi.fn()
    const props = { label: '只看未备齐', checked: false, onChange: change }
    const page = mount(<VSwitch {...props} />)
    const label = () => page.nodes()[0].cn![0]
    const original = label()
    expect(original.cn![0].v).toBe(props.label)
    page.dispatch(original)
    expect(change.mock.calls).toEqual([[true]])
    page.root.render(<VSwitch {...props} label="显示摘要" />)
    const replacement = label()
    page.dispatch(original)
    page.root.render(<VSwitch {...props} label="显示摘要" readOnly />)
    const locked = label()
    page.dispatch(locked)
    page.root.render(<VSwitch {...props} label="显示摘要" checked />)
    page.dispatch(replacement)
    page.dispatch(locked)
    page.dispatch(label())
    expect(change.mock.calls).toEqual([[true], [false]])
  })

  it('keeps explicit false controlled and blocks loading, disabled or read-only toggles', () => {
    const change = vi.fn()
    const page = mount(<VSwitch checked={false} defaultChecked onChange={change} />)
    page.dispatch(page.nodes()[0])
    expect(change).toHaveBeenCalledExactlyOnceWith(true)
    expect(page.nodes()[0].cl).toContain('varo-state-unchecked')
    page.root.render(<VSwitch checked loading onChange={change} />)
    page.dispatch(page.nodes()[0])
    expect(page.nodes()[0].cl).toContain('varo-state-checked')
    page.root.render(<VCheckbox disabled onChange={change} />)
    page.dispatch(page.nodes()[0])
    page.root.render(<VCheckbox readOnly indeterminate onChange={change} />)
    page.dispatch(page.nodes()[0])
    expect(page.nodes()[0].cl).toContain('varo-state-indeterminate')
    expect(change).toHaveBeenCalledTimes(1)
    page.root.render(<VCheckbox onChange={change} />)
    page.dispatch(page.nodes()[0])
    page.dispatch(page.nodes()[0])
    expect(change.mock.calls).toEqual([[true], [true], [false]])
  })

  it('preserves typed radio values and suppresses re-selection and disabled options', () => {
    const change = vi.fn()
    const page = mount(
      <VRadioGroup defaultValue={false} onChange={change}>
        <VRadio value={false} />
        <VRadio value={0} />
        <VRadio value="0" disabled />
      </VRadioGroup>,
    )
    const options = () => page.nodes()[0].cn!
    for (const index of [0, 2, 1, 1]) { page.dispatch(options()[index]) }
    expect(change).toHaveBeenCalledExactlyOnceWith(0)
    expect(options()[1].cl).toContain('varo-checked-true')
    expect(options()[0].cl).toContain('varo-checked-false')
    page.root.render(<VRadioGroup readOnly onChange={change}><VRadio value="new" /></VRadioGroup>)
    page.dispatch(options()[0])
    expect(change).toHaveBeenCalledTimes(1)
  })

  it('groups cells without hiding stock-depth titles, subtitles or numeric header content', () => {
    const select = vi.fn()
    const page = mount(
      <VCellGroup title="Travel" desc={0} id="trip" className="settings" style={{ marginTop: 12 }}>
        <VCell title="Origin" subTitle="Station" desc="Lake" onClick={select} />
        <VCell title="Arrival" disabled onClick={select} />
      </VCellGroup>,
    )
    const group = page.nodes()[0]
    expect(group.p?.id).toBe('trip')
    expect(group.st).toBe('margin-top:12px')
    expect(group.cl).toContain('settings')
    const [header, first, second] = group.cn!
    expect(header.cn?.map(part => part.cn![0].v)).toEqual(['Travel', '0'])
    const [title, subtitle] = first.cn![0].cn!
    expect(title.cn![0].v).toBe('Origin')
    expect(subtitle.cn![0].v).toBe('Station')
    page.dispatch(title)
    page.dispatch(second)
    expect(select).toHaveBeenCalledOnce()
    page.root.render(<VCellGroup divider={false}><VCell title="Only row" /></VCellGroup>)
    expect(page.nodes()[0].cn).toHaveLength(1)
    expect(page.nodes()[0].cl).toContain('varo-divider-false')
  })

  it('keeps close and select separate and does not bubble a close into an interactive card', () => {
    const click = vi.fn()
    const close = vi.fn()
    const change = vi.fn()
    const page = mount(
      <VCard interactive onClick={click}>
        <VTag closeable checkable onChange={change} onClose={close}>Trip</VTag>
        <VCell disabled title="Details" onClick={change} />
      </VCard>,
    )
    const body = page.nodes()[0].cn!.find(node => node.cl?.includes('varo-card__content'))!
    const [tag, cell] = body.cn!
    page.dispatch(tag.cn!.at(-1)!)
    expect(close).toHaveBeenCalledTimes(1)
    expect(click).not.toHaveBeenCalled()
    expect(change).not.toHaveBeenCalled()
    page.dispatch(cell)
    expect(change).not.toHaveBeenCalled()
    page.dispatch(tag)
    expect(change).toHaveBeenCalledExactlyOnceWith(true)
  })

  it('keeps individual color and sizing props from changing neighboring host declarations', () => {
    const page = mount(
      <VSpace gap="8px;display:none" style="padding:4px">
        <VCell title="Trip" titleWidth="20px;opacity:0" roundRadius="4px;position:fixed" />
        <VDivider lineColor="red;display:none" textColor="var(--title)" />
        <VProgress type="circle" size="4rem;opacity:0" percentage={42} />
      </VSpace>,
    )
    const rendered = JSON.stringify(page.nodes())
    expect(rendered).not.toMatch(/display:none|opacity:0|position:fixed/)
    expect(rendered).toContain('padding:4px')
    expect(rendered).toContain('var(--title)')
  })

  it('projects bounded metrics, zero counts and style overrides into the actual host tree', () => {
    const page = mount(
      <VSpace gap={[0, 8]} style="padding:4px">
        <VBadge content={0} />
        <VBadge content={0} showZero />
        <VBadge content={100} max={99} />
        <VProgress percentage={140} />
        <VProgress percentage={Number.NaN} type="circle" />
        <VDivider spacing={0} style={{ opacity: 0.5 }}>Info</VDivider>
        <VLoading>Saving</VLoading>
      </VSpace>,
    )
    const [space] = page.nodes()
    expect(space.st).toContain('--varo-space-gap-x:0px;--varo-space-gap-y:8px;padding:4px')
    const [zero, count, line, circle, divider, loading] = space.cn!
    expect(text(zero)).toBe('0')
    expect(text(count)).toBe('99+')
    expect(line.st).toContain('--varo-progress-value:100%')
    expect(circle.st).toContain('--varo-progress-value:0deg')
    expect(divider.st).toContain('--varo-divider-spacing:0px;opacity:0.5')
    expect(loading.cn!.at(-1)?.v).toBe('Saving')
  })
})
