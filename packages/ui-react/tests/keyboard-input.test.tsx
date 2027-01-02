// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import { act } from 'react'
import { expect, it, vi } from 'vitest'
import { VInput, VInputNumber, VInputOtp, VSearchbar, VSelect, VTextarea } from '../src'
import { mount } from './host'

function part(page: ReturnType<typeof mount>, name = 'input__control'): SerializedHostNode {
  const nodes = [...page.nodes()]
  for (const node of nodes) {
    if (node.cl?.split(' ').includes(`varo-${name}`)) { return node }
    if (node.cn) { nodes.push(...node.cn) }
  }
  throw new Error(`Missing ${name}`)
}

it.each([
  ['plain input', 'input__control', VInput],
  ['keyboard input', 'input__control', VInput],
  ['textarea', 'textarea__control', VTextarea],
  ['numeric input', 'input-number__input', VInputNumber],
  ['one-time code', 'input-otp__input', VInputOtp],
  ['search bar', 'input__control', VSearchbar],
  ['select filter', 'select__filter-input', VSelect],
] as const)('discards delayed edits after the %s is locked and reopened', (name, control, Field) => {
  const edit = vi.fn()
  const render = (locked?: 'readOnly' | 'disabled') => {
    const lock = { disabled: locked === 'disabled', readOnly: locked === 'readOnly' }
    if (Field === VSelect) { return <VSelect {...lock} options={[]} filterable onSearch={edit} /> }
    if (Field === VInput && name === 'keyboard input') { return <VInput {...lock} confirmType="done" onChange={edit} /> }
    return <Field {...lock} onChange={edit} />
  }
  const page = mount(render())
  for (const lock of ['readOnly', 'disabled'] as const) {
    const previous = part(page, control)
    page.root.render(render(lock))
    const inactive = Field === VSelect && lock === 'readOnly' ? undefined : part(page, control)
    page.root.render(render())
    page.dispatch(previous, 'input', '12')
    page.dispatch(previous, 'change', '23')
    if (inactive) { page.dispatch(inactive, 'input', '34') }
    expect(edit).not.toHaveBeenCalled()
  }
  page.dispatch(part(page, control), 'input', '42')
  expect(edit).toHaveBeenCalledExactlyOnceWith(Field === VInputNumber ? 42 : '42')
})

it('keeps plain inputs on the stock host and forwards keyboard events without emitting edits', () => {
  const onChange = vi.fn()
  const events = vi.fn()
  const page = mount(<VInput defaultValue="start" onChange={onChange} onFocus={events} onBlur={events} onConfirm={events} />)
  const input = part(page)
  expect(input.nn).toBe('input')
  expect(input.p?.value).toBe('start')
  page.root.dispatchEvent({ type: 'focus', currentTarget: { dataset: { sid: input.sid } }, detail: { height: 300 } })
  expect(page.nodes()[0].cl).toContain('varo-focused-true')
  page.dispatch(input, 'confirm', 'start')
  page.dispatch(input, 'blur', 'start')
  expect(events.mock.calls.map(([event]) => event.type)).toEqual(['focus', 'confirm', 'blur'])
  expect(events.mock.calls[0][0].detail.height).toBe(300)
  expect(page.nodes()[0].cl).toContain('varo-focused-false')
  expect(onChange).not.toHaveBeenCalled()
})

it('delivers native height and duration without treating keyboard motion as a draft or a search', () => {
  const changed = vi.fn()
  const search = vi.fn()
  const report = vi.fn()
  const props = { onChange: changed, onSearch: search, onKeyboardHeightChange: report }
  const page = mount(<VSearchbar {...props} defaultValue="杭州" />)
  const original = part(page)
  expect(original.nn).toBe('input')
  function height(node: SerializedHostNode, px: number) {
    page.root.dispatchEvent({
      type: 'keyboardheightchange',
      currentTarget: { dataset: { sid: node.sid } },
      detail: { height: px, duration: 180 },
    })
  }
  height(original, 249)
  page.root.render(<VSearchbar {...props} adjustPosition={false} confirmHold holdKeyboard cursorSpacing={16} />)
  const editor = part(page)
  expect(editor.nn).toBe('varo-text-input')
  expect(editor.p?.value).toMatchObject({ text: '杭州', adjustPosition: false, confirmHold: true, cursorSpacing: 16, holdKeyboard: true })
  height(original, 200)
  height(editor, 0)
  page.root.render(<VSearchbar {...props} readOnly cursorSpacing={0} />)
  height(editor, 80)
  expect(report.mock.calls.map(([event]) => event.detail)).toEqual([{ height: 249, duration: 180 }, { height: 0, duration: 180 }])
  expect(search).not.toHaveBeenCalled()
  expect(changed).not.toHaveBeenCalled()
})

it.each([{ adjustPosition: false }, { confirmHold: false }, { holdKeyboard: false }, { cursorSpacing: 0 }])(
  'preserves an explicit native keyboard setting %o without changing a plain input value',
  (props) => {
    const page = mount(<VInput defaultValue="abc" {...props} />)
    expect(part(page).nn).toBe('varo-text-input')
    expect(part(page).p?.value).toMatchObject({ text: 'abc', ...props })
  },
)

it.each([-1, Number.NaN, Infinity])('rejects invalid cursor spacing %s instead of serializing it', (cursorSpacing) => {
  expect(() => act(() => { mount(<VInput cursorSpacing={cursorSpacing} />) })).toThrow(/cursorSpacing/)
})

it.each(['00𝟙2', '00𝟙'])('bounds UTF-16 edits and ignores a delayed %s echo after clear', (echo) => {
  const change = vi.fn()
  const clear = vi.fn()
  const input = vi.fn()
  const page = mount(
    <VInput
      defaultValue="00"
      label="物品"
      maxLength="4"
      onChange={change}
      onInput={input}
      onClear={clear}
      autoFocus
      confirmType="next"
      showWordLimit
      clearable
    />,
  )
  expect(part(page).p?.value).toMatchObject({ text: '00', maxLength: 4, ariaLabel: '物品', autoFocus: true, confirmType: 'next' })
  page.dispatch(part(page), 'input', '000𝟙2')
  expect(part(page).p?.value).toMatchObject({ text: '000' })
  expect(part(page, 'input__word-limit').cn![0].v).toBe('3/4')
  page.dispatch(part(page), 'input', '00𝟙2')
  expect(part(page, 'input__word-limit').cn![0].v).toBe('4/4')
  const action = part(page, 'input__clear')
  page.dispatch(action)
  page.dispatch(action)
  page.dispatch(part(page), 'change', echo)
  expect(part(page).p?.value).toMatchObject({ text: '' })
  expect(clear).toHaveBeenCalledOnce()
  expect(change.mock.calls).toEqual([['000'], ['00𝟙'], ['']])
  expect(input).toHaveBeenCalledTimes(2)
  expect(change.mock.invocationCallOrder[2]).toBeLessThan(clear.mock.invocationCallOrder[0])
  page.root.render(<VInput maxLength={0} showWordLimit onChange={change} />)
  page.dispatch(part(page), 'input', 'x')
  expect(change).toHaveBeenCalledTimes(3)
  expect(part(page, 'input__word-limit').cn![0].v).toBe('0/0')
})

it('drops retired focus and draft identity when changing host in either direction', () => {
  const onChange = vi.fn()
  const page = mount(<VInput value="owner" onChange={onChange} />)
  for (const type of ['password', 'text']) {
    const before = part(page)
    page.dispatch(before, 'focus')
    page.dispatch(before, 'input', 'new')
    expect(page.nodes()[0].cl).toContain('varo-focused-true')
    page.root.render(<VInput value="owner" type={type} onChange={onChange} />)
    expect(part(page).sid).not.toBe(before.sid)
    expect(page.nodes()[0].cl).toContain('varo-focused-false')
    page.dispatch(part(page), 'change', 'new')
    page.dispatch(part(page), 'focus')
    page.dispatch(before, 'blur')
    expect(page.nodes()[0].cl).toContain('varo-focused-true')
  }
  expect(onChange.mock.calls).toEqual([['new'], ['new'], ['new'], ['new']])
})

it('preserves masking and rejects queued keyboard events when input becomes locked', () => {
  const callback = vi.fn()
  const props = {
    value: 'demo',
    type: 'password',
    password: false,
    clearable: true,
    focus: true,
    autoFocus: true,
    onChange: callback,
    onClear: callback,
    onBlur: callback,
    onFocus: callback,
    onConfirm: callback,
    onKeyboardHeightChange: callback,
  }
  const page = mount(<VInput {...props} />)
  const editor = part(page)
  expect(editor.nn).toBe('varo-text-input')
  expect(editor.p?.value).toMatchObject({ focus: true, password: true, type: 'text' })
  const clear = part(page, 'input__clear')
  for (const lock of [{ disabled: true }, { readOnly: true }]) {
    page.root.render(<VInput {...props} {...lock} />)
    expect(part(page).p?.value).toMatchObject({ disabled: true, focus: false, autoFocus: false, password: true })
    for (const kind of ['input', 'change', 'focus', 'blur', 'confirm', 'keyboardheightchange']) { page.dispatch(editor, kind, 'unexpected') }
    page.dispatch(clear)
  }
  expect(callback).not.toHaveBeenCalled()
  page.root.render(<VInput password type="number" defaultValue="007" />)
  expect(part(page).p?.value).toMatchObject({ password: true, type: 'number' })
})

it('submits accepted search values once per keyboard or button action, not a rejected or stale native draft', () => {
  const search = vi.fn()
  const change = vi.fn()
  const focus = vi.fn()
  const props = { onSearch: search, onChange: change, confirmType: 'search' as const, maxLength: 8, inputAriaLabel: '出发地', onFocus: focus }
  const page = mount(<VSearchbar {...props} value="杭州" />)
  const editor = part(page)
  expect(editor.p?.value).toMatchObject({ text: '杭州', ariaLabel: '出发地', confirmType: 'search', maxLength: 8 })
  page.dispatch(editor, 'focus')
  page.dispatch(editor, 'input', '北京')
  page.dispatch(editor, 'confirm', '北京')
  page.dispatch(part(page, 'searchbar__action'))
  page.root.render(<VSearchbar {...props} value="上海" />)
  page.dispatch(editor, 'change', '北京')
  page.dispatch(editor, 'confirm', '北京')
  for (const lock of [{ disabled: true }, { readOnly: true }]) {
    page.root.render(<VSearchbar {...props} value="上海" {...lock} />)
    page.dispatch(editor, 'focus')
    page.dispatch(editor, 'confirm', '上海')
  }
  expect(focus).toHaveBeenCalledOnce()
  expect(change).toHaveBeenCalledExactlyOnceWith('北京')
  expect(search.mock.calls).toEqual([['杭州'], ['杭州'], ['上海']])
})

it('submits on the default search keyboard without requiring callers to supply native attributes', () => {
  const search = vi.fn()
  const page = mount(<VSearchbar onSearch={search} />)
  const editor = part(page)
  expect(editor.nn).toBe('input')
  page.dispatch(editor, 'input', ' 雨伞 ')
  page.dispatch(editor, 'confirm', ' 雨伞 ')
  expect(search).toHaveBeenCalledExactlyOnceWith(' 雨伞 ')
})
