// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ComponentProps } from 'react'
import type { OperationAction, OperationChoice, OperationRecord, OperationsIntent } from '../src/components/blocks/mobile-operations-actions'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { MobileOperations } from '../src/components/blocks/mobile-operations'

const all = { id: '', label: '全部' }
const pending = { id: 'private-pending', label: '待核对' }
const files = { id: 'private-files', label: '文件' }
const frozen = { id: 'private-frozen', label: '已冻结', disabled: true }
const filters = { search: '上层筛选', status: pending.id, category: files.id }
const field = { id: 'private-owner', label: '负责人', value: '小林' }
const repair = { id: 'private-repair', kind: 'mutate', label: '补充分类', allowed: true } satisfies OperationAction
const item = {
  id: 'private-list',
  revision: 91827364,
  title: '装箱单',
  summary: '共三件',
  status: pending.id,
  statusLabel: pending.label,
  category: files.id,
  detail: '按箱号排序',
  fields: [field],
  actions: [repair],
  canView: true,
} satisfies OperationRecord
const other = {
  ...item,
  id: 'private-map',
  revision: 0,
  title: '地图',
  summary: '纸质版',
  detail: '未选详情',
  fields: [{ ...field, label: '未选字段', value: '未选值' }],
  actions: [{ ...repair, label: '未选操作', reason: '未选原因' }],
}
const selected = { selectedId: item.id }
const select = { type: 'select', id: item.id, revision: item.revision } satisfies OperationsIntent
const remedy = { type: 'action', id: item.id, revision: item.revision, actionId: repair.id, kind: repair.kind } satisfies OperationsIntent
type Changes = Partial<ComponentProps<typeof MobileOperations>>

function text(node: SerializedHostNode): string { return node.v ?? node.cn?.map(text).join('') ?? '' }
function depth(node: SerializedHostNode): number { return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0 }
function nodes(block: SerializedHostNode) {
  const all = [block]
  for (const node of all) { if (node.cn) { all.push(...node.cn) } }
  return all
}

function operations() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const onIntent = vi.fn<(intent: OperationsIntent) => void>()
  function snapshot() {
    const block = root.getSnapshot().cn[0].cn![0]
    const all = nodes(block)
    const parts = (name: string) => all.filter(node => node.cl?.split(' ').includes(`varo-mobile-operations__${name}`))
    const part = (name: string) => parts(name)[0]
    const search = () => nodes(part('search')).find(node => node.nn === 'input')!
    return { block, parts, part, search, controls: all.filter(node => node.nn === 'button' || node.nn === 'input') }
  }
  function render(changes: Changes = {}) {
    root.render(
      <View onTap={parent}>
        <MobileOperations
          items={[item, other]}
          statuses={[all, pending, frozen]}
          categories={[files, frozen, all]}
          filters={filters}
          page={2}
          pageSize={3}
          total={7}
          selectedId=""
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

it('projects the supplied page and waits for the owner to accept search, choices, paging and selection', () => {
  const { render, snapshot, tap, input, onIntent, parent } = operations()
  const page = render()
  expect(page.block.cl?.split(' ')).toContain('varo-mobile-operations')
  expect(depth(page.block)).toBeLessThanOrEqual(4)
  expect(page.parts('row').map(text)).toEqual([item, other].map(row => expect.stringContaining(row.title)))
  expect(text(page.part('row'))).toContain(item.summary)
  expect(text(page.part('row'))).toContain(item.statusLabel)
  expect(JSON.stringify(page.block)).not.toMatch(/private-|91827364|未选|按箱号排序|负责人|小林|补充分类/)
  expect(page.parts('detail')).toHaveLength(0)
  expect(page.parts('close')).toHaveLength(0)
  const [anyStatus, currentStatus, lockedStatus] = page.parts('status')
  const [currentCategory, lockedCategory, anyCategory] = page.parts('category')
  for (const choice of [currentStatus, currentCategory, lockedStatus, lockedCategory]) { expect(choice.p?.disabled).toBe(true) }
  const search = page.search()
  input(search, filters.search)
  input(search, '新搜索')
  tap(currentStatus, lockedStatus, currentCategory, lockedCategory, anyStatus.cn![0], anyCategory, page.part('prev'), page.part('next'), page.part('select'))
  expect(onIntent.mock.calls).toEqual([
    [{ type: 'filter', filters: { ...filters, search: '新搜索' } }],
    [{ type: 'filter', filters: { ...filters, status: '' } }],
    [{ type: 'filter', filters: { ...filters, category: '' } }],
    [{ type: 'page', page: 1 }],
    [{ type: 'page', page: 3 }],
    [select],
  ])
  const unchanged = snapshot()
  expect(unchanged.search().p?.value).toBe(filters.search)
  expect(text(unchanged.part('page'))).toContain('2')
  expect(unchanged.parts('detail')).toHaveLength(0)
  onIntent.mockClear()
  const accepted = render({ filters: { search: '新搜索', status: '', category: '' } })
  expect(accepted.search().sid).toBe(search.sid)
  expect(accepted.search().p?.value).toBe('新搜索')
  input(search, '新搜索词')
  tap(accepted.parts('status')[1], accepted.part('category'))
  expect(onIntent.mock.calls).toEqual([
    [{ type: 'filter', filters: { search: '新搜索词', status: '', category: '' } }],
    [{ type: 'filter', filters: { search: '新搜索', status: pending.id, category: '' } }],
    [{ type: 'filter', filters: { search: '新搜索', status: '', category: files.id } }],
  ])
  expect(parent).not.toHaveBeenCalled()
})

it('exposes only selected display data and emits typed remedies and host requests despite a record error', () => {
  const { render, snapshot, tap, onIntent, parent } = operations()
  const toJSON = vi.fn(() => 'service-only')
  const grants = [
    repair,
    { id: 'private-open', kind: 'open', label: '预览', allowed: true },
    { id: 'private-save', kind: 'download', label: '下载', allowed: true },
    { id: 'private-remove', kind: 'remove', label: '删除', allowed: false, reason: '需管理员批准' },
    { id: 'private-approve', kind: 'approve', label: '批准', allowed: true, completed: true },
    { id: 'private-reject', kind: 'reject', label: '退回', allowed: true, disabled: true },
  ] satisfies OperationAction[]
  const record = { ...item, error: '缺少分类', internal: 'service-only', toJSON, actions: grants.map(grant => ({ ...grant, url: 'service-only' })) }
  const page = render({ items: [record, other], ...selected })
  expect(depth(page.block)).toBeLessThanOrEqual(4)
  expect(text(page.block)).toContain(record.error)
  expect(page.parts('detail').map(text)).toEqual([expect.stringContaining(item.detail)])
  expect(text(page.part('field'))).toContain(field.label)
  expect(text(page.part('field'))).toContain(field.value)
  expect(page.parts('action').map(text)).toEqual(grants.map(grant => expect.stringContaining(grant.label)))
  expect(text(page.part('reason'))).toContain('需管理员批准')
  expect(JSON.stringify(page.block)).not.toMatch(/private-|91827364|未选|service-only/)
  expect(toJSON).not.toHaveBeenCalled()
  const actions = page.parts('action')
  for (const control of [page.part('select'), ...actions.slice(3)]) { expect(control.p?.disabled).toBe(true) }
  tap(page.part('select'), actions[0].cn![0], ...actions.slice(1), page.parts('select')[1], page.part('close'))
  expect(onIntent.mock.calls).toEqual([
    [remedy],
    [{ ...remedy, actionId: 'private-open', kind: 'open' }],
    [{ ...remedy, actionId: 'private-save', kind: 'download' }],
    [{ type: 'select', id: other.id, revision: 0 }],
    [{ type: 'close' }],
  ])
  expect(text(snapshot().part('detail'))).toContain(item.detail)
  const switched = render({ selectedId: other.id })
  expect(text(switched.part('detail'))).toContain(other.detail)
  onIntent.mockClear()
  tap(page.part('close'), switched.part('close'))
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ type: 'close' })
  expect(JSON.stringify(switched.block)).not.toMatch(/private-|91827364|按箱号排序|负责人|小林|补充分类/)
  expect(parent).not.toHaveBeenCalled()
})

it.each([{ loading: true }, { busy: true }, { disabled: true }, { error: '读取失败' }, { onIntent: undefined }])(
  'keeps evidence readable under %o and retires queued events across unlock',
  (lock) => {
    const { render, tap, input, onIntent } = operations()
    const before = render(selected)
    const locked = render({ ...selected, ...lock })
    expect(text(locked.block)).toContain(item.summary)
    expect(text(locked.part('detail'))).toContain(item.detail)
    if ('error' in lock) { expect(text(locked.block)).toContain(lock.error) }
    const inactive = 'onIntent' in lock
    for (const control of locked.controls) {
      if (inactive || control !== locked.part('close')) { expect(control.p?.disabled).toBe(true) }
    }
    input(locked.search(), '锁定')
    tap(locked.part('next'), locked.parts('select')[1], locked.part('action'), locked.part('close'))
    const restored = render(selected)
    for (const stale of [before, locked]) {
      input(stale.search(), '过期')
      tap(stale.part('next'), stale.part('status'), stale.parts('select')[1], stale.part('action'))
    }
    tap(restored.part('action'))
    expect(onIntent.mock.calls).toEqual(inactive ? [[remedy]] : [[{ type: 'close' }], [remedy]])
  },
)

it.each([{ busy: true }, { disabled: true }])('blocks selection and actions on a locked record but permits close: %o', (state) => {
  const { render, tap, onIntent } = operations()
  const items = [{ ...item, ...state }]
  const list = render({ items })
  expect(list.part('select').p?.disabled).toBe(true)
  tap(list.part('select'))
  const page = render({ items, ...selected })
  expect(page.part('action').p?.disabled).toBe(true)
  tap(page.part('action'), page.part('close'))
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ type: 'close' })
})

const malformed: OperationRecord = {
  ...item,
  // @ts-expect-error Truthy wire values are not view grants.
  canView: 'true',
}
it.each([{ items: [other] }, { items: [{ ...item, canView: false }] }, { items: [malformed] }])(
  'does not expose a missing or inaccessible selection and keeps its exit available: %#',
  ({ items }) => {
    const { render, tap, onIntent } = operations()
    const before = render(selected)
    const page = render({ items, ...selected })
    expect(page.parts('unavailable')).toHaveLength(1)
    for (const name of ['field', 'action', 'reason']) { expect(page.parts(name)).toHaveLength(0) }
    expect(JSON.stringify(page.block)).not.toMatch(/private-|91827364|未选|按箱号排序|负责人|小林|补充分类/)
    tap(before.part('action'), page.part('close'))
    if (items[0].id === item.id) { tap(render({ items }).part('select')) }
    expect(onIntent).toHaveBeenCalledExactlyOnceWith({ type: 'close' })
  },
)

it.each([
  { ...item, revision: item.revision + 1 },
  { ...item, id: other.id },
  { ...item, canView: false },
])('does not retarget delayed selection across replacement and restoration: %#', (replacement) => {
  const { render, tap, onIntent } = operations()
  const old = render().part('select')
  const changed = render({ items: [replacement] }).part('select')
  tap(old)
  const current = render().part('select')
  tap(old, changed)
  expect(onIntent).not.toHaveBeenCalled()
  tap(current)
  expect(onIntent).toHaveBeenCalledExactlyOnceWith(select)
})

it.each([
  { ...item, revision: item.revision + 1 },
  { ...item, id: other.id },
  { ...item, canView: false },
  { ...item, actions: [] },
  { ...item, actions: [{ ...repair, id: 'private-replaced' }] },
  { ...item, actions: [{ ...repair, kind: 'remove' }] },
  { ...item, actions: [{ ...repair, allowed: false }] },
  { ...item, actions: [{ ...repair, completed: true }] },
] satisfies OperationRecord[])('retires queued actions across target or permission changes and restoration: %#', (replacement) => {
  const { render, tap, onIntent } = operations()
  const old = render(selected).part('action')
  const changed = render({ selectedId: replacement.id, items: [replacement] })
  tap(old, old.cn![0])
  const current = render(selected)
  tap(old, ...changed.parts('action'))
  expect(onIntent).not.toHaveBeenCalled()
  tap(current.part('action'))
  expect(onIntent).toHaveBeenCalledExactlyOnceWith(remedy)
})

it('rechecks live choices, record identity, revision and boolean grants before re-render', () => {
  const { render, tap, onIntent } = operations()
  const choice: OperationChoice = { ...all }
  const action: OperationAction = { ...repair }
  const record: OperationRecord = { ...item, actions: [action] }
  const props = { items: [record], statuses: [choice, pending], categories: [files, all] }
  const list = render(props)
  choice.disabled = true
  props.categories.pop()
  record.revision++
  tap(list.part('status'), list.parts('category')[1], list.part('select'))
  record.revision = item.revision
  record.id = other.id
  tap(list.part('select'))
  record.id = item.id
  record.canView = false
  tap(list.part('select'))
  record.canView = true
  const page = render({ items: [record], ...selected })
  const button = page.part('action')
  record.revision++
  tap(button)
  record.revision = item.revision
  record.canView = false
  tap(button)
  record.canView = true
  action.id = 'private-different'
  tap(button)
  action.id = repair.id
  action.kind = 'remove'
  tap(button)
  action.kind = repair.kind
  action.allowed = false
  tap(button)
  // @ts-expect-error A service string must not enable an action.
  action.allowed = 'true'
  tap(button)
  const denied = render({ items: [record], ...selected })
  expect(denied.part('action').p?.disabled).toBe(true)
  tap(denied.part('action'))
  expect(onIntent).not.toHaveBeenCalled()
})

it('shows empty only after loading and honors the first, last and fifty-row page boundaries', () => {
  const { render, tap, onIntent } = operations()
  const empty = { items: [], total: 0, page: 1 }
  expect(render({ ...empty, loading: true }).parts('empty')).toHaveLength(0)
  const page = render(empty)
  expect(page.parts('empty')).toHaveLength(1)
  tap(page.part('prev'), page.part('next'))
  const items = Array.from({ length: 50 }, (_, i) => ({ ...item, id: `private-${i}`, title: `清单 ${i}` }))
  const full = render({ items, total: 51, pageSize: 50, page: 1 })
  expect(full.parts('row')).toHaveLength(50)
  tap(full.part('prev'), full.parts('select')[49], full.part('next'))
  const last = render({ items: [other], total: 21, pageSize: undefined, page: 2 })
  tap(last.part('next'), last.part('prev'))
  expect(onIntent.mock.calls).toEqual([
    [{ ...select, id: items[49].id }],
    [{ type: 'page', page: 2 }],
    [{ type: 'page', page: 1 }],
  ])
})

it.each([
  { pageSize: 0 },
  { pageSize: 51, page: 1 },
  { pageSize: 1 },
  { pageSize: 2.5 },
  { page: 0 },
  { page: 4 },
  { page: 3 },
  { page: 1.5 },
  { total: -1 },
  { total: 7.5 },
  { items: [item, item] },
  { items: [{ ...item, id: '' }] },
  { items: [{ ...item, revision: -1 }] },
  { items: [{ ...item, revision: 1.5 }] },
  { items: [{ ...item, id: '  ' }] },
  { items: [{ ...item, revision: Number.MAX_SAFE_INTEGER + 1 }] },
  { items: [{ ...item, actions: [repair, repair] }] },
  { items: [{ ...item, actions: [{ ...repair, id: '' }] }] },
  { items: [{ ...item, fields: [field, field] }] },
  { items: [{ ...item, fields: [{ ...field, id: '' }] }] },
])('rejects invalid pages without truncation or disclosure and retains close: %#', (change) => {
  const { render, tap, onIntent } = operations()
  const before = render(selected)
  const invalid = render({ ...selected, ...change })
  expect(invalid.parts('configuration-error')).toHaveLength(1)
  expect(invalid.parts('row')).toHaveLength(0)
  expect(invalid.parts('action')).toHaveLength(0)
  expect(invalid.parts('unavailable')).toHaveLength(1)
  expect(JSON.stringify(invalid.block)).not.toMatch(/private-|91827364|装箱单|按箱号排序|负责人|小林|补充分类/)
  for (const control of invalid.controls) {
    if (control !== invalid.part('close')) { expect(control.p?.disabled).toBe(true) }
  }
  tap(before.part('next'), before.part('action'), invalid.part('close'))
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ type: 'close' })
})
