// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ComponentProps } from 'react'
import type { GridColumn, GridIntent, GridRecord } from '../src/components/blocks/data-grid-actions'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { DataGrid } from '../src/components/blocks/data-grid'

const count = { id: 'private-count', label: '数量', editable: true }
const note = { id: 'private-note', label: '备注', editable: true }
const owner = { id: 'private-owner', label: '负责人', disabled: true }
const columns = [count, note, owner]
const row = {
  id: 'private-one',
  primary: '水壶',
  group: '装备',
  detail: '装半壶温水',
  canEdit: true,
  cells: { [count.id]: '3 件', [note.id]: '隐藏备注', [owner.id]: '小林' },
}
const other = { ...row, id: 'private-two', primary: '面包', group: '食品', detail: '全麦面包', cells: { [count.id]: '2 件' } }
const draft = { rowId: row.id, values: { ...row.cells, [count.id]: '4 件', [note.id]: '新备注' } }
type Changes = Partial<ComponentProps<typeof DataGrid>>

function text(node: SerializedHostNode): string { return node.v ?? node.cn?.map(text).join('') ?? '' }
function depth(node: SerializedHostNode): number { return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0 }
function nodes(block: SerializedHostNode) {
  const all = [block]
  for (const node of all) { if (node.cn) { all.push(...node.cn) } }
  return all
}
function stockInput(container: SerializedHostNode) { return nodes(container).find(node => node.nn === 'input')! }

function grid() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const onIntent = vi.fn<(intent: GridIntent) => void>()
  function snapshot() {
    const block = root.getSnapshot().cn[0].cn![0]
    const all = nodes(block)
    const parts = (name: string) => all.filter(node => node.cl?.split(' ').includes(`varo-data-grid__${name}`))
    const part = (name: string) => parts(name)[0]
    return {
      block,
      parts,
      part,
      buttons: all.filter(node => node.nn === 'button'),
      inputs: all.filter(node => node.nn === 'input'),
      fields: parts('field').map(stockInput),
      filter: parts('filter').map(stockInput)[0],
    }
  }
  function render(changes: Changes = {}) {
    root.render(
      <View onTap={parent}>
        <DataGrid
          records={[row]}
          columns={columns}
          columnIds={[owner.id, count.id]}
          expandedIds={[]}
          query=""
          grouped={false}
          page={2}
          pageSize={3}
          total={7}
          onIntent={onIntent}
          {...changes}
        />
      </View>,
    )
    return snapshot()
  }
  function tap(...targets: SerializedHostNode[]) {
    for (const { sid } of targets) { root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid } }, detail: {} }) }
  }
  function input({ sid }: SerializedHostNode, value: string) {
    root.dispatchEvent({ type: 'input', currentTarget: { dataset: { sid } }, detail: { value } })
  }
  return { render, snapshot, tap, input, onIntent, parent }
}

it('projects only visible cells in definition order and waits for owner decisions on every list control', () => {
  const { render, snapshot, tap, input, onIntent, parent } = grid()
  const toJSON = vi.fn(() => 'unrelated service data')
  const entry = { ...row, toJSON, internal: 'unrelated service data' }
  const page = render({ records: [entry, other] })
  expect(page.block.cl?.split(' ')).toContain('varo-data-grid')
  expect(depth(page.block)).toBeLessThanOrEqual(4)
  expect(page.parts('column').map(text)).toEqual(columns.map(column => expect.stringContaining(column.label)))
  expect(page.parts('cell').map(text)).toEqual(['3 件', '小林', '2 件', '未提供'].map(value => expect.stringContaining(value)))
  expect(JSON.stringify(page.block)).not.toMatch(/private-|隐藏备注|装半壶温水|全麦面包|unrelated service data/)
  const [shown, hidden, locked] = page.parts('column')
  expect(locked.p?.disabled).toBe(true)
  input(page.filter, '')
  input(page.filter, '水')
  tap(page.part('group').cn![0], hidden, shown, locked, page.part('expand'), page.part('edit'), page.part('prev'), page.part('next'))
  expect(onIntent.mock.calls).toEqual([
    [{ action: 'filter', query: '水' }],
    [{ action: 'group', grouped: true }],
    [{ action: 'columns', ids: [owner.id, count.id, note.id] }],
    [{ action: 'columns', ids: [owner.id] }],
    [{ action: 'expand', id: row.id, expanded: true }],
    [{ action: 'edit', id: row.id }],
    [{ action: 'page', page: 1 }],
    [{ action: 'page', page: 3 }],
  ])
  const pending = snapshot()
  expect(pending.filter.p?.value).toBe('')
  expect(pending.parts('cell').map(text)).toEqual(page.parts('cell').map(text))
  expect(text(pending.part('page'))).toContain('2')
  for (const name of ['section', 'detail', 'field']) { expect(pending.parts(name)).toHaveLength(0) }
  expect(render({ records: [entry, other], query: '水' }).filter.sid).toBe(page.filter.sid)
  expect(toJSON).not.toHaveBeenCalled()
  expect(parent).not.toHaveBeenCalled()
})

it('groups just the supplied page in first-seen order, retaining primary labels with no visible columns', () => {
  const { render, tap, onIntent } = grid()
  const last = { ...row, id: 'private-three', primary: '帐篷', detail: '双人帐篷' }
  const page = render({ records: [row, other, last], grouped: true, query: '由上层筛选', columnIds: [], expandedIds: [last.id] })
  expect(page.parts('section').map(text)).toEqual([expect.stringContaining(row.group), expect.stringContaining(other.group)])
  expect(page.parts('primary').map(text)).toEqual([row.primary, last.primary, other.primary])
  expect(page.parts('cell')).toHaveLength(0)
  expect(page.parts('detail').map(text)).toEqual([expect.stringContaining(last.detail)])
  expect(JSON.stringify(page.block)).not.toMatch(/private-|装半壶温水|全麦面包|隐藏备注|小林/)
  tap(page.parts('expand')[1], page.part('group'))
  expect(onIntent.mock.calls).toEqual([[{ action: 'expand', id: last.id, expanded: false }], [{ action: 'group', grouped: false }]])
})

it('keeps stock inputs stable while typing, but saves only a fresh copy of the latest accepted draft', () => {
  const { render, snapshot, input, tap, onIntent } = grid()
  const clean = render({ draft: { rowId: row.id, values: row.cells } })
  expect(clean.part('save').p?.disabled).toBe(true)
  tap(clean.part('save'))
  const page = render({ draft, fieldErrors: { [note.id]: '请核对备注' }, error: '尚未提交' })
  expect(depth(page.block)).toBeLessThanOrEqual(4)
  expect(text(page.block)).toContain('尚未提交')
  expect(text(page.parts('field')[1])).toContain('请核对备注')
  expect(page.fields.map(field => field.p?.value)).toEqual(['4 件', '新备注'])
  expect(JSON.stringify(page.block)).not.toMatch(/private-|隐藏备注|装半壶温水/)
  input(page.filter, '禁止筛选')
  tap(page.part('group'), page.part('prev'), page.part('next'), ...page.parts('edit'))
  input(page.fields[1], '新备注')
  input(page.fields[1], '新备注二')
  expect(snapshot().fields[1].p?.value).toBe('新备注')
  const edited = render({ draft: { ...draft, values: { ...draft.values, [note.id]: '新备注二' } } })
  expect(edited.fields[1].sid).toBe(page.fields[1].sid)
  expect(edited.fields[1].p?.value).toBe('新备注二')
  tap(page.part('save'))
  const restored = render({ draft })
  tap(page.part('save'), edited.part('save'), restored.part('save').cn![0], restored.part('cancel'))
  expect(onIntent.mock.calls).toEqual([
    [{ action: 'field', id: row.id, fieldId: note.id, value: '新备注二' }],
    [{ action: 'save', id: row.id, values: draft.values }],
    [{ action: 'cancel', id: row.id }],
  ])
  const saved = onIntent.mock.calls[1][0]
  if (saved.action !== 'save') { throw new Error('Expected save') }
  expect(saved.values).not.toBe(draft.values)
  expect(snapshot().fields[1].p?.value).toBe('新备注')
})

it('rechecks live values and explicit row and field grants before the next render', () => {
  const { render, input, tap, onIntent } = grid()
  const record: GridRecord = { ...row }
  const column: GridColumn = { ...note }
  const values = { ...draft.values }
  const props = { records: [record], columns: [count, column, owner], draft: { ...draft, values } }
  const page = render(props)
  values[count.id] = '5 件'
  tap(page.part('save'))
  values[count.id] = draft.values[count.id]
  // @ts-expect-error Truthy wire flags must not confer edit rights.
  column.editable = 'true'
  input(page.fields[1], '无权修改')
  tap(page.part('save'))
  const denied = render(props)
  expect(denied.fields.map(field => field.p?.value)).toEqual(['4 件'])
  expect(denied.part('save').p?.disabled).toBe(true)
  column.editable = true
  const current = render(props)
  // @ts-expect-error Only an explicit boolean grant allows editing.
  record.canEdit = 'false'
  input(current.fields[0], '6 件')
  tap(current.part('save'))
  tap(...render({ records: [record] }).parts('edit'))
  expect(onIntent).not.toHaveBeenCalled()
})

it.each([
  { columns: [count, { ...note, disabled: true }, owner], locked: true },
  { columns: [count, { ...note, editable: false }, owner], locked: false },
  { columns: [count, owner], locked: false },
])('rejects dirty fields after a grant change without reviving old inputs or saves: %#', ({ columns, locked }) => {
  const { render, tap, input, onIntent } = grid()
  const before = render({ draft })
  const denied = render({ draft, columns })
  expect(denied.part('save').p?.disabled).toBe(true)
  expect(denied.fields[0].p?.value).toBe('4 件')
  if (locked) {
    expect(denied.fields[1].p?.disabled).toBe(true)
    input(denied.fields[1], '锁定')
  }
  else { expect(denied.fields).toHaveLength(1) }
  tap(before.part('save'), denied.part('save'), denied.part('cancel'))
  const restored = render({ draft })
  input(before.fields[1], '过期')
  tap(before.part('save'), denied.part('save'), restored.part('save'))
  expect(onIntent.mock.calls).toEqual([[{ action: 'cancel', id: row.id }], [{ action: 'save', id: row.id, values: draft.values }]])
})

it.each([
  { busy: true },
  { loading: true },
  { disabled: true },
  { records: [{ ...row, busy: true }] },
  { records: [{ ...row, disabled: true }] },
])('keeps collapse and cancel available under lock, retiring queued edits across unlock: %o', (lock) => {
  const { render, input, tap, onIntent } = grid()
  const editing = { draft, expandedIds: [row.id] }
  const before = render(editing)
  const locked = render({ ...editing, ...lock })
  expect(text(locked.block)).toContain(row.detail)
  expect(locked.fields[0].p?.disabled).toBe(true)
  input(locked.fields[0], '5 件')
  tap(locked.part('save'), locked.part('expand'), locked.part('cancel'))
  const now = render(editing)
  input(before.fields[0], '过期')
  input(locked.fields[0], '锁定')
  tap(before.part('save'), locked.part('save'))
  input(now.fields[0], '6 件')
  expect(onIntent.mock.calls).toEqual([
    [{ action: 'expand', id: row.id, expanded: false }],
    [{ action: 'cancel', id: row.id }],
    [{ action: 'field', id: row.id, fieldId: count.id, value: '6 件' }],
  ])
})

it.each([
  { ...row, primary: '新物品' },
  { ...row, id: other.id },
  { ...row, cells: { ...row.cells, [count.id]: '7 件' } },
])('never retargets delayed row actions or editor input after replacement: %#', (replacement) => {
  const { render, tap, input, onIntent } = grid()
  const first = render()
  const next = render({ records: [replacement] })
  tap(first.part('edit'), first.part('expand'))
  render()
  tap(first.part('edit'), next.part('expand'))
  const records = replacement.id === row.id ? [row] : [row, replacement]
  const editing = render({ records, draft })
  const changed = render({ records: replacement.id === row.id ? [replacement] : records, draft: { ...draft, rowId: replacement.id } })
  input(editing.fields[0], '过期')
  tap(editing.part('save'))
  if (replacement.id !== row.id) { tap(editing.part('cancel')) }
  const current = render({ records, draft })
  input(changed.fields[0], '替换')
  tap(editing.part('save'), changed.part('save'), current.part('cancel'))
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'cancel', id: row.id })
})

it.each([{ disabled: true }, { busy: true }, { loading: true }, { onIntent: undefined }])('locks list controls without restoring queued events: %o', (lock) => {
  const { render, tap, input, onIntent } = grid()
  const before = render()
  const locked = render(lock)
  for (const control of [...locked.buttons, locked.filter]) { expect(control.p?.disabled).toBe(true) }
  tap(...locked.buttons)
  const restored = render()
  input(before.filter, '过期')
  input(locked.filter, '锁定')
  tap(...before.buttons, ...locked.buttons, restored.part('next'))
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'page', page: 3 })
})

it('only shows empty after loading and retains cancel for a draft missing from the page', () => {
  const { render, tap, onIntent } = grid()
  const inactive = render({ onIntent: undefined, expandedIds: [row.id], draft })
  for (const control of [...inactive.buttons, ...inactive.inputs]) { expect(control.p?.disabled).toBe(true) }
  const empty = { records: [], page: 1, total: 0 }
  expect(render({ ...empty, loading: true }).parts('empty')).toHaveLength(0)
  const page = render(empty)
  expect(page.parts('empty')).toHaveLength(1)
  tap(page.part('prev'), page.part('next'))
  const missing = render({ ...empty, draft })
  tap(...missing.parts('save'), missing.part('cancel'))
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'cancel', id: row.id })
})

it.each([
  { pageSize: 0 },
  { pageSize: 51 },
  { page: 0 },
  { page: 4 },
  { page: 3, records: [row, other] },
  { columns: [] },
  { columns: [...columns, count] },
  { columnIds: [note.id, note.id] },
  { columnIds: ['unknown'] },
  { columns: [...columns, { ...note, id: ' ' }] },
  { records: [{ ...row, id: ' ' }] },
  { records: [row, row] },
  { records: [{ ...row, primary: ' ' }] },
  { grouped: true, records: [{ ...row, group: '' }] },
])('rejects invalid configuration without rows or controls other than retained draft cancellation: %o', (change) => {
  const { render, tap, onIntent } = grid()
  const before = render()
  const invalid = render(change)
  expect(invalid.parts('configuration-error').map(text)).toEqual([expect.stringContaining('Grid configuration rejected')])
  expect(invalid.parts('row')).toHaveLength(0)
  expect(invalid.buttons).toHaveLength(0)
  expect(invalid.inputs).toHaveLength(0)
  tap(...before.buttons)
  const retained = render({ ...change, draft })
  expect(retained.buttons).toEqual([retained.part('cancel')])
  expect(retained.inputs).toHaveLength(0)
  expect(JSON.stringify(retained.block)).not.toMatch(/private-|水壶|新备注/)
  tap(retained.part('cancel'))
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'cancel', id: row.id })
})

it('accepts eight columns and fifty rows without truncation and rejects either overflow', () => {
  const { render, tap, onIntent } = grid()
  const columns = Array.from({ length: 8 }, (_, i) => ({ id: `private-col-${i}`, label: `列 ${i}` }))
  const records = Array.from({ length: 50 }, (_, i) => ({ ...row, id: `private-row-${i}`, primary: `物品 ${i}` }))
  const props = { page: 1, total: 51, pageSize: 50, columns, columnIds: [], records }
  const full = render(props)
  expect(full.parts('column')).toHaveLength(8)
  expect(full.parts('primary').map(text)).toEqual(records.map(record => record.primary))
  tap(full.parts('expand')[49])
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'expand', id: records[49].id, expanded: true })
  expect(render({ ...props, columns: [...columns, count] }).parts('configuration-error')).toHaveLength(1)
  expect(render({ ...props, records: [...records, row] }).parts('configuration-error')).toHaveLength(1)
})
