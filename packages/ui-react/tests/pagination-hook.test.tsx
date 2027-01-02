// @vitest-environment node
import type { PaginationInstance } from '../src'
import type { PaginationOptions, PaginationState } from '../src/hooks/use-pagination'
import { act, createRef, useImperativeHandle } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VPagination } from '../src'
import { usePagination } from '../src/hooks/use-pagination'
import { mount } from './host'

function mountPager(initial: PaginationOptions) {
  const state = createRef<PaginationState>()
  function Pager(options: PaginationOptions) {
    const pagination = usePagination(options)
    useImperativeHandle(state, () => pagination)
    return null
  }
  const { root } = mount(<Pager {...initial} />)
  return {
    read: () => state.current!,
    render: (options: PaginationOptions) => root.render(<Pager {...options} />),
  }
}

function approvals() {
  const pending: Array<(ok: boolean) => void> = []
  const beforeChange = vi.fn((_next: number, _current: number) => new Promise<boolean>((resolve) => {
    pending.push(resolve)
  }))
  return { beforeChange, pending }
}

describe('usePagination', () => {
  it('uses live pages for batched steps and silently reconciles invalid or shrinking bounds', () => {
    const beforeChange = vi.fn(() => true)
    const onChange = vi.fn()
    const options = { pageCount: 4, defaultValue: 2.5, beforeChange, onChange }
    const { read, render } = mountPager(options)
    const { prev, next, goTo } = read()
    expect(read()).toMatchObject({ page: 1, pageCount: 4, canPrev: false, canNext: true })
    act(() => {
      prev()
      next()
      next()
      goTo(3)
      goTo(4.5)
      goTo(5)
      goTo(Number.NaN)
      goTo(4)
      next()
    })
    expect(read()).toMatchObject({ page: 4, canPrev: true, canNext: false })
    expect(beforeChange.mock.calls).toEqual([[2, 1], [3, 2], [4, 3]])
    render({ ...options, pageCount: 2 })
    render(options)
    expect(read().page).toBe(2)
    expect(read().prev).toBe(prev)
    expect(read().next).toBe(next)
    expect(read().goTo).toBe(goTo)
    for (const pageCount of [0, -1, 2.5, Number.MAX_SAFE_INTEGER + 1]) {
      render({ ...options, pageCount })
      expect(read()).toMatchObject({ page: 0, pageCount, canPrev: false, canNext: false })
      act(() => { goTo(1) })
    }
    render(options)
    expect(read().page).toBe(1)
    expect(onChange.mock.calls).toEqual([[2], [3], [4]])
  })

  it('keeps out-of-range controlled pages, proposes only valid targets and restores local state on release', () => {
    const onChange = vi.fn()
    const options = { pageCount: 4, defaultValue: 2, onChange }
    const { read, render } = mountPager(options)
    const { prev, next, goTo } = read()
    act(() => { next() })
    const controlledChange = vi.fn()
    render({ ...options, value: 5, onChange: controlledChange })
    expect(read()).toMatchObject({ page: 5, canPrev: true, canNext: false })
    act(() => { next(); prev() })
    expect(read().page).toBe(5)
    render({ ...options, value: 0, onChange: controlledChange })
    expect(read()).toMatchObject({ page: 0, canPrev: false, canNext: true })
    act(() => { next(); goTo(2) })
    expect(read().page).toBe(0)
    render(options)
    expect(read().page).toBe(3)
    expect(onChange.mock.calls).toEqual([[3]])
    expect(controlledChange.mock.calls).toEqual([[4], [1], [2]])
  })

  it('retires approvals across changing bounds and controlled release even when the visible page stays the same', async () => {
    const { beforeChange, pending } = approvals()
    const options = { pageCount: 5, beforeChange, onChange: vi.fn(), onReject: vi.fn() }
    const { read, render } = mountPager({ ...options, value: 1 })
    const { goTo } = read()
    act(() => { goTo(2) })
    render(options)
    await act(async () => { pending[0](true) })
    act(() => { goTo(5) })
    render({ ...options, pageCount: 3 })
    render(options)
    await act(async () => { pending[1](true) })
    expect(read().page).toBe(1)
    expect(options.onChange).not.toHaveBeenCalled()
    expect(options.onReject).not.toHaveBeenCalled()
  })
})

describe('VPagination ref', () => {
  it('shares pending approval, rejection and stale protection between buttons and retained methods', async () => {
    const ref = createRef<PaginationInstance>()
    const { beforeChange, pending } = approvals()
    const error = new Error('Unavailable page')
    const onChange = vi.fn()
    const onReject = vi.fn()
    const props = { ref, pageCount: 4, beforeChange, onChange, onReject }
    const page = mount(<VPagination {...props} />)
    const buttons = () => page.nodes()[0].cn!
    const api = ref.current!
    page.dispatch(buttons()[3])
    act(() => { api.goTo(4) })
    expect(buttons()[1].cl).toContain('varo-active-true')
    await act(async () => { pending[0](true) })
    expect(onChange).not.toHaveBeenCalled()
    await act(async () => { pending[1](true) })
    expect(buttons()[4].cl).toContain('varo-active-true')
    expect(ref.current).toBe(api)
    page.dispatch(buttons()[0])
    await act(async () => { pending[2](false) })
    beforeChange.mockRejectedValueOnce(error)
    await act(async () => { api.goTo(2) })
    expect(onReject.mock.calls.map(([target]) => target)).toEqual([3, 2])
    expect(onReject).toHaveBeenLastCalledWith(2, error)
    act(() => { api.prev() })
    for (const lock of [{ readOnly: true }, { disabled: true }]) {
      page.root.render(<VPagination {...props} {...lock} />)
      expect(buttons()[0].cl).toContain('varo-disabled-true')
      expect(buttons()[1].cl).toContain('varo-disabled-true')
      page.dispatch(buttons()[1])
      act(() => { api.goTo(1); api.prev() })
    }
    page.root.render(<VPagination {...props} />)
    await act(async () => { pending[3](true) })
    act(() => { api.prev() })
    page.root.render(null)
    expect(ref.current).toBeNull()
    await act(async () => { api.goTo(1); pending[4](true) })
    expect(beforeChange.mock.calls).toEqual([[3, 1], [4, 1], [3, 4], [2, 4], [3, 4], [3, 4]])
    expect(onChange.mock.calls).toEqual([[4]])
    expect(onReject).toHaveBeenCalledTimes(2)
  })
})
