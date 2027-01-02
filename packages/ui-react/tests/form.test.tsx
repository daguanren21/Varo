// @vitest-environment node
import type { FormInstance } from '../src'
import { act, createRef, useLayoutEffect } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VButton, VCheckboxGroup, VForm, VFormItem, VInput } from '../src'
import { mount } from './host'

describe('WeChat React forms', () => {
  it('validates form rules even when a descendant requests submission during mount', async () => {
    const submit = vi.fn()
    const failed = vi.fn()
    function SubmitOnMount({ send }: { send: () => Promise<unknown> }) {
      useLayoutEffect(() => { void send() }, [send])
      return null
    }
    await act(async () => {
      mount(
        <VForm initialValues={{ code: '' }} rules={{ code: 'required' }} onSubmit={submit} onFailed={failed}>
          {state => <SubmitOnMount send={state.submit} />}
        </VForm>,
      )
    })
    expect(submit).not.toHaveBeenCalled()
    expect(failed).toHaveBeenCalledWith(expect.objectContaining({ errors: { code: expect.any(String) } }))
  })

  it('ignores a late change from a removed or renamed field even after a same-name replacement', async () => {
    const submit = vi.fn()
    const ref = createRef<FormInstance<{ a: string, b: string }>>()
    let edit!: (value: string) => void
    const view = (name: string) => (
      <VForm ref={ref} initialValues={{ a: 'one', b: 'two' }} onSubmit={submit}>
        {name && <VFormItem<string> name={name}>{({ onChange }) => { edit = onChange; return null }}</VFormItem>}
      </VForm>
    )
    const page = mount(view('a'))
    const a = edit
    page.root.render(view('b'))
    const b = edit
    page.root.render(view(''))
    page.root.render(view('a'))
    await act(async () => { edit('new'); a('stale'); b('stale'); await ref.current!.submit() })
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ values: { a: 'new', b: 'two' } }))
  })

  it('does not re-evaluate unrelated field renderers or send their values to the host while typing', () => {
    const render = vi.fn()
    const page = mount(
      <VForm>
        {Array.from({ length: 40 }, (_, i) => (
          <VFormItem<string> key={i} name={`item${i}`}>
            {({ value, onChange }) => {
              render(i)
              return <VInput value={value ?? `initial-${i}`} onChange={onChange} />
            }}
          </VFormItem>
        ))}
      </VForm>,
    )
    const input = (i: number) => page.nodes()[0].cn![i].cn![0].cn![0].cn![0]
    render.mockClear()
    page.setData.mockClear()
    for (let i = 1; i <= 20; i++) { page.dispatch(input(12), 'input', `edit-${i}`) }
    expect(input(12).p?.value).toBe('edit-20')
    expect(input(0).p?.value).toBe('initial-0')
    expect(render.mock.calls.map(([i]) => i)).toEqual(Array.from({ length: 20 }).fill(12))
    const updates = JSON.stringify(page.setData.mock.calls)
    expect(updates).toContain('edit-20')
    expect(updates).not.toContain('initial-')
  })

  it('submits and resets through the same guarded actions from a retained ref, never after unmount', async () => {
    const ref = createRef<FormInstance<{ code: string }>>()
    const submit = vi.fn()
    const reset = vi.fn()
    const view = (disabled = false) => (
      <VForm ref={ref} initialValues={{ code: 'old' }} disabled={disabled} onSubmit={submit} onReset={reset}>
        <VFormItem<string> name="code">{field => <VInput value={field.value} onChange={field.onChange} />}</VFormItem>
      </VForm>
    )
    const page = mount(view())
    const api = ref.current!
    const input = () => page.nodes()[0].cn![0].cn![0].cn![0].cn![0]
    page.dispatch(input(), 'input', 'new')
    page.root.render(view(true))
    api.reset()
    await api.submit()
    expect(submit).not.toHaveBeenCalled()
    expect(reset).not.toHaveBeenCalled()
    page.root.render(view())
    expect(ref.current).toBe(api)
    await act(async () => { await api.submit() })
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ values: { code: 'new' } }))
    act(() => api.reset())
    expect(input().p?.value).toBe('old')
    page.root.render(null)
    expect(ref.current).toBeNull()
    api.reset()
    await api.submit()
    expect(submit).toHaveBeenCalledTimes(1)
    expect(reset).toHaveBeenCalledTimes(1)
  })

  it('validates and resets a checkbox group, preserving typed selections while submission locks the field', async () => {
    let release!: () => void
    const pending = new Promise<void>((resolve) => { release = resolve })
    const submitted = vi.fn(() => pending)
    const failed = vi.fn()
    const options = [{ label: 'Zero', value: 0 }, { label: 'One', value: 1 }]
    const page = mount(
      <VForm initialValues={{ seats: [] as number[] }} onSubmit={submitted} onFailed={failed}>
        {({ submit, reset }) => (
          <>
            <VFormItem<number[]> name="seats" rules={value => (Array.isArray(value) && value.length > 0) || 'Choose a seat'}>
              {({ value, onChange, disabled, invalid }) => (
                <VCheckboxGroup<number> options={options} value={value} onChange={onChange} disabled={disabled} invalid={invalid} />
              )}
            </VFormItem>
            <VButton onClick={submit}>Submit</VButton>
            <VButton onClick={reset}>Reset</VButton>
          </>
        )}
      </VForm>,
    )
    const controls = () => page.nodes()[0].cn!
    const group = () => controls()[0].cn![0]
    const seat = (index: number) => group().cn![index]
    page.dispatch(controls()[1])
    await vi.waitFor(() => expect(failed).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      values: { seats: [] },
      errors: { seats: 'Choose a seat' },
    })))
    expect(group().cl).toContain('varo-invalid-true')
    page.dispatch(seat(0))
    expect(seat(0).cl).toContain('varo-checked-true')
    page.dispatch(controls()[1])
    await vi.waitFor(() => expect(submitted).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      values: { seats: [0] },
      errors: {},
    })))
    expect(seat(1).p?.disabled).toBe(true)
    page.dispatch(seat(1))
    expect(seat(1).cl).toContain('varo-checked-false')
    release()
    await vi.waitFor(() => expect(seat(1).p?.disabled).toBe(false))
    page.dispatch(controls()[2])
    expect(group().cl).not.toContain('varo-invalid-true')
    expect(seat(0).cl).toContain('varo-checked-false')
  })

  it('shows a required error, submits the corrected value with the tap and resets the input', async () => {
    const failed = vi.fn()
    const submitted = vi.fn()
    const reset = vi.fn()
    const page = mount(
      <VForm initialValues={{ item: '' }} onFailed={failed} onSubmit={submitted} onReset={reset}>
        {({ submit, submitting, reset }) => (
          <>
            <VFormItem<string> name="item" label="物品名称" required>
              {({ value, onChange, disabled, invalid }) => (
                <VInput value={value ?? ''} onChange={onChange} disabled={disabled} invalid={invalid} />
              )}
            </VFormItem>
            <VButton onClick={submit} loading={submitting}>添加</VButton>
            <VButton onClick={reset}>重置</VButton>
          </>
        )}
      </VForm>,
    )
    const controls = () => page.nodes()[0].cn!
    const item = () => controls()[0].cn!
    const input = () => item()[1].cn![0].cn![0]
    const messages = () => item().map(node => node.cn?.[0]?.v)
    const error = '物品名称 为必填项'
    page.dispatch(controls()[1])
    await vi.waitFor(() => {
      expect(messages()).toContain(error)
      expect(controls()[1].p?.disabled).toBe(false)
    })
    expect(failed).toHaveBeenCalledExactlyOnceWith({ errors: { item: error }, values: { item: '' }, event: expect.objectContaining({ type: 'tap' }) })
    expect(submitted).not.toHaveBeenCalled()

    page.dispatch(input(), 'input', '雨伞')
    page.dispatch(controls()[1])
    await vi.waitFor(() => {
      expect(messages()).not.toContain(error)
      expect(controls()[1].p?.disabled).toBe(false)
    })
    expect(submitted).toHaveBeenCalledExactlyOnceWith({ errors: {}, values: { item: '雨伞' }, event: expect.objectContaining({ type: 'tap' }) })
    page.dispatch(controls()[2])
    expect(input().p?.value).toBe('')
    expect(reset).toHaveBeenCalledExactlyOnceWith({ values: { item: '' }, errors: {} })
  })

  it('renders change-triggered errors before submit without running submit-only rules on each edit', async () => {
    const submitOnly = vi.fn(() => 'submit only')
    const page = mount(
      <VForm initialValues={{ item: '' }} rules={{ item: [{ min: 3, trigger: 'change' }, submitOnly] }}>
        <VFormItem<string> name="item" label="名称">
          {({ value, onChange }) => <VInput value={value} onChange={onChange} />}
        </VFormItem>
      </VForm>,
    )
    const field = () => page.nodes()[0].cn![0].cn!
    const input = () => field()[1].cn![0].cn![0]
    page.dispatch(input(), 'input', 'A')
    await vi.waitFor(() => expect(field().at(-1)?.cn?.[0]?.v).toBe('名称 至少为 3'))
    page.dispatch(input(), 'input', 'ABC')
    await vi.waitFor(() => expect(field().some(node => node.cl === 'varo-form-item__error')).toBe(false))
    expect(submitOnly).not.toHaveBeenCalled()
  })

  it('blocks disabled actions and holds the submission lock through an asynchronous handler', async () => {
    let release!: () => void
    const saving = new Promise<void>((resolve) => { release = resolve })
    const submitted = vi.fn(() => saving)
    const reset = vi.fn()
    const render = (disabled: boolean) => (
      <VForm disabled={disabled} initialValues={{ item: 'A' }} onSubmit={submitted} onReset={reset}>
        {({ submit, reset, submitting }) => (
          <>
            <VFormItem<string> name="item">
              {({ value, onChange, disabled }) => <VInput value={value} onChange={onChange} disabled={disabled} />}
            </VFormItem>
            <VButton onClick={submit}>{submitting ? 'Saving' : 'Save'}</VButton>
            <VButton onClick={reset}>Reset</VButton>
          </>
        )}
      </VForm>
    )
    const page = mount(render(true))
    const controls = () => page.nodes()[0].cn!
    const input = () => controls()[0].cn![0].cn![0].cn![0]
    const status = () => controls()[1].cn![0].cn![0].v
    page.dispatch(input(), 'input', 'ignored')
    page.dispatch(controls()[1])
    page.dispatch(controls()[2])
    expect(input().p?.value).toBe('A')
    expect(status()).toBe('Save')
    expect(reset).not.toHaveBeenCalled()

    page.root.render(render(false))
    page.dispatch(input(), 'input', 'B')
    page.dispatch(controls()[1])
    page.dispatch(controls()[1])
    await vi.waitFor(() => expect(submitted).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ values: { item: 'B' } })))
    expect(status()).toBe('Saving')
    page.dispatch(controls()[1])
    page.dispatch(controls()[2])
    release()
    await vi.waitFor(() => expect(status()).toBe('Save'))
    expect(reset).not.toHaveBeenCalled()
    expect(submitted).toHaveBeenCalledTimes(1)
    expect(input().p?.value).toBe('B')
  })

  it('updates rules without losing input and discards validation for a removed field', async () => {
    const submitted = vi.fn()
    const failed = vi.fn()
    let resolveRule!: (message: string) => void
    const result = new Promise<string>((resolve) => { resolveRule = resolve })
    const validate = vi.fn(() => result)
    let request!: Promise<unknown>
    const render = (mode: 'optional' | 'checking' | 'removed') => (
      <VForm initialValues={{ code: '' }} onSubmit={submitted} onFailed={failed}>
        {({ submit, submitting }) => (
          <>
            {mode !== 'removed' && (
              <VFormItem<string> name="code" rules={mode === 'checking' ? validate : undefined}>
                {({ value, onChange }) => <VInput value={value} onChange={onChange} />}
              </VFormItem>
            )}
            <VButton loading={submitting} onClick={(event) => { request = submit(event) }}>Save</VButton>
          </>
        )}
      </VForm>
    )
    const page = mount(render('optional'))
    const save = () => page.nodes()[0].cn!.at(-1)!
    page.dispatch(page.nodes()[0].cn![0].cn![0].cn![0].cn![0], 'input', '123')
    page.root.render(render('checking'))
    page.dispatch(save())
    expect(validate).toHaveBeenCalledWith('123', expect.anything())
    page.root.render(render('removed'))
    resolveRule('Expired code')
    await request
    expect(failed).not.toHaveBeenCalled()
    expect(submitted).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(save().p?.disabled).toBe(false))
    page.dispatch(save())
    await request
    expect(submitted).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ errors: {}, values: { code: '123' } }))
  })

  it('does not deliver an asynchronous schema result after leaving the form', async () => {
    const failed = vi.fn()
    const submitted = vi.fn()
    let request!: Promise<unknown>
    const page = mount(
      <VForm
        initialValues={{ code: '' }}
        validationSchema={{
          '~standard': {
            version: 1,
            vendor: 'registration',
            validate: async () => ({ issues: [{ path: ['code'], message: 'Missing code' }] }),
          },
        }}
        onFailed={failed}
        onSubmit={submitted}
      >
        {({ submit }) => <VButton onClick={(event) => { request = submit(event) }}>Save</VButton>}
      </VForm>,
    )
    page.dispatch(page.nodes()[0].cn![0])
    page.root.render(null)
    await expect(request).resolves.toBeUndefined()
    expect(failed).not.toHaveBeenCalled()
    expect(submitted).not.toHaveBeenCalled()
  })
})
