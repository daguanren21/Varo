// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { StepFormProps } from '../src/components/blocks/step-form'
import type { StepFormIntent, StepFormStep, StepFormValues } from '../src/components/blocks/step-form-actions'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { act } from 'react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { StepForm } from '../src/components/blocks/step-form'

const steps: StepFormStep[] = [
  { id: 'private:trip', title: '目的地', fields: [{ id: 'city', kind: 'text', label: '城市' }] },
  {
    id: 'private:options',
    title: '出行方式',
    fields: [
      { id: 'transport', kind: 'choice', label: '交通', options: [
        { label: '步行', value: 'walk' },
        { label: '自驾', value: 'car' },
        { label: '轮渡', value: 'boat', disabled: true },
      ] },
      { id: 'notify', kind: 'boolean', label: '显示提醒', description: '仅本次' },
    ],
  },
]
const values = Object.freeze({ city: '苏州', notify: false, transport: 'walk' })

function text(node: SerializedHostNode): string { return node.v ?? node.cn?.map(text).join('') ?? '' }
function depth(node: SerializedHostNode): number { return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0 }

function form() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const onIntent = vi.fn<(intent: StepFormIntent) => void>()
  function render(props: Partial<StepFormProps> = {}) {
    root.render(<View onTap={parent}><StepForm steps={steps} position={0} values={values} onIntent={onIntent} {...props} /></View>)
  }
  function panel() { return root.getSnapshot().cn[0].cn![0] }
  function parts(name: string) {
    const nodes = [panel()]
    for (const node of nodes) { if (node.cn) { nodes.push(...node.cn) } }
    return nodes.filter(node => node.cl?.split(' ').includes(`varo-${name}`))
  }
  const part = (name: string) => parts(name)[0]
  function tap(...targets: SerializedHostNode[]) {
    for (const { sid } of targets) { root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid } }, detail: {} }) }
  }
  function input(node: SerializedHostNode, value: string) {
    root.dispatchEvent({ type: 'input', currentTarget: { dataset: { sid: node.sid } }, detail: { value } })
  }
  return { render, panel, part, parts, tap, input, onIntent, parent }
}

it('keeps the typing session while retiring navigation for earlier values, including an A → B → A edit', () => {
  const { render, panel, part, tap, input, onIntent, parent } = form()
  render({ errors: { city: '请修改城市' } })
  expect(text(panel())).toContain('请修改城市')
  const editor = part('input__control')
  expect(editor.p?.value).toBe('苏州')
  const first = part('wizard__next')
  input(editor, '杭州')
  expect(onIntent.mock.calls).toEqual([[{ action: 'change', stepId: steps[0].id, fieldId: 'city', value: '杭州' }]])
  expect(part('input__control').p?.value).toBe('苏州')
  render({ values: { ...values, city: '杭州' } })
  expect(part('input__control').sid).toBe(editor.sid)
  const changed = part('wizard__next')
  tap(first, first.cn![0])
  render()
  tap(first, changed, part('wizard__previous'))
  expect(onIntent).toHaveBeenCalledTimes(1)
  tap(part('wizard__next'))
  const request = onIntent.mock.calls[1][0]
  expect(request).toEqual({ action: 'next', stepId: steps[0].id, position: 0, values })
  if (request.action !== 'next') { throw new Error('Expected navigation') }
  request.values.city = '篡改'
  expect(part('input__control').p?.value).toBe('苏州')
  expect(parent).not.toHaveBeenCalled()
})

it('shows current fields, keeps explicit false and waits for owner acceptance before submitting a fresh snapshot', () => {
  const { render, panel, part, parts, tap, input, onIntent, parent } = form()
  render()
  const oldInput = part('input__control')
  const oldNext = part('wizard__next')
  render({ position: 1, error: '请核对', errors: { transport: '选择交通', notify: '再次确认' }, submitText: '应用' })
  expect(depth(panel())).toBeLessThanOrEqual(4)
  expect(text(panel())).toMatch(/选择交通.*显示提醒.*仅本次.*再次确认/s)
  expect(text(panel())).toContain('请核对')
  expect(text(part('wizard__finish'))).toBe('应用')
  expect(JSON.stringify(panel())).not.toMatch(/private:|苏州/)
  const choices = parts('selector__option')
  const toggle = part('switch__label')
  const submit = part('wizard__finish')
  input(oldInput, '旧值')
  tap(oldNext, choices[0], choices[2], choices[1], toggle)
  expect(onIntent.mock.calls).toEqual([
    [{ action: 'change', stepId: steps[1].id, fieldId: 'transport', value: 'car' }],
    [{ action: 'change', stepId: steps[1].id, fieldId: 'notify', value: true }],
  ])
  expect(part('switch').cl).toContain('varo-state-unchecked')
  const accepted = { ...values, transport: 'car', notify: true }
  render({ position: 1, values: accepted })
  tap(choices[1], toggle, submit, part('wizard__finish').cn![0])
  expect(onIntent.mock.calls.slice(2)).toEqual([[{ action: 'submit', stepId: steps[1].id, position: 1, values: accepted }]])
  expect(parent).not.toHaveBeenCalled()
})

it.each([{ busy: true }, { disabled: true }, { onIntent: undefined }])('locks fields and navigation across a global lock or grant withdrawal: %o', (lock) => {
  const { render, part, input, tap, onIntent } = form()
  render()
  const before = part('input__control')
  render(lock)
  const locked = part('input__control')
  render()
  input(before, 'stale')
  input(locked, 'locked')
  render({ position: 1 })
  const old = part('wizard__finish')
  render({ position: 1, ...lock })
  const inactive = [part('switch'), part('wizard__previous'), part('wizard__finish')]
  tap(...inactive)
  render({ position: 1 })
  tap(old, ...inactive)
  expect(onIntent).not.toHaveBeenCalled()
  tap(part('wizard__previous'))
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'previous', stepId: steps[1].id, position: 1, values })
})

it('retires submission for a replaced field or an unrendered edit to the owner values', () => {
  const { render, tap, part, onIntent } = form()
  const draft: StepFormValues = { ...values }
  render({ position: 1, values: draft })
  const original = part('wizard__finish')
  draft.city = '西安'
  tap(original)
  draft.city = values.city
  render({ position: 1, steps: [steps[0], { ...steps[1], fields: [steps[1].fields[0]] }] })
  const reduced = part('wizard__finish')
  tap(original)
  render({ position: 1 })
  tap(original, reduced)
  expect(onIntent).not.toHaveBeenCalled()
  tap(part('wizard__finish'))
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'submit', stepId: steps[1].id, position: 1, values })
})

it('retires a review submission after an earlier choice is withdrawn, even after restoring it', () => {
  const { render, tap, part, onIntent } = form()
  const review = { id: 'review', title: '核对', fields: [] }
  const original = [steps[1], review]
  render({ steps: original, position: 1 })
  const before = part('wizard__finish')
  const revised = steps[1].fields.map(field => field.kind === 'choice'
    ? { ...field, options: field.options.map(option => ({ ...option, disabled: option.value === 'walk' })) }
    : field)
  render({ steps: [{ ...steps[1], fields: revised }, review], position: 1 })
  const during = part('wizard__finish')
  tap(before)
  render({ steps: original, position: 1 })
  tap(before, during)
  expect(onIntent).not.toHaveBeenCalled()
  tap(part('wizard__finish'))
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'submit', position: 1, stepId: 'review', values })
})

it('rejects withdrawn fields and step locks applied before the owner renders again', () => {
  const { render, input, part, tap, onIntent } = form()
  const pending: StepFormStep[] = steps.map(step => ({ ...step, fields: [...step.fields] }))
  render({ steps: pending })
  const editor = part('input__control')
  pending[0].fields = []
  input(editor, '未授权')
  render({ steps: pending, position: 1 })
  const toggle = part('switch__label')
  pending[1].disabled = true
  tap(toggle)
  pending[1].disabled = false
  pending[1].fields = []
  tap(toggle)
  expect(onIntent).not.toHaveBeenCalled()
})

it('lets users leave a disabled step but never edit or submit it', () => {
  const { render, part, parts, tap, onIntent } = form()
  render({ position: 1, steps: [steps[0], { ...steps[1], disabled: true }] })
  tap(...parts('selector__option'), part('switch'), part('wizard__finish'), part('wizard__previous'))
  expect(onIntent.mock.calls).toEqual([[{ action: 'previous', stepId: steps[1].id, position: 1, values }]])
})

it('uses the extended input only for bounded text and never emits half a surrogate pair', () => {
  const { render, input, part, onIntent } = form()
  render({ steps: [{ ...steps[0], fields: [{ id: 'city', kind: 'text', label: '城市', maxLength: 2 }] }] })
  const editor = part('input__control')
  expect(editor.nn).toBe('varo-text-input')
  input(editor, '杭𐐀')
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'change', stepId: steps[0].id, fieldId: 'city', value: '杭' })
})

it('rejects duplicate field identities across steps, including an inactive step', () => {
  const { render } = form()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  onTestFinished(() => { vi.unstubAllGlobals() })
  expect(() => act(() => render({ steps: [steps[0], { ...steps[1], fields: steps[0].fields }] }))).toThrow(/unique.*field IDs/)
})
