// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { PeopleManagerProps } from '../src/components/blocks/people-manager'
import type { ManagedPerson, PeopleIntent } from '../src/components/blocks/people-manager-actions'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { act } from 'react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { PeopleManager } from '../src/components/blocks/people-manager'
import { canRequestPerson } from '../src/components/blocks/people-manager-actions'

const person: ManagedPerson = {
  id: 'private:one',
  name: '小林',
  detail: '仅在授权详情中显示',
  role: 'read',
  roleLabel: '仅查看',
  status: 'pending',
  statusLabel: '待确认',
  roleChoices: [{ label: '仅查看', value: 'read' }, { label: '可整理', value: 'edit' }, { label: '管理者', value: 'owner', disabled: true }],
  statusChoices: [{ label: '协作中', value: 'active' }, { label: '暂停', value: 'paused' }],
  canDetail: true,
  canApprove: true,
  canRemove: true,
}
const filters = [{ id: 'all', label: '全部' }, { id: 'pending', label: '待确认' }, { id: 'locked', label: '归档', disabled: true }]

function text(node: SerializedHostNode): string { return node.v ?? node.cn?.map(text).join('') ?? '' }
function depth(node: SerializedHostNode): number { return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0 }

function manager() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const onIntent = vi.fn<(request: PeopleIntent) => void>()
  function render(props: Partial<PeopleManagerProps> = {}) {
    root.render(
      <View onTap={parent}>
        <PeopleManager people={[person]} filters={filters} filter="all" detailId={person.id} onIntent={onIntent} hasMore {...props} />
      </View>,
    )
  }
  function show(props: Partial<PeopleManagerProps> = {}) {
    render(props)
    const panel = root.getSnapshot().cn[0].cn![0]
    const all = [panel]
    for (const node of all) { if (node.cn) { all.push(...node.cn) } }
    const find = (name: string) => all.find(node => node.cl?.split(' ').includes(`varo-${name}`))!
    const part = (name: string) => find(`people-manager__${name}`)
    return {
      panel,
      details: find('contact-card__detail'),
      close: part('close'),
      approve: part('approve'),
      remove: part('remove'),
      more: part('more'),
      filters: part('filters')?.cn ?? [],
      roles: part('roles')?.cn ?? [],
      statuses: part('statuses')?.cn ?? [],
    }
  }
  function tap(...nodes: SerializedHostNode[]) {
    for (const node of nodes) { root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid: node.sid } }, detail: {} }) }
  }
  return { show, render, parent, onIntent, tap }
}

it('emits only allowed decisions, preserves controlled content and fits the stock native template', () => {
  const { show, onIntent, parent, tap } = manager()
  const list = show({ detailId: '' })
  expect(JSON.stringify(list.panel)).not.toContain(person.detail)
  expect(depth(list.panel)).toBeLessThanOrEqual(4)
  tap(list.filters[0], list.filters[2], list.filters[1].cn![0], list.more, list.details.cn![0])
  expect(onIntent.mock.calls).toEqual([[{ action: 'filter', id: 'pending' }], [{ action: 'more' }], [{ action: 'detail', id: person.id }]])
  const detail = show({ error: '无法刷新', people: [{ ...person, error: '待核对' }] })
  expect(text(detail.panel)).toMatch(/无法刷新.*小林.*待核对.*仅在授权详情中显示/s)
  expect(depth(detail.panel)).toBeLessThanOrEqual(4)
  expect(JSON.stringify(detail.panel)).not.toContain('private:')
  tap(list.details, detail.roles[0], detail.roles[2], detail.roles[1], detail.statuses[1], detail.approve.cn![0], detail.remove, detail.close)
  expect(onIntent.mock.calls.slice(3)).toEqual([
    [{ action: 'role', id: person.id, value: 'edit' }],
    [{ action: 'status', id: person.id, value: 'paused' }],
    [{ action: 'approve', id: person.id }],
    [{ action: 'remove', id: person.id }],
    [{ action: 'close' }],
  ])
  expect(detail.roles[0].cl).toContain('varo-active-true')
  expect(parent).not.toHaveBeenCalled()
})

it.each([{ loading: true }, { disabled: true }, { people: [{ ...person, busy: true }] }, { people: [{ ...person, disabled: true }] }])(
  'keeps details and close available but retires old mutation targets on lock and restoration: %#',
  (lock) => {
    const { show, onIntent, tap } = manager()
    const before = show()
    const locked = show(lock)
    expect(text(locked.panel)).toContain(person.detail)
    tap(before.approve, before.remove, locked.approve, locked.remove, ...locked.roles, ...locked.statuses, locked.close)
    const now = show()
    tap(before.approve, before.remove, locked.remove, now.approve)
    expect(onIntent.mock.calls).toEqual([[{ action: 'close' }], [{ action: 'approve', id: person.id }]])
  },
)

it('blocks global navigation during loading without locking filters for a busy row', () => {
  const { show, onIntent, tap } = manager()
  const first = show()
  const locked = show({ loading: true })
  tap(locked.more, ...locked.filters)
  const active = show({ people: [{ ...person, busy: true }] })
  tap(first.more, locked.more, active.filters[1], active.more)
  expect(onIntent.mock.calls).toEqual([[{ action: 'filter', id: 'pending' }], [{ action: 'more' }]])
  expect(show({ hasMore: false }).more).toBeUndefined()
})

it('never renders withdrawn details or treats malformed flags as grants, including in the shared action policy', () => {
  const { show, onIntent, tap } = manager()
  const before = show()
  // @ts-expect-error Simulate truthy non-boolean grants from an untyped data source.
  const invalid: ManagedPerson = { ...person, canDetail: 'false', canRemove: 'true', canApprove: 1 }
  for (const action of ['detail', 'approve', 'remove'] as const) {
    expect(canRequestPerson(invalid, { action, id: person.id })).toBe(false)
  }
  for (const people of [[invalid], [], [{ ...person, canDetail: false }]]) {
    const denied = show({ people })
    expect(JSON.stringify(denied.panel)).not.toContain(person.detail)
    expect(denied.approve).toBeUndefined()
    expect(denied.remove).toBeUndefined()
    tap(before.approve, before.remove, denied.close)
  }
  const visible = show({ people: [{ ...invalid, canDetail: true }] })
  expect(visible.approve).toBeUndefined()
  expect(visible.remove).toBeUndefined()
  const restored = show()
  tap(before.approve, before.remove, restored.remove)
  expect(onIntent.mock.calls).toEqual([[{ action: 'close' }], [{ action: 'close' }], [{ action: 'close' }], [{ action: 'remove', id: person.id }]])
})

it('never interprets a late close as pagination when an opaque missing ID matches the next page key', () => {
  const { show, tap, onIntent } = manager()
  const missing = show({ detailId: JSON.stringify(['all', false, person.id]), hasMore: false })
  const list = show({ detailId: '' })
  tap(missing.close, missing.close.cn![0], list.more)
  expect(onIntent.mock.calls).toEqual([[{ action: 'more' }]])
})

it('does not expose extra service fields, read hidden details, or truncate application pages', () => {
  const { show, tap, onIntent } = manager()
  const leaked = 'not a display field'
  const readDetail = vi.fn(() => leaked)
  const rows = Array.from({ length: 21 }, (_, i) => ({
    ...person,
    id: `row:${i}`,
    name: `姓名${i}`,
    canDetail: i !== 1,
    get detail() { return readDetail() },
  }))
  const previous = show({ people: rows, detailId: rows[1].id })
  expect(text(previous.panel)).toContain('姓名20')
  expect(readDetail).not.toHaveBeenCalled()
  const annotated = { ...person.roleChoices[0], description: leaked }
  const next = show({ people: [{ ...person, roleChoices: [annotated] }] })
  expect(JSON.stringify(next.panel)).not.toContain(leaked)
  tap(previous.details, previous.more, next.more)
  expect(onIntent.mock.calls).toEqual([[{ action: 'more' }]])
})

it('does not forward stale events after a role offer or record is replaced under the same ID', () => {
  const { show, onIntent, tap } = manager()
  const toJSON = vi.fn(() => 'same')
  const entry = { ...person, toJSON }
  const original = show({ people: [entry] })
  entry.canRemove = false
  tap(original.remove)
  const next = show({ people: [{ ...entry, roleChoices: [{ value: 'edit', label: '新角色' }] }] })
  tap(original.roles[1], original.approve)
  const latest = show({ people: [{ ...entry, canRemove: true, name: '新成员' }] })
  tap(next.approve, next.roles[0], latest.approve)
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'approve', id: person.id })
  expect(toJSON).not.toHaveBeenCalled()
})

it.each([{ people: [person, person] }, { filters: [filters[0], filters[0]] }])('rejects duplicate identities: %#', (props) => {
  const { render } = manager()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  onTestFinished(() => { vi.unstubAllGlobals() })
  expect(() => act(() => render(props))).toThrow(/unique/)
})
