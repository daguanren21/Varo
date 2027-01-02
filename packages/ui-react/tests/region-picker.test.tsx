// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { VaroRegionLoader, VaroRegionOption, VRegionPickerProps } from '../src'
import { describe, expect, it, vi } from 'vitest'
import { VRegionPicker } from '../src'
import { mount } from './host'

function picker(props: VRegionPickerProps) {
  const page = mount(<VRegionPicker {...props} />)
  function part(name: string, label?: string) {
    const queue: SerializedHostNode[] = [...page.nodes()]
    for (const node of queue) {
      if (node.cl?.split(' ').includes(`varo-region-picker__${name}`) && (label == null || node.cn?.[0]?.v === label)) { return node }
      if (node.cn) { queue.push(...node.cn) }
    }
    throw new Error(`Missing ${name} ${label ?? ''}`)
  }
  return { ...page, part, tap: (name: string, label?: string) => page.dispatch(part(name, label)) }
}

function pendingRegions() {
  let resolve!: (options: VaroRegionOption[]) => void
  let reject!: (error: Error) => void
  const promise = new Promise<VaroRegionOption[]>((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}

describe('WeChat React region picker', () => {
  it('ignores a delayed option tap from a sibling with the same leaf value', () => {
    const props = {
      visible: true,
      options: [
        { label: 'A', value: 0, children: [{ label: 'A1', value: 1 }] },
        { label: 'B', value: '0', children: [{ label: 'B1', value: 1 }] },
      ],
      onConfirm: vi.fn(),
    }
    const page = picker({ ...props, value: [0] })
    const old = page.part('option', 'A1')
    page.root.render(<VRegionPicker {...props} value={['0']} />)
    page.dispatch(old)
    page.tap('confirm')
    expect(props.onConfirm).not.toHaveBeenCalled()
    page.tap('option', 'B1')
    page.tap('confirm')
    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ path: ['0', 1] }))
  })

  it('retires a saved shortcut when its label stays but the typed path changes', () => {
    const props = {
      visible: true,
      options: [{ label: 'A', value: 0 }, { label: 'B', value: '0' }],
      onDraftChange: vi.fn(),
    }
    const page = picker({ ...props, shortcuts: [{ label: 'Saved', path: [0] }] })
    const old = page.part('shortcut')
    page.root.render(<VRegionPicker {...props} shortcuts={[{ label: 'Saved', path: ['0'] }]} />)
    page.dispatch(old)
    expect(props.onDraftChange).not.toHaveBeenCalled()
    page.tap('shortcut')
    expect(props.onDraftChange).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ path: ['0'] }))
  })

  it('loads the original branch even if a listener and the loader consume their paths', async () => {
    const requested = vi.fn()
    const onLoadSuccess = vi.fn()
    const page = picker({
      visible: true,
      value: [0],
      options: [{ label: 'Parent', value: 0, hasChildren: true }],
      onLoadStart: ({ path }) => path.pop(),
      async loadChildren({ path }) {
        requested(path.pop())
        return [{ label: 'Child', value: 'x' }]
      },
      onLoadSuccess,
    })
    await vi.waitFor(() => page.part('option', 'Child'))
    expect(requested).toHaveBeenCalledExactlyOnceWith(0)
    expect(onLoadSuccess).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ path: [0] }))
    page.tap('option', 'Child')
    expect(page.part('breadcrumb', 'Parent').cn![0].v).toBe('Parent')
  })

  it('keeps confirmation labels intact if a controlled panel stays open', () => {
    const confirmed = vi.fn()
    const page = picker({
      visible: true,
      value: [0],
      options: [{ label: 'Parent', value: 0 }],
      onConfirm: ({ labels }) => confirmed(labels.pop()),
    })
    page.tap('confirm')
    page.tap('confirm')
    expect(confirmed.mock.calls).toEqual([['Parent'], ['Parent']])
  })

  it('isolates automatic confirmation and the stored path from mutable draft and change callbacks', () => {
    const confirmed = vi.fn()
    const props: VRegionPickerProps = {
      visible: true,
      options: [{ label: 'A', value: 0 }, { label: 'B', value: 1 }],
      confirmOnLeaf: true,
      onDraftChange: ({ path, labels }) => { path.pop(); labels.pop() },
      onChange: path => path.pop(),
      onConfirm: ({ path, labels }) => { confirmed(path.slice(), labels); path.pop() },
    }
    const page = picker(props)
    page.tap('option', 'A')
    expect(confirmed).toHaveBeenCalledExactlyOnceWith([0], ['A'])
    page.root.render(<VRegionPicker {...props} visible={false} />)
    page.root.render(<VRegionPicker {...props} />)
    expect(page.part('option', 'A').cl).toContain('varo-selected-true')
  })

  it.each(['parent', 'leaf'])('shows disabled %s history without accepting taps, shortcuts or confirmation', (disabled) => {
    const props = {
      options: [{ label: 'Parent', value: 0, disabled: disabled === 'parent', children: [{ label: 'Leaf', value: '', disabled: disabled === 'leaf' }] }],
      defaultVisible: true,
      defaultValue: [0, ''],
      shortcuts: [{ label: 'Saved', path: [0, ''] }],
      confirmOnLeaf: true,
      onChange: vi.fn(),
      onDraftChange: vi.fn(),
      onConfirm: vi.fn(),
    }
    const page = picker(props)
    expect(page.part('breadcrumb', 'Parent')).toBeDefined()
    expect(page.part('option', 'Leaf').cl).toContain('varo-selected-true')
    expect(page.part('option', 'Leaf').p?.disabled).toBe(true)
    expect(page.part('confirm').p?.disabled).toBe(true)
    page.tap('option')
    page.tap('shortcut')
    page.tap('confirm')
    expect(props.onChange).not.toHaveBeenCalled()
    expect(props.onDraftChange).not.toHaveBeenCalled()
    expect(props.onConfirm).not.toHaveBeenCalled()
    page.root.render(<VRegionPicker {...props} options={[{ label: 'Parent', value: 0, children: [{ label: 'Leaf', value: '' }] }]} />)
    page.tap('confirm')
    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ path: [0, ''] }))
    expect(props.onChange).not.toHaveBeenCalled()
    expect(page.nodes()).toEqual([])
  })

  it('does not turn absent children into a leaf or commit a missing shortcut as its ancestor', () => {
    const props = {
      defaultVisible: true,
      options: [{ label: 'City', value: 0, hasChildren: true }],
      shortcuts: [{ label: 'Unknown', path: [0, 'missing'] }],
      confirmOnLeaf: true,
      onDraftChange: vi.fn(),
      onChange: vi.fn(),
    }
    const page = picker(props)
    page.tap('shortcut')
    expect(props.onDraftChange).not.toHaveBeenCalled()
    page.tap('option', 'City')
    expect(page.part('state').cn?.[0].v).toBe('暂无可选地区')
    expect(page.part('confirm').p?.disabled).toBe(true)
    page.tap('confirm')
    expect(props.onChange).not.toHaveBeenCalled()
    page.root.render(<VRegionPicker {...props} allowIntermediate />)
    page.tap('confirm')
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith([0])
    expect(props.onDraftChange).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ labels: ['City'], path: [0] }))
  })

  it('keeps cancellation separate from controlled visibility and restores the accepted path on reopen', () => {
    const props = {
      visible: true,
      value: ['a'],
      options: [{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }],
      shortcuts: [{ label: 'Saved', path: ['b'] }],
      onDraftChange: vi.fn(),
      onChange: vi.fn(),
      onCancel: vi.fn(),
      onVisibleChange: vi.fn(),
      onConfirm: vi.fn(),
    }
    const page = picker(props)
    page.tap('shortcut')
    expect(page.part('option', 'B').cl).toContain('varo-selected-true')
    page.tap('cancel')
    expect(props.onCancel).toHaveBeenCalledOnce()
    expect(props.onVisibleChange).toHaveBeenCalledExactlyOnceWith(false)
    expect(page.nodes()).toHaveLength(1)
    expect(page.part('option', 'A').cl).toContain('varo-selected-true')
    page.root.render(<VRegionPicker {...props} visible={false} />)
    expect(page.nodes()).toEqual([])
    page.root.render(<VRegionPicker {...props} />)
    expect(page.part('option', 'A').cl).toContain('varo-selected-true')
    expect(props.onConfirm).not.toHaveBeenCalled()
    expect(props.onChange).not.toHaveBeenCalled()
  })

  it.each(['backdrop', 'cancel'])('allows %s to dismiss a disabled modal without accepting a selection', (exit) => {
    const props = {
      disabled: true,
      defaultVisible: true,
      options: [{ label: 'A', value: 1 }],
      onDraftChange: vi.fn(),
      onChange: vi.fn(),
      onConfirm: vi.fn(),
      onCancel: vi.fn(),
      onVisibleChange: vi.fn(),
    }
    const page = picker(props)
    page.tap('option', 'A')
    page.tap('confirm')
    expect(props.onDraftChange).not.toHaveBeenCalled()
    expect(props.onChange).not.toHaveBeenCalled()
    expect(props.onConfirm).not.toHaveBeenCalled()
    page.tap(exit)
    expect(props.onCancel).toHaveBeenCalledOnce()
    expect(props.onVisibleChange).toHaveBeenCalledExactlyOnceWith(false)
    expect(page.nodes()).toEqual([])
  })

  it('does not refetch failed or completed empty roots when parents recreate empty options', async () => {
    const loadChildren = vi.fn<VaroRegionLoader>().mockRejectedValueOnce(new Error('Offline')).mockResolvedValue([])
    const props = { visible: true, loadChildren }
    const page = picker({ ...props, options: [] })
    await vi.waitFor(() => page.part('retry'))
    page.root.render(<VRegionPicker {...props} options={[]} />)
    expect(loadChildren).toHaveBeenCalledOnce()
    page.tap('retry')
    await vi.waitFor(() => expect(page.part('state').cn?.[0].v).toBe('暂无可选地区'))
    page.root.render(<VRegionPicker {...props} options={[]} />)
    expect(loadChildren).toHaveBeenCalledTimes(2)
    expect(page.part('state').cn?.[0].v).toBe('暂无可选地区')
  })

  it.each(['success', 'error'])('discards a pending loader’s late %s when its replacement takes ownership', async (result) => {
    const old = pendingRegions()
    const fresh = pendingRegions()
    const props = { visible: true, onLoadError: vi.fn(), onLoadSuccess: vi.fn() }
    const page = picker({ ...props, loadChildren: () => old.promise })
    page.root.render(<VRegionPicker {...props} loadChildren={() => fresh.promise} />)
    fresh.resolve([{ label: 'New', value: 'new' }])
    await vi.waitFor(() => page.part('option', 'New'))
    if (result === 'success') {
      old.resolve([{ label: 'Old', value: 'old' }])
      await old.promise
    }
    else {
      old.reject(new Error('Stale'))
      await expect(old.promise).rejects.toThrow('Stale')
    }
    expect(props.onLoadError).not.toHaveBeenCalled()
    expect(props.onLoadSuccess).toHaveBeenCalledOnce()
    expect(page.part('option').cn?.[0].v).toBe('New')
  })

  it('preserves browsing on replacement, trims a removed draft and never resurrects it', () => {
    const parent = { label: 'City', value: 'c', children: [{ label: 'Old', value: 'old' }, { label: 'New', value: 'new' }] }
    const props = { visible: true, options: [parent], onDraftChange: vi.fn(), onChange: vi.fn() }
    const page = picker(props)
    page.tap('option', 'City')
    page.tap('option', 'Old')
    page.tap('breadcrumb', 'City')
    page.root.render(<VRegionPicker {...props} options={[{ ...parent, children: parent.children.slice(1) }]} />)
    expect(page.part('option', 'City').cl).toContain('varo-selected-true')
    page.root.render(<VRegionPicker {...props} />)
    page.tap('breadcrumb', '请选择')
    expect(page.part('option', 'Old').cl).not.toContain('varo-selected-true')
    page.tap('confirm')
    expect(props.onChange).not.toHaveBeenCalled()
    expect(props.onDraftChange).toHaveBeenCalledTimes(2)
  })

  it('loads the root once eligible, retries a failed branch and auto-confirms the leaf with coordinates', async () => {
    const parent = { label: 'City', value: 0, hasChildren: true }
    const leaf = { label: 'District', value: '', latitude: 30, longitude: 120 }
    const error = new Error('Offline')
    const loadChildren = vi.fn<VaroRegionLoader>()
      .mockResolvedValueOnce([parent])
      .mockRejectedValueOnce(error)
      .mockResolvedValueOnce([leaf])
    const props = {
      loadChildren,
      defaultVisible: true,
      confirmOnLeaf: true,
      onLoadStart: vi.fn(),
      onLoadSuccess: vi.fn(),
      onLoadError: vi.fn(),
      onConfirm: vi.fn(),
      onChange: vi.fn(),
    }
    const page = picker({ ...props, loading: true })
    expect(loadChildren).not.toHaveBeenCalled()
    page.root.render(<VRegionPicker {...props} />)
    expect(page.part('state').cn?.[0].v).toBe('加载中…')
    await vi.waitFor(() => page.part('option', 'City'))
    page.tap('option', 'City')
    await vi.waitFor(() => page.part('retry'))
    const branch = { level: 1, path: [0], option: parent }
    expect(props.onLoadError).toHaveBeenCalledExactlyOnceWith({ ...branch, error })
    expect(page.part('confirm').p?.disabled).toBe(true)
    page.tap('retry')
    await vi.waitFor(() => page.part('option', 'District'))
    expect(loadChildren.mock.calls).toEqual([[{ level: 0, path: [] }], [branch], [branch]])
    expect(props.onLoadStart.mock.calls).toEqual(loadChildren.mock.calls)
    expect(props.onLoadSuccess).toHaveBeenLastCalledWith({ ...branch, options: [leaf] })
    page.tap('breadcrumb', 'City')
    page.tap('option', 'City')
    page.tap('option', 'District')
    expect(loadChildren).toHaveBeenCalledTimes(3)
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith([0, ''])
    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith({ path: [0, ''], labels: ['City', 'District'], option: leaf, latitude: 30, longitude: 120 })
    expect(page.nodes()).toEqual([])
  })

  it('keeps a completed empty root distinct from a request that has yet to start', async () => {
    const loadChildren = vi.fn<VaroRegionLoader>().mockResolvedValue([])
    const page = picker({ visible: true, loadChildren })
    await vi.waitFor(() => expect(page.part('state').cn?.[0].v).toBe('暂无可选地区'))
    page.root.render(<VRegionPicker visible loadChildren={loadChildren} emptyText="No regions" />)
    expect(page.part('state').cn?.[0].v).toBe('No regions')
    expect(page.part('confirm').p?.disabled).toBe(true)
    expect(loadChildren).toHaveBeenCalledOnce()
  })

  it('resolves the latest untouched controlled path without restarting an in-flight root request', async () => {
    const root = pendingRegions()
    const props = { visible: true, loadChildren: vi.fn(() => root.promise), onDraftChange: vi.fn() }
    const page = picker({ ...props, value: ['old'] })
    page.root.render(<VRegionPicker {...props} value={[0, '']} />)
    root.resolve([{ label: 'Parent', value: 0, children: [{ label: 'Leaf', value: '' }] }])
    await vi.waitFor(() => expect(page.part('option', 'Leaf').cl).toContain('varo-selected-true'))
    expect(props.loadChildren).toHaveBeenCalledOnce()
    expect(props.onDraftChange).not.toHaveBeenCalled()
  })

  it('drops superseded branch results and failures while preserving the new browsing level', async () => {
    const first = pendingRegions()
    const second = pendingRegions()
    const options = [{ label: 'A', value: 'a', hasChildren: true }, { label: 'B', value: 'b', hasChildren: true }]
    const props = {
      visible: true,
      options,
      loadChildren: vi.fn<VaroRegionLoader>().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise),
      onLoadSuccess: vi.fn(),
      onLoadError: vi.fn(),
    }
    const page = picker(props)
    page.tap('option', 'A')
    page.tap('breadcrumb', 'A')
    page.tap('option', 'B')
    first.reject(new Error('Old branch'))
    await expect(first.promise).rejects.toThrow('Old branch')
    expect(page.part('state').cn?.[0].v).toBe('加载中…')
    page.root.render(<VRegionPicker {...props} options={[{ ...options[1], children: [{ label: 'Fresh', value: 'fresh' }] }]} />)
    second.resolve([{ label: 'Stale', value: 'old' }])
    await second.promise
    expect(page.part('option').cn?.[0].v).toBe('Fresh')
    expect(props.onLoadError).not.toHaveBeenCalled()
    expect(props.onLoadSuccess).not.toHaveBeenCalled()
  })

  it('invalidates requests on close and unmount, including when a new root request has started', async () => {
    const first = pendingRegions()
    const second = pendingRegions()
    const props = {
      visible: true,
      loadChildren: vi.fn<VaroRegionLoader>().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise),
      onLoadSuccess: vi.fn(),
      onLoadError: vi.fn(),
    }
    const page = picker(props)
    page.root.render(<VRegionPicker {...props} visible={false} />)
    page.root.render(<VRegionPicker {...props} />)
    first.resolve([{ label: 'Stale', value: 'stale' }])
    await first.promise
    expect(props.loadChildren).toHaveBeenCalledTimes(2)
    expect(page.part('state').cn?.[0].v).toBe('加载中…')
    page.root.render(null)
    second.reject(new Error('Gone'))
    await expect(second.promise).rejects.toThrow('Gone')
    expect(props.onLoadSuccess).not.toHaveBeenCalled()
    expect(props.onLoadError).not.toHaveBeenCalled()
  })
})
