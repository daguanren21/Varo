import type { DataGridProps, GridColumn, GridDraft, GridIntent, GridRecord } from '../../components/blocks/data-grid-actions'
import { VNavbar } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useMemo, useState } from 'react'
import { DataGrid } from '../../components/blocks/data-grid'
import { gridIntentAllowed } from '../../components/blocks/data-grid-actions'

interface ItemGridProps {
  items: readonly string[]
  packed: readonly string[]
  pageSize: number
  onBack: () => void
  onRename: (index: number, name: string) => string | undefined
}

const columns: GridColumn[] = [
  { id: 'name', label: '名称', editable: true },
  { id: 'status', label: '状态' },
]

export function ItemGrid({ items, packed, pageSize, onBack, onRename }: ItemGridProps) {
  const [query, setQuery] = useState('')
  const [grouped, setGrouped] = useState(false)
  const [page, setPage] = useState(1)
  const [columnIds, setColumnIds] = useState(['name', 'status'])
  const [expandedIds, setExpandedIds] = useState<string[]>([])
  const [draft, setDraft] = useState<GridDraft | null>(null)
  const [error, setError] = useState<string>()
  const ready = useMemo(() => new Set(packed), [packed])
  // The source list is append-only apart from renames. Never address a row by its filtered position or its editable name.
  const matches = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) { return }
    const indices: number[] = []
    items.forEach((name, index) => { if (name.toLowerCase().includes(term)) { indices.push(index) } })
    return indices
  }, [query, items])
  const total = matches?.length ?? items.length
  const current = Math.min(page, Math.max(1, Math.ceil(total / pageSize)))
  const records = useMemo(() => {
    const rows: GridRecord[] = []
    const start = (current - 1) * pageSize
    const end = Math.min(start + pageSize, total)
    for (let position = start; position < end; position++) {
      const index = matches?.[position] ?? position
      const name = items[index]
      const status = ready.has(name) ? '已备齐' : '未备齐'
      rows.push({
        id: String(index),
        primary: `第 ${index + 1} 件`,
        cells: { name, status },
        group: status,
        canEdit: true,
        detail: `${name} · ${status}。改名会保留勾选状态和清单顺序。`,
      })
    }
    return rows
  }, [items, matches, ready, current, pageSize, total])
  const grid: DataGridProps = {
    records,
    columns,
    columnIds,
    expandedIds,
    query,
    grouped,
    page: current,
    total,
    pageSize,
    draft,
    fieldErrors: error ? { name: error } : undefined,
  }

  function decide(intent: GridIntent) {
    if (!gridIntentAllowed(grid, intent)) { return }
    switch (intent.action) {
      case 'filter': setQuery(intent.query); setPage(1); return
      case 'group': setGrouped(intent.grouped); setPage(1); return
      case 'page': setPage(intent.page); return
      case 'columns': setColumnIds(intent.ids); return
      case 'expand':
        setExpandedIds(ids => intent.expanded ? [...ids, intent.id] : ids.filter(id => id !== intent.id))
        return
      case 'edit':
        setDraft({ rowId: intent.id, values: { name: items[Number(intent.id)] } })
        return
      case 'field':
        setDraft({ rowId: intent.id, values: { name: intent.value } })
        setError(undefined)
        return
      case 'cancel':
        setDraft(null)
        setError(undefined)
        return
      case 'save': {
        const message = onRename(Number(intent.id), intent.values.name.trim())
        setError(message)
        if (!message) { setDraft(null) }
      }
    }
  }

  return (
    <>
      <VNavbar title="物品明细" leftArrow leftText="返回" onClickLeft={onBack} />
      <View className="trip-grid">
        <Text className="trip-note">按名称筛选或按备齐状态分组。改名后，回到清单点「保存清单」写入本机。</Text>
        <DataGrid {...grid} title="" onIntent={decide} />
      </View>
    </>
  )
}
