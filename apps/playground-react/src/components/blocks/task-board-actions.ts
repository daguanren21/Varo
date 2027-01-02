// Generated from registry/blocks/task-board/task-board-actions.ts; edit the Registry source.
export interface BoardColumn { id: string, label: string, disabled?: boolean }
export interface BoardCard {
  id: string
  title: string
  detail?: string
  columnId: string
  allowedDestinationIds: string[]
  canApprove?: boolean
  disabled?: boolean
  busy?: boolean
}
export interface TaskBoardProps {
  columns: BoardColumn[]
  cards: BoardCard[]
  selectedId?: string
  title?: string
  loading?: boolean
  busy?: boolean
  disabled?: boolean
  error?: string
}
export type BoardIntent
  = | { action: 'select', id: string }
    | { action: 'move', id: string, fromColumnId: string, toColumnId: string }
    | { action: 'approve', id: string, columnId: string }

export function boardConfigurationError(columns: BoardColumn[], cards: BoardCard[]): string {
  if (!Array.isArray(columns) || !Array.isArray(cards) || !columns.length || columns.length > 6 || cards.length > 50) {
    return 'Board configuration rejected: supply 1–6 columns and at most 50 cards.'
  }
  const columnIds = new Set<string>()
  for (const column of columns) {
    if (!nonBlank(column?.id) || columnIds.has(column.id) || !nonBlank(column.label)) {
      return 'Board configuration rejected: columns need unique IDs and labels.'
    }
    columnIds.add(column.id)
  }
  const cardIds = new Set<string>()
  const invalidCard = 'Board configuration rejected: cards need unique IDs, titles and known column grants.'
  for (const card of cards) {
    if (!nonBlank(card?.id) || cardIds.has(card.id) || !nonBlank(card.title) || !columnIds.has(card.columnId)
      || !Array.isArray(card.allowedDestinationIds)) {
      return invalidCard
    }
    for (const id of card.allowedDestinationIds) {
      if (!columnIds.has(id)) { return invalidCard }
    }
    cardIds.add(card.id)
  }
  return ''
}

function nonBlank(value: unknown): boolean {
  return typeof value === 'string' && !!value.trim()
}

function activeCard(props: TaskBoardProps, id: string) {
  if (props.loading || props.busy || props.disabled) { return }
  const card = props.cards.find(item => item.id === id)
  if (!card || card.disabled || card.busy) { return }
  if (props.columns.some(column => column.id === card.columnId && !column.disabled)) { return card }
}

function allowedDestination(card: BoardCard, column: BoardColumn): boolean {
  return !column.disabled && card.columnId !== column.id && Array.isArray(card.allowedDestinationIds)
    && card.allowedDestinationIds.includes(column.id)
}

export function canActOnCard(props: TaskBoardProps, id: string): boolean {
  return !!activeCard(props, id)
}

export function canMoveCard(props: TaskBoardProps, id: string, destination: string): boolean {
  const card = activeCard(props, id)
  return !!card && props.columns.some(column => column.id === destination && allowedDestination(card, column))
}

export function boardIntentAllowed(props: TaskBoardProps, intent: BoardIntent): boolean {
  if (boardConfigurationError(props.columns, props.cards)) { return false }
  const card = activeCard(props, intent.id)
  if (!card) { return false }
  switch (intent.action) {
    case 'select': return card.id !== props.selectedId
    case 'approve': return intent.columnId === card.columnId && card.canApprove === true
    case 'move': return intent.fromColumnId === card.columnId
      && props.columns.some(column => column.id === intent.toColumnId && allowedDestination(card, column))
    default: return false
  }
}

export interface BoardRow {
  id: string
  title: string
  columnId: string
  busy: boolean
  selected: boolean
  selectLabel: string
  approveLabel: string
  locked: boolean
  approvalLocked: boolean
  destinations: { id: string, label: string, text: string, locked: boolean }[]
}

// Precompute the button labels and permissions for the SFC renderers. Detail stays out of the row payload.
export function boardLanes(props: TaskBoardProps) {
  return props.columns.map(column => ({
    id: column.id,
    label: column.label,
    cards: props.cards.filter(card => card.columnId === column.id).map((card): BoardRow => {
      const locked = !canActOnCard(props, card.id)
      return {
        id: card.id,
        title: card.title,
        columnId: card.columnId,
        busy: !!card.busy,
        selected: card.id === props.selectedId,
        selectLabel: `Inspect ${card.title}`,
        approveLabel: `Approve ${card.title}`,
        locked,
        approvalLocked: locked || card.canApprove !== true,
        destinations: props.columns.map(destination => ({
          id: destination.id,
          label: `Move ${card.title} to ${destination.label}`,
          text: `Move to ${destination.label}`,
          locked: locked || !allowedDestination(card, destination),
        })),
      }
    }),
  }))
}
