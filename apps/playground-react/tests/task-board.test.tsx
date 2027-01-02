// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ComponentProps } from 'react'
import type { BoardCard, BoardColumn, BoardIntent } from '../src/components/blocks/task-board-actions'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { TaskBoard } from '../src/components/blocks/task-board'

const draft = { id: 'private-draft', label: '待打包' }
const review = { id: 'private-review', label: '待核对' }
const ready = { id: 'private-ready', label: '已备齐' }
const paused = { id: 'private-paused', label: '暂缓', disabled: true }
const columns = [draft, review, ready, paused]
const task = {
  id: 'private-flask',
  title: '水壶',
  detail: '装半壶温水',
  columnId: draft.id,
  allowedDestinationIds: [paused.id, draft.id, review.id],
  canApprove: true,
} satisfies BoardCard
type Changes = Partial<ComponentProps<typeof TaskBoard>>

function text(node: SerializedHostNode): string { return node.v ?? node.cn?.map(text).join('') ?? '' }
function depth(node: SerializedHostNode): number { return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0 }

function board() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const onIntent = vi.fn<(intent: BoardIntent) => void>()
  function snapshot() {
    const block = root.getSnapshot().cn[0].cn![0]
    const nodes = [block]
    for (const node of nodes) { if (node.cn) { nodes.push(...node.cn) } }
    const parts = (name: string) => nodes.filter(node => node.cl?.split(' ').includes(`varo-task-board__${name}`))
    return {
      block,
      parts,
      buttons: nodes.filter(node => node.nn === 'button'),
      select: parts('select'),
      move: parts('move'),
      approve: parts('approve'),
    }
  }
  function render(changes: Changes = {}) {
    root.render(<View onTap={parent}><TaskBoard columns={columns} cards={[task]} onIntent={onIntent} {...changes} /></View>)
    return snapshot()
  }
  function tap(...targets: SerializedHostNode[]) {
    for (const { sid } of targets) { root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid } }, detail: {} }) }
  }
  return { render, snapshot, tap, onIntent, parent }
}

it('requests only granted actions in column order and waits for the owner to move or select a card', () => {
  const { render, snapshot, tap, onIntent, parent } = board()
  const other = { id: 'private-map', title: '地图', detail: '离线版', columnId: ready.id, allowedDestinationIds: [] }
  const page = render({ cards: [other, task], selectedId: other.id, error: '请重新核对' })
  expect(depth(page.block)).toBeLessThanOrEqual(4)
  expect(text(page.block)).toContain('请重新核对')
  expect(page.parts('column').map(text)).toEqual(columns.map(column => expect.stringContaining(column.label)))
  expect(page.parts('card').map(text)).toEqual([expect.stringContaining(task.title), expect.stringContaining(other.title)])
  expect(page.parts('empty')).toHaveLength(2)
  expect(page.parts('detail').map(text)).toEqual([expect.stringContaining(other.detail)])
  const serialized = JSON.stringify(page.block)
  expect(serialized).not.toContain('private-')
  expect(serialized).not.toContain(task.detail)
  expect(page.select).toHaveLength(2)
  expect(page.select[1].p?.disabled).toBe(true)
  expect(page.approve).toHaveLength(1)
  expect(page.move.map(text)).toEqual([expect.stringContaining(review.label), expect.stringContaining(paused.label)])
  expect(page.move[1].p?.disabled).toBe(true)
  tap(page.parts('card')[0], page.select[1], page.select[0].cn![0], page.approve[0], ...page.move)
  expect(onIntent.mock.calls).toEqual([
    [{ action: 'select', id: task.id }],
    [{ action: 'approve', id: task.id, columnId: draft.id }],
    [{ action: 'move', id: task.id, fromColumnId: draft.id, toColumnId: review.id }],
  ])
  const unchanged = snapshot()
  expect(unchanged.parts('detail').map(text)).toEqual([expect.stringContaining(other.detail)])
  expect(text(unchanged.move[0])).toContain(review.label)
  const accepted = render({ cards: [other, { ...task, columnId: review.id }], selectedId: task.id })
  expect(accepted.parts('detail').map(text)).toEqual([expect.stringContaining(task.detail)])
  expect(JSON.stringify(accepted.block)).not.toContain(other.detail)
  expect(accepted.select[0].p?.disabled).toBe(true)
  expect(text(accepted.move[0])).toContain(draft.label)
  tap(accepted.select[0], accepted.parts('detail')[0])
  expect(onIntent).toHaveBeenCalledTimes(3)
  expect(parent).not.toHaveBeenCalled()
})

it.each([
  ['loading', { loading: true }],
  ['busy', { busy: true }],
  ['disabled', { disabled: true }],
  ['no handler', { onIntent: undefined }],
  ['busy card', { cards: [{ ...task, busy: true }] }],
  ['disabled card', { cards: [{ ...task, disabled: true }] }],
  ['disabled source', { columns: [{ ...draft, disabled: true }, review, ready, paused] }],
] satisfies [string, Changes][])('keeps the card readable under %s without reviving queued taps on unlock', (_, change) => {
  const { render, tap, onIntent, parent } = board()
  const before = render()
  const locked = render(change)
  expect(text(locked.block)).toContain(task.title)
  expect(locked.parts('empty')).toHaveLength('loading' in change ? 0 : 3)
  expect(locked.buttons).toHaveLength(4)
  for (const button of locked.buttons) { expect(button.p?.disabled).toBe(true) }
  tap(...before.buttons, ...locked.buttons)
  const restored = render()
  tap(...before.buttons, ...locked.buttons)
  expect(onIntent).not.toHaveBeenCalled()
  expect(parent).not.toHaveBeenCalled()
  tap(restored.select[0])
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'select', id: task.id })
})

it.each([
  ['select', { selectedId: task.id }],
  ['approve', { cards: [{ ...task, canApprove: false }] }],
  ['approve', { cards: [{ ...task, columnId: ready.id }] }],
  ['move', { cards: [{ ...task, columnId: ready.id }] }],
  ['move', { cards: [{ ...task, allowedDestinationIds: [ready.id] }] }],
  ['approve', { cards: [{ ...task, title: '替换后的物品' }] }],
  ['move', { columns: [draft, { ...review, label: '替换后的目标' }, ready, paused] }],
  ['move', { columns: [draft, { ...review, disabled: true }, ready, paused] }],
] satisfies ['select' | 'approve' | 'move', Changes][])('never retargets a delayed %s tap across a change and restoration: %o', (action, change) => {
  const { render, tap, onIntent, parent } = board()
  const [old] = render()[action]
  const during = render(change)[action]
  tap(old, old.cn![0])
  const [current] = render()[action]
  tap(old, ...during)
  expect(onIntent).not.toHaveBeenCalled()
  expect(parent).not.toHaveBeenCalled()
  tap(current)
  expect(onIntent).toHaveBeenCalledTimes(1)
})

it('rechecks grants, source and destination at dispatch before the owner renders again', () => {
  const { render, tap, onIntent, parent } = board()
  const card: BoardCard = { ...task, allowedDestinationIds: [review.id] }
  const destination: BoardColumn = { ...review }
  const page = render({ cards: [card], columns: [draft, destination, ready] })
  card.allowedDestinationIds.pop()
  tap(page.move[0])
  card.allowedDestinationIds.push(review.id)
  destination.disabled = true
  tap(page.move[0])
  destination.disabled = false
  card.columnId = ready.id
  tap(page.move[0], page.approve[0])
  card.columnId = draft.id
  card.canApprove = false
  tap(page.approve[0])
  // @ts-expect-error A truthy wire value is not an explicit boolean grant.
  card.canApprove = 'true'
  tap(page.approve[0])
  const denied = render({ cards: [card] })
  expect(denied.approve).toHaveLength(0)
  expect(onIntent).not.toHaveBeenCalled()
  tap(denied.select[0], denied.move[0])
  expect(onIntent.mock.calls).toEqual([
    [{ action: 'select', id: task.id }],
    [{ action: 'move', id: task.id, fromColumnId: draft.id, toColumnId: review.id }],
  ])
  expect(parent).not.toHaveBeenCalled()
})

const sparseDestinations: string[] = []
sparseDestinations.length = 1
const malformed: BoardCard = {
  ...task,
  // @ts-expect-error A string also has includes(), but it is not a list of destination IDs.
  allowedDestinationIds: review.id,
}
it.each([
  { columns: [], cards: [] },
  { columns: [...columns, draft] },
  { columns: [...columns, { id: ' ', label: '无效' }] },
  { cards: [task, task] },
  { cards: [{ ...task, id: ' ' }] },
  { cards: [{ ...task, title: ' ' }] },
  { cards: [{ ...task, columnId: 'private-missing' }] },
  { cards: [{ ...task, allowedDestinationIds: ['private-missing'] }] },
  { cards: [malformed] },
  { cards: [{ ...task, allowedDestinationIds: sparseDestinations }] },
])('rejects invalid configuration without exposing cards or retaining controls: %o', (change) => {
  const { render, tap, onIntent } = board()
  const before = render({ selectedId: task.id })
  const invalid = render({ selectedId: task.id, ...change })
  expect(invalid.parts('configuration-error').map(text)).toEqual([expect.stringContaining('Board configuration rejected')])
  expect(invalid.parts('card')).toHaveLength(0)
  expect(invalid.buttons).toHaveLength(0)
  expect(JSON.stringify(invalid.block)).not.toContain(task.detail)
  tap(...before.buttons)
  expect(onIntent).not.toHaveBeenCalled()
})

it('allows six empty lanes or fifty actionable cards in one lane but rejects either overflow', () => {
  const { render, tap, onIntent } = board()
  const lanes = Array.from({ length: 6 }, (_, i) => ({ id: `private-lane-${i}`, label: `分组 ${i}` }))
  expect(render({ columns: lanes, cards: [] }).parts('empty')).toHaveLength(6)
  const tooMany = render({ columns: [...lanes, draft], cards: [] })
  expect(tooMany.parts('configuration-error').map(text)).toEqual([expect.stringContaining('1–6')])
  const cards = Array.from({ length: 50 }, (_, i) => ({ ...task, id: `private-${i}`, allowedDestinationIds: [], canApprove: false }))
  const full = render({ columns: [draft], cards })
  expect(full.select).toHaveLength(50)
  expect(full.parts('detail')).toHaveLength(0)
  expect(JSON.stringify(full.block)).not.toContain(task.detail)
  tap(full.select[49])
  const overflow = render({ columns: [draft], cards: [...cards, { ...cards[0], id: 'private-extra' }] })
  expect(overflow.parts('configuration-error').map(text)).toEqual([expect.stringContaining('at most 50')])
  expect(overflow.buttons).toHaveLength(0)
  tap(full.select[0])
  expect(onIntent).toHaveBeenCalledExactlyOnceWith({ action: 'select', id: cards[49].id })
})
