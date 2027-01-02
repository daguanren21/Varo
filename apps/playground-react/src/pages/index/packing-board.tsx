import type { BoardColumn, BoardIntent, TaskBoardProps } from '../../components/blocks/task-board-actions'
import { VButton, VNavbar, VPagination } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useMemo, useState } from 'react'
import { TaskBoard } from '../../components/blocks/task-board'
import { boardIntentAllowed } from '../../components/blocks/task-board-actions'

interface PackingBoardProps {
  items: readonly string[]
  packed: readonly string[]
  pageSize: number
  onBack: () => void
  onApply: (packed: string[]) => void
}

const columns: BoardColumn[] = [
  { id: 'todo', label: '待打包' },
  { id: 'review', label: '待核对' },
  { id: 'packed', label: '已备齐' },
]
const instructions = {
  todo: '收好物品后，移至待核对。',
  review: '核对无误后点批准，或移回待打包。',
  packed: '应用后此项会被勾选。需要重新整理时可移回待打包。',
}
type Stage = keyof typeof instructions

export function PackingBoard({ items, packed, pageSize, onBack, onApply }: PackingBoardProps) {
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState('')
  // Store only departures from the checklist, not a second copy of all its rows.
  const [changes, setChanges] = useState(() => new Map<string, Stage>())
  const initial = useMemo(() => new Set(packed), [packed])
  const original = (id: string) => initial.has(id) ? 'packed' : 'todo'
  const stage = (id: string) => changes.get(id) ?? original(id)
  const pageCount = Math.ceil(items.length / pageSize)
  const start = (page - 1) * pageSize
  const board: TaskBoardProps = {
    columns,
    selectedId,
    cards: items.slice(start, start + pageSize).map((id) => {
      const columnId = stage(id)
      return {
        id,
        title: id,
        columnId,
        detail: instructions[columnId],
        canApprove: columnId === 'review',
        allowedDestinationIds: columnId === 'todo' ? ['review'] : ['todo'],
      }
    }),
  }
  let ready = initial.size
  let pending = 0
  for (const [id, next] of changes) {
    if (initial.has(id)) { ready-- }
    if (next === 'review') { pending++ }
    if (next === 'packed') { ready++ }
  }
  const canApply = !pending && changes.size > 0

  function decide(intent: BoardIntent) {
    if (!boardIntentAllowed(board, intent)) { return }
    const { id } = intent
    if (intent.action === 'select') { setSelectedId(id); return }
    const next = intent.action === 'approve' ? 'packed' : intent.toColumnId
    if (next !== 'todo' && next !== 'review' && next !== 'packed') { return }
    const updated = new Map(changes)
    if (next === original(id)) { updated.delete(id) }
    else { updated.set(id, next) }
    setChanges(updated)
  }

  return (
    <>
      <VNavbar title="打包看板" leftArrow leftText="返回" onClickLeft={onBack} />
      <View className="trip-board">
        <Text className="trip-board__summary">{`已备齐 ${ready}/${items.length} 件 · 待核对 ${pending} 件`}</Text>
        <Text className="trip-board__hint">移至待核对后点批准。应用只更新勾选，返回会丢弃本次修改。</Text>
        {pageCount > 1 && (
          <VPagination
            key={page}
            value={page}
            pageCount={pageCount}
            mode="simple"
            onChange={(value) => { setPage(value); setSelectedId('') }}
          />
        )}
        <TaskBoard {...board} title="" onIntent={decide} />
        {pending > 0 && <Text className="trip-board__hint">请先批准所有待核对物品，或将它们移回待打包。</Text>}
        <VButton
          key={`${ready}:${pending}:${canApply}`}
          className="trip-board__apply"
          block
          disabled={!canApply}
          onClick={() => { if (canApply) { onApply(items.filter(id => stage(id) === 'packed')) } }}
        >
          应用到清单
        </VButton>
      </View>
    </>
  )
}
