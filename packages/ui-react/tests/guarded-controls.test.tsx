// @vitest-environment node
import type { CheckboxInstance, FavoriteInstance, SwitchInstance } from '../src'
import { act, createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VCheckbox, VCheckboxGroup, VFavorite, VSwitch } from '../src'
import { mount } from './host'

function decision() {
  let resolve!: (approved: boolean) => void
  let reject!: (error: Error) => void
  const promise = new Promise<boolean>((accept, fail) => { resolve = accept; reject = fail })
  return { promise, resolve, reject }
}

for (const Control of [VSwitch, VFavorite, VCheckbox]) {
  describe(`${Control.name} guarded changes`, () => {
    it('shares one check across tap and ref, then commits through the latest handler', async () => {
      const ref = createRef<SwitchInstance | FavoriteInstance | CheckboxInstance>()
      const task = decision()
      const beforeChange = vi.fn(() => task.promise)
      const original = vi.fn()
      const change = vi.fn()
      const page = mount(<Control ref={ref} beforeChange={beforeChange} onChange={original} />)
      const handle = ref.current!
      handle.toggle(false)
      page.dispatch(page.nodes()[0])
      handle.toggle(true)
      expect(beforeChange.mock.calls).toEqual([[true, false]])
      expect(page.nodes()[0].cl).toContain('varo-state-unchecked')
      page.root.render(<Control ref={ref} beforeChange={() => true} onChange={change} />)
      await act(async () => { task.resolve(true) })
      expect(original).not.toHaveBeenCalled()
      expect(page.nodes()[0].cl).toContain('varo-state-checked')
      expect(ref.current).toBe(handle)
      act(() => {
        handle.toggle(true)
        handle.toggle()
        handle.toggle()
      })
      expect(change.mock.calls).toEqual([[true], [false], [true]])
    })

    it('withdraws a pending toggle when explicitly returning to the accepted value', async () => {
      const task = decision()
      const ref = createRef<SwitchInstance>()
      const change = vi.fn()
      mount(<Control ref={ref} onChange={change} beforeChange={() => task.promise} />)
      ref.current!.toggle(true)
      ref.current!.toggle(false)
      await act(async () => { task.resolve(true) })
      expect(change).not.toHaveBeenCalled()
    })

    it('keeps the controlled owner authoritative on refusal, error, and approval', async () => {
      const ref = createRef<SwitchInstance>()
      const task = decision()
      const failure = new Error('Not allowed')
      const beforeChange = vi.fn<() => boolean | Promise<boolean>>()
        .mockReturnValueOnce(false)
        .mockImplementationOnce(() => { throw failure })
        .mockReturnValueOnce(task.promise)
        .mockReturnValue(true)
      const change = vi.fn()
      const reject = vi.fn()
      const props = { ref, checked: true, beforeChange, onChange: change }
      const page = mount(<Control {...props} onReject={reject} />)
      ref.current!.toggle()
      page.dispatch(page.nodes()[0])
      expect(reject.mock.calls).toEqual([[false, undefined], [false, failure]])
      ref.current!.toggle(false)
      const latest = vi.fn()
      page.root.render(<Control {...props} onReject={latest} />)
      await act(async () => { task.reject(failure) })
      expect(latest).toHaveBeenCalledExactlyOnceWith(false, failure)
      expect(change).not.toHaveBeenCalled()
      ref.current!.toggle(false)
      ref.current!.toggle(true)
      expect(change).toHaveBeenCalledExactlyOnceWith(false)
      expect(page.nodes()[0].cl).toContain('varo-state-checked')
    })

    it('retires checks on locks, ownership changes, guard removal and unmount', async () => {
      const ref = createRef<SwitchInstance>()
      const beforeChange = vi.fn(async () => true)
      const change = vi.fn()
      const reject = vi.fn()
      const props = { ref, checked: false, beforeChange, onChange: change, onReject: reject }
      const page = mount(<Control {...props} />)
      const handle = ref.current!
      const locks = [{ disabled: true }, { readOnly: true }, ...(Control === VCheckbox ? [] : [{ loading: true }])]
      for (const lock of locks) {
        await act(async () => {
          handle.toggle()
          page.root.render(<Control {...props} {...lock} />)
          handle.toggle()
          page.dispatch(page.nodes()[0])
          page.root.render(<Control {...props} />)
        })
      }
      for (const replacement of [{ checked: true }, { checked: undefined }, { beforeChange: undefined }]) {
        await act(async () => {
          page.dispatch(page.nodes()[0])
          page.root.render(<Control {...props} {...replacement} />)
          page.root.render(<Control {...props} />)
        })
      }
      await act(async () => {
        handle.toggle()
        page.root.render(null)
        handle.toggle()
      })
      expect(beforeChange).toHaveBeenCalledTimes(locks.length + 4)
      expect(change).not.toHaveBeenCalled()
      expect(reject).not.toHaveBeenCalled()
    })
  })
}

it('rejects standalone-only options on group children rather than bypassing them', () => {
  const page = mount(null)
  for (const props of [{ beforeChange: () => false }, { onReject: vi.fn() }, { ref: createRef<CheckboxInstance>() }]) {
    expect(() => act(() => {
      page.root.render(<VCheckboxGroup><VCheckbox value="Map" {...props} /></VCheckboxGroup>)
    })).toThrow(/standalone VCheckbox/)
    act(() => { page.root.render(null) })
  }
})
