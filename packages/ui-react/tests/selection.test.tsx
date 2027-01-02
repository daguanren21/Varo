// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ReactElement } from 'react'
import type { CascaderOption, VCascaderProps } from '../src'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VCascader, VTreeSelect } from '../src'
import { mount } from './host'

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function panel(element: ReactElement) {
  const page = mount(element)
  function parts(name: string) {
    return page.nodes()[0].cn!.flatMap(row => row.cn ?? [])
      .filter(node => node.cl?.split(' ').some(token => token === `varo-tree-select__${name}` || token === `varo-cascader__${name}`))
  }
  function get(name: string, label?: string) {
    const node = parts(name).find(item => label === undefined || text(item.cn![0]) === label)
    if (!node) { throw new Error(`Missing ${name}: ${label}`) }
    return node
  }
  return {
    ...page,
    parts,
    get,
    tap: (name: string, label?: string) => page.dispatch(get(name, label)),
    search: (query: string) => page.dispatch(get('input'), 'input', query),
  }
}

const groups = [
  { label: 'Unavailable', value: 'off', disabled: true, children: [] },
  { label: 'A', value: 0, children: [{ label: 'Zero', value: 0 }, { label: 'Locked', value: 'x', disabled: true }] },
  { label: 'B', value: '0', children: [{ label: 'String zero', value: '0' }, { label: 'Blank', value: '' }] },
] as const

describe('WeChat React tree selection', () => {
  it('separates controlled navigation from local single selection and retires taps when returning to a pane', () => {
    const props = { options: groups, onActiveChange: vi.fn(), onChange: vi.fn() }
    const page = panel(<VTreeSelect {...props} active={0} />)
    page.tap('group', 'Unavailable')
    page.tap('group', 'A')
    page.tap('group', 'B')
    expect(props.onActiveChange).toHaveBeenCalledExactlyOnceWith('0')
    page.tap('option', 'Locked')
    page.tap('option', 'Zero')
    page.tap('option', 'Zero')
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith(0)
    page.root.render(<VTreeSelect {...props} active="0" />)
    const old = page.get('option', 'Blank')
    page.root.render(<VTreeSelect {...props} active={0} />)
    expect(page.get('option', 'Zero').cl).toContain('varo-active-true')
    page.root.render(<VTreeSelect {...props} active="0" />)
    page.dispatch(old.cn![0])
    page.tap('option', 'String zero')
    expect(props.onChange.mock.calls).toEqual([[0], ['0']])
    page.root.render(<VTreeSelect {...props} active="off" emptyText="No available group" />)
    expect(text(page.get('empty'))).toBe('No available group')
  })

  it('retains hidden and disabled values across groups, enforces both limits and isolates arrays', () => {
    const defaults = ['hidden', 'x']
    const changes: (string | number)[][] = []
    const props = {
      multiple: true,
      min: 2,
      max: 3,
      defaultValue: defaults,
      onChange(values: (string | number)[]) {
        changes.push(values.slice())
        values.length = 0
      },
    } as const
    const page = panel(<VTreeSelect<string | number> {...props} options={groups} />)
    defaults.push('0')
    page.tap('option', 'Locked')
    page.tap('option', 'Zero')
    page.tap('group', 'B')
    expect(page.get('option', 'Blank').p?.disabled).toBe(true)
    page.tap('option', 'Blank')
    page.root.render(<VTreeSelect<string | number> {...props} options={[groups[2]]} />)
    page.tap('option', 'Blank')
    page.root.render(<VTreeSelect<string | number> {...props} options={groups} />)
    page.tap('group', 'A')
    expect(page.get('option', 'Zero').cl).toContain('varo-active-true')
    page.tap('option', 'Zero')
    page.tap('group', 'B')
    const old = page.get('option', 'Blank')
    page.dispatch(old)
    page.dispatch(old)
    expect(changes).toEqual([['hidden', 'x', 0], ['hidden', 'x'], ['hidden', 'x', '']])
    expect(page.get('option', 'Blank').cl).toContain('varo-active-true')
  })

  it('keeps refused multi changes controlled and retires locked or outdated actions', () => {
    const props = { multiple: true, options: groups, value: [0], min: 1, onChange: vi.fn() } as const
    const page = panel(<VTreeSelect {...props} />)
    page.tap('option', 'Zero')
    page.tap('group', 'B')
    const old = page.get('option', 'Blank')
    page.root.render(<VTreeSelect {...props} readOnly />)
    page.tap('group', 'A')
    page.tap('option', 'Blank')
    page.root.render(<VTreeSelect {...props} />)
    page.dispatch(old)
    page.tap('option', 'Blank')
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith([0, ''])
    expect(page.parts('option').every(item => !item.cl?.includes('varo-active-true'))).toBe(true)
    page.root.render(<VTreeSelect {...props} value={undefined} />)
    page.tap('option', 'Blank')
    expect(props.onChange).toHaveBeenLastCalledWith([''])
  })

  it('rejects ambiguous child values even across different groups', () => {
    const duplicate = [groups[1], { ...groups[2], children: groups[1].children }]
    expect(() => act(() => { mount(<VTreeSelect options={duplicate} />) })).toThrow(/duplicate/i)
  })
})

const branches = [{ label: 'A', value: 0, hasChildren: true }, { label: 'B', value: '0', hasChildren: true }]
const child = { label: 'City', value: '' }
type Loader = NonNullable<VCascaderProps['loadChildren']>

function pending() {
  let resolve!: (items: readonly CascaderOption[]) => void
  let reject!: (error: Error) => void
  const promise = new Promise<readonly CascaderOption[]>((accept, fail) => { resolve = accept; reject = fail })
  return { promise, resolve, reject }
}

describe('WeChat React cascader search and lazy paths', () => {
  it('searches loaded labels across branches without committing a hidden leaf or traversing disabled ancestors', () => {
    const options = [
      ...branches.map(item => ({ ...item, children: [child] })),
      { value: 'C', label: 'C', disabled: true, children: [child] },
      { value: 'D', label: 'City closed', disabled: true },
    ]
    const props = { options, value: [0, ''], onSearch: vi.fn(), onDraftChange: vi.fn(), onChange: vi.fn(), onConfirm: vi.fn() }
    const page = panel(<VCascader {...props} visible searchable emptyText="No results" />)
    page.search(' CITY ')
    page.search(' CITY ')
    expect(page.parts('result').map(text)).toEqual(['A / City', 'B / City', 'City closed'])
    expect(props.onSearch).toHaveBeenCalledExactlyOnceWith(' CITY ')
    const old = page.get('result', 'B / City')
    page.tap('result', 'City closed')
    page.tap('confirm')
    expect(props.onConfirm).not.toHaveBeenCalled()
    page.search('absent')
    expect(text(page.get('empty'))).toBe('No results')
    page.dispatch(old)
    page.tap('clear')
    expect(props.onSearch).toHaveBeenLastCalledWith('')
    expect(page.get('option', 'City').cl).toContain('varo-active-true')
    page.search('city')
    page.tap('result', 'B / City')
    expect(page.get('input').p?.value).toBe('')
    expect(props.onDraftChange).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ value: ['0', ''] }))
    expect(props.onChange).not.toHaveBeenCalled()
    page.tap('confirm')
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith(['0', ''])
    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ labels: ['B', 'City'] }))
  })

  it('retries only the current failure, loads a searched branch once and reuses it in search', async () => {
    const error = new Error('offline')
    const task = pending()
    const loadChildren = vi.fn<Loader>().mockImplementationOnce(async ({ path }) => { path.pop(); throw error }).mockReturnValue(task.promise)
    const props = { options: branches, loadChildren, onLoadError: vi.fn(), onConfirm: vi.fn() }
    const page = panel(<VCascader {...props} visible searchable loadingText="Loading" errorText="Offline" retryText="Try again" />)
    page.search('b')
    expect(loadChildren).not.toHaveBeenCalled()
    await act(async () => { page.tap('result', 'B') })
    expect(text(page.get('error'))).toBe('Offline')
    expect(props.onLoadError).toHaveBeenCalledExactlyOnceWith({ error, level: 1, option: branches[1], path: ['0'] })
    const retry = page.get('retry', 'Try again')
    page.dispatch(retry)
    page.dispatch(retry)
    expect(text(page.get('loading'))).toBe('Loading')
    page.tap('confirm')
    expect(props.onConfirm).not.toHaveBeenCalled()
    await act(async () => { task.resolve([child]) })
    page.tap('tab', 'B')
    page.tap('option', 'B')
    page.search('City')
    page.tap('result', 'B / City')
    page.tap('confirm')
    expect(loadChildren).toHaveBeenCalledTimes(2)
    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ value: ['0', ''] }))
    expect(branches[1]).not.toHaveProperty('children')
  })

  it('hydrates an untouched controlled path through root and child loads, never confirming an incomplete prefix', async () => {
    const task = pending()
    const loadChildren = vi.fn<Loader>().mockReturnValueOnce(task.promise).mockResolvedValueOnce([child])
    const props = { visible: true, loadChildren, onConfirm: vi.fn(), onDraftChange: vi.fn() }
    const page = panel(<VCascader {...props} options={[]} value={[0, 'missing']} />)
    page.root.render(<VCascader {...props} options={[]} value={['0', '']} />)
    page.tap('confirm')
    await act(async () => { task.resolve(branches) })
    expect(loadChildren.mock.calls).toEqual([[{ level: 0, path: [] }], [{ level: 1, option: branches[1], path: ['0'] }]])
    expect(page.get('option', 'City').cl).toContain('varo-active-true')
    const confirm = page.get('confirm')
    page.root.render(<VCascader {...props} value={['0', '']} options={[{ label: 'New', value: '0' }]} />)
    page.dispatch(confirm)
    page.tap('confirm')
    expect(props.onConfirm).not.toHaveBeenCalled()
    expect(props.onDraftChange).not.toHaveBeenCalled()
  })

  it('ignores obsolete successes and failures after switching branches and replacing the same parent', async () => {
    const first = pending()
    const second = pending()
    const loadChildren = vi.fn<Loader>().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const props = { visible: true, options: branches, loadChildren, onLoadError: vi.fn(), onConfirm: vi.fn() }
    const page = panel(<VCascader {...props} />)
    page.tap('option', 'A')
    page.tap('tab', 'A')
    page.tap('option', 'B')
    await act(async () => { first.reject(new Error('old branch')) })
    expect(page.parts('loading')).toHaveLength(1)
    const options = [{ ...branches[1], children: [{ ...child, label: 'Replacement' }] }]
    page.root.render(<VCascader {...props} options={options} />)
    await act(async () => { second.resolve([child]) })
    expect(page.parts('option').map(text)).toEqual(['Replacement'])
    expect(props.onLoadError).not.toHaveBeenCalled()
    page.tap('option', 'Replacement')
    const stale = page.get('confirm')
    page.root.render(<VCascader {...props} options={[{ label: 'Parent only', value: '0' }]} />)
    page.dispatch(stale)
    page.tap('confirm')
    expect(props.onConfirm).not.toHaveBeenCalled()
  })

  it('does not promote a declared branch to a leaf or poll on an empty response', async () => {
    const props = { visible: true, options: branches, loadChildren: vi.fn<Loader>().mockResolvedValue([]), onConfirm: vi.fn() }
    const page = panel(<VCascader {...props} />)
    await act(async () => { page.tap('option', 'A') })
    expect(page.parts('empty')).toHaveLength(1)
    page.tap('tab', 'A')
    page.tap('option', 'A')
    page.tap('confirm')
    expect(props.loadChildren).toHaveBeenCalledOnce()
    expect(props.onConfirm).not.toHaveBeenCalled()
  })

  it('retires requests on loader replacement, locking, closing and unmounting', async () => {
    const tasks = [pending(), pending(), pending(), pending()]
    const loadChildren = vi.fn<Loader>().mockReturnValueOnce(tasks[1].promise).mockReturnValueOnce(tasks[2].promise).mockReturnValueOnce(tasks[3].promise)
    const props = { visible: true, options: branches, value: [0], loadChildren, onLoadError: vi.fn() }
    const page = panel(<VCascader {...props} loadChildren={() => tasks[0].promise} />)
    page.root.render(<VCascader {...props} />)
    page.root.render(<VCascader {...props} disabled />)
    page.root.render(<VCascader {...props} />)
    page.root.render(<VCascader {...props} visible={false} />)
    page.root.render(<VCascader {...props} />)
    expect(loadChildren).toHaveBeenCalledTimes(3)
    await act(async () => { tasks[0].resolve([child]); tasks[1].reject(new Error('locked')); tasks[2].resolve([child]) })
    expect(page.parts('loading')).toHaveLength(1)
    page.root.render(null)
    await act(async () => { tasks[3].reject(new Error('unmounted')) })
    expect(props.onLoadError).not.toHaveBeenCalled()
  })
})
