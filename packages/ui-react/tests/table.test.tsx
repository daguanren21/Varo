// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { VTableColumn, VTableSort } from '../src'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VTable } from '../src'
import { mount } from './host'

interface Item {
  id: number | string
  name: string
  stock?: number
}

const data: readonly Item[] = Object.freeze([
  { id: 1, name: 'Tent', stock: 10 },
  { id: '1', name: 'Map', stock: 2 },
  { id: 2, name: 'Rope' },
  { id: 3, name: 'Stove', stock: 2 },
])
const stock: VTableColumn<Item> = {
  key: 'stock',
  title: 'Stock',
  sorter: true,
  render: (row, index) => `${index}:${row.name}`,
}
const table = { data, columns: [stock], rowKey: (row: Item) => row.id }

function text(node: SerializedHostNode): string {
  return node.v ?? node.cn?.map(text).join('') ?? ''
}

function depth(node: SerializedHostNode): number {
  return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0
}

function mountTable(element: ReactNode) {
  const page = mount(element)
  function part(name: string, node = page.nodes()[0]): SerializedHostNode[] {
    const classes = node.cl?.split(' ')
    if (name === 'row' && classes?.includes('varo-table__header')) { return [] }
    if (classes?.includes(`varo-table__${name}`)) { return [node] }
    return node.cn?.flatMap(child => part(name, child)) ?? []
  }
  return { ...page, part, rows: () => part('row').map(text) }
}

describe('WeChat React table', () => {
  it('sorts numbers stably, keeps missing values last both ways and restores source order with fresh render indices', () => {
    const changes: (VTableSort | null)[] = []
    const { nodes, part, dispatch, rows } = mountTable(
      <VTable
        {...table}
        onSortChange={(next) => {
          changes.push(next && { ...next })
          if (next) { next.order = 'desc' }
        }}
      />,
    )
    expect(nodes()[0].nn).toBe('view')
    expect(depth(nodes()[0])).toBeLessThanOrEqual(4)
    const sort = () => dispatch(part('sort')[0])
    sort()
    expect(rows()).toEqual(['0:Map', '1:Stove', '2:Tent', '3:Rope'])
    sort()
    expect(rows()).toEqual(['0:Tent', '1:Map', '2:Stove', '3:Rope'])
    sort()
    expect(rows()).toEqual(['0:Tent', '1:Map', '2:Rope', '3:Stove'])
    expect(changes).toEqual([{ key: 'stock', order: 'asc' }, { key: 'stock', order: 'desc' }, null])
  })

  it('uses whole rows for a custom comparator and leaves remote ordering and refreshed records to the owner', () => {
    const change = vi.fn()
    const columns: readonly VTableColumn<Item>[] = [
      { key: 'name', title: 'Name', sorter: (a, b) => a.name.length - b.name.length },
      { ...stock, sorter: 'remote' },
    ]
    const { root, part, dispatch, rows } = mountTable(
      <VTable {...table} columns={columns} defaultSort={{ key: 'name', order: 'asc' }} onSortChange={change} />,
    )
    const names = () => part('row').map(row => text(part('cell', row)[0]))
    expect(names()).toEqual(['Map', 'Tent', 'Rope', 'Stove'])
    dispatch(part('sort')[1])
    expect(change).toHaveBeenCalledExactlyOnceWith({ key: 'stock', order: 'asc' })
    expect(names()).toEqual(['Tent', 'Map', 'Rope', 'Stove'])
    const updated = [data[1], { ...data[0], name: 'Shelter' }]
    root.render(<VTable {...table} columns={[columns[1]]} data={updated} onSortChange={change} />)
    dispatch(part('sort')[0])
    expect(change).toHaveBeenLastCalledWith({ key: 'stock', order: 'desc' })
    expect(rows()).toEqual(['0:Map', '1:Shelter'])
  })

  it('treats null sort and empty selection as controlled refusals, then follows the owner', () => {
    const sort = vi.fn()
    const select = vi.fn()
    const asc: VTableSort = { key: 'name', order: 'asc' }
    const render = (value: VTableSort | null, keys: readonly Item['id'][]) => (
      <VTable
        {...table}
        columns={[{ key: 'name', title: 'Name', sorter: true }]}
        sort={value}
        defaultSort={asc}
        onSortChange={sort}
        selectable
        selectedKeys={keys}
        defaultSelectedKeys={[1]}
        onSelectionChange={select}
      />
    )
    const { root, part, dispatch } = mountTable(render(null, []))
    const [tent, map, rope, stove] = part('check')
    dispatch(part('sort')[0])
    dispatch(part('sort')[0])
    dispatch(tent)
    dispatch(tent)
    expect(sort.mock.calls).toEqual([[asc], [asc]])
    expect(select.mock.calls).toEqual([[[1]], [[1]]])
    expect(part('check')[0].cl).toContain('varo-state-unchecked')
    root.render(render(asc, ['1']))
    expect(part('check').map(node => node.sid)).toEqual([map.sid, rope.sid, stove.sid, tent.sid])
    expect(part('check')[0].cl).toContain('varo-state-checked')
    dispatch(part('sort')[0])
    expect(sort).toHaveBeenLastCalledWith({ key: 'name', order: 'desc' })
  })

  it('routes retained taps by typed ID after sorting, isolates callback edits and retires removed rows', () => {
    const changes: Item['id'][][] = []
    const select = (keys: Item['id'][]) => {
      changes.push(keys.slice())
      keys.length = 0
    }
    const { root, part, dispatch } = mountTable(<VTable {...table} selectable onSelectionChange={select} />)
    const [number, string] = part('check')
    dispatch(part('sort')[0])
    dispatch(number)
    expect(part('check')[2].cl).toContain('varo-state-checked')
    expect(part('check')[0].cl).toContain('varo-state-unchecked')
    dispatch(string)
    root.render(<VTable {...table} data={data.slice(1)} selectable onSelectionChange={select} />)
    dispatch(number)
    dispatch(string)
    expect(changes).toEqual([[1], [1, '1'], [1]])
  })

  it('ignores delayed select-all taps after paging or changing the eligible rows', () => {
    const change = vi.fn()
    const render = (page: readonly Item[], locked?: Item['id']) => (
      <VTable {...table} data={page} selectable isRowDisabled={row => row.id === locked} onSelectionChange={change} />
    )
    const { root, part, dispatch } = mountTable(render(data.slice(0, 2)))
    const previousPage = part('all')[0]
    root.render(render(data.slice(2)))
    const both = part('all')[0]
    dispatch(previousPage)
    root.render(render(data.slice(2), 2))
    dispatch(both.cn![0])
    expect(change).not.toHaveBeenCalled()
    dispatch(part('all')[0])
    expect(change).toHaveBeenCalledExactlyOnceWith([3])
  })

  it('keeps equal numbers stable and missing values last when numbers and strings share a column', () => {
    const values = ['1', 2, NaN, '10', 1, null, 2, undefined]
    const { part, dispatch, rows } = mountTable(
      <VTable
        data={values.map((value, id) => ({ value, id }))}
        rowKey={row => row.id}
        columns={[{ key: 'value', title: 'Value', sorter: true, render: row => row.id }]}
      />,
    )
    dispatch(part('sort')[0])
    expect(rows()).toEqual(['4', '1', '6', '0', '3', '2', '5', '7'])
    dispatch(part('sort')[0])
    expect(rows()).toEqual(['3', '0', '1', '6', '4', '2', '5', '7'])
  })

  it('toggles only eligible rows in displayed order and preserves off-page and locked selections', () => {
    const change = vi.fn()
    const { part, dispatch } = mountTable(
      <VTable
        {...table}
        data={[...data, { id: 4, name: 'Locked' }]}
        selectable
        defaultSort={{ key: 'stock', order: 'asc' }}
        defaultSelectedKeys={['away', 2, '1']}
        isRowDisabled={row => row.id === 2 || row.id === 4}
        onSelectionChange={change}
      />,
    )
    const all = () => part('all')[0]
    expect(all().cl).toContain('varo-state-indeterminate')
    dispatch(part('check')[3])
    dispatch(part('check')[4])
    dispatch(all())
    expect(all().cl).toContain('varo-state-checked')
    dispatch(all())
    expect(all().cl).toContain('varo-state-unchecked')
    expect(change.mock.calls).toEqual([[['away', 2, '1', 3, 1]], [['away', 2]]])
  })

  it('does not show an empty footer for conditional content or treat a zero summary as absent', () => {
    const { root, part } = mountTable(<VTable {...table} summary={false} />)
    expect(part('summary')).toEqual([])
    root.render(<VTable {...table} summary={0} />)
    expect(text(part('summary')[0])).toBe('0')
  })

  it('blocks disabled and pending actions, replaces the body while loading and shows a headerless empty scroll area', () => {
    const change = vi.fn()
    const props = { ...table, selectable: true, summary: 'Total', onSortChange: change, onSelectionChange: change }
    const { root, nodes, part, dispatch } = mountTable(<VTable {...props} />)
    expect(text(part('summary')[0])).toBe('Total')
    root.render(<VTable {...props} disabled />)
    const check = part('check')[0]
    dispatch(part('sort')[0])
    dispatch(part('all')[0])
    dispatch(check)
    root.render(<VTable {...props} loading loadingText="Updating" />)
    dispatch(part('sort')[0])
    dispatch(part('all')[0])
    dispatch(check)
    expect(change).not.toHaveBeenCalled()
    expect(text(part('loading')[0])).toBe('Updating')
    expect(part('row')).toEqual([])
    expect(part('summary')).toEqual([])
    root.render(<VTable {...table} data={[]} emptyText="No stock" showHeader={false} scrollX={480} />)
    expect(nodes()[0]).toMatchObject({ nn: 'varo-scroll-view', p: { value: { scrollX: true } } })
    expect(part('header')).toEqual([])
    expect(text(part('empty')[0])).toBe('No stock')
  })

  it.each([
    ['duplicate row IDs', <VTable {...table} data={[data[0], data[0]]} />],
    ['an empty row ID', <VTable {...table} data={[data[0]]} rowKey={() => ''} />],
    ['a non-finite row ID', <VTable {...table} data={[data[0]]} rowKey={() => Infinity} />],
    ['duplicate column keys', <VTable {...table} columns={[stock, stock]} />],
    ['an empty column key', <VTable data={[{ '': 0 }]} rowKey={() => 0} columns={[{ key: '', title: 'Empty' }]} />],
    ['a zero column width', <VTable {...table} columns={[{ ...stock, width: 0 }]} />],
    ['a non-finite column width', <VTable {...table} columns={[{ ...stock, width: NaN }]} />],
    ['a negative scroll width', <VTable {...table} scrollX={-1} />],
  ])('rejects %s', (_, element) => {
    expect(() => act(() => { mount(element) })).toThrow()
  })
})
