// Generated from registry/blocks/task-board/react.tsx; edit the Registry source.
import type { BoardCard, BoardColumn, BoardIntent, TaskBoardProps } from './task-board-actions'
import { Text, View } from '@weapp-vite/react'
import { Fragment } from 'react'
import { VButton } from '@varo-ui/react'
import { boardConfigurationError, boardIntentAllowed, canActOnCard } from './task-board-actions'

const layout = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '10px', lineHeight: 1.5, overflowWrap: 'anywhere' }
const lane = { fontSize: '15px', fontWeight: 600, marginTop: '6px' }
const hint = { fontSize: '13px', color: 'var(--varo-ui-text-regular)' }
const errorStyle = { fontSize: '14px', color: 'var(--varo-ui-danger-text)' }
const panel = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '8px',
  minWidth: 0,
  padding: '12px',
  background: 'var(--varo-ui-surface)',
  borderRadius: 'var(--varo-ui-radius)',
  border: '1px solid var(--varo-ui-border)',
}
const selectedPanel = { ...panel, borderColor: 'var(--varo-ui-primary)' }
const button = { minHeight: '44px', minWidth: 0, padding: '6px 12px', whiteSpace: 'normal', overflowWrap: 'anywhere' }
const moveButton = { ...button, flex: '1 1 112px', maxWidth: '100%' }

function columnKey(columns: BoardColumn[]) {
  return JSON.stringify(Array.from(columns, column => [column.id, column.label, !!column.disabled]))
}

// Snapshot only the offered actions and displayed fields. Never serialize owner records.
function cardKey(card: BoardCard, selected: boolean) {
  return JSON.stringify([
    card.id,
    card.title,
    card.columnId,
    selected,
    selected && card.detail,
    !!card.disabled,
    !!card.busy,
    card.canApprove === true,
    [...card.allowedDestinationIds],
  ])
}

export function TaskBoard(props: TaskBoardProps & { onIntent?: (intent: BoardIntent) => void }) {
  const { cards, columns, title = '任务看板', selectedId, loading, busy, disabled, error, onIntent } = props
  const invalid = boardConfigurationError(columns, cards)
  const locked = Boolean(loading || busy || disabled || !onIntent)
  const scope = invalid ? '' : columnKey(columns)

  function renderCard(card: BoardCard) {
    const { id, title, columnId } = card
    const selected = selectedId === id
    const blocked = locked || !canActOnCard(props, id)
    const key = cardKey(card, selected)
    function request(intent: BoardIntent) {
      if (blocked || !boardIntentAllowed(props, intent) || columnKey(columns) !== scope) { return }
      const current = cards.find(item => item.id === id)
      if (current && cardKey(current, selected) === key) { onIntent?.(intent) }
    }
    return (
      <View key={key} className="varo-task-board__card" style={selected ? selectedPanel : panel}>
        <Text className="varo-task-board__title" style={{ width: '100%', minWidth: 0, fontWeight: 600 }}>{title}</Text>
        {card.busy && <Text style={hint}>处理中…</Text>}
        {selected && card.detail && (
          <Text className="varo-task-board__detail" style={{ ...hint, width: '100%', whiteSpace: 'pre-wrap' }}>{card.detail}</Text>
        )}
        <VButton
          className="varo-task-board__select"
          size="sm"
          variant="text"
          style={button}
          disabled={blocked || selected}
          onClick={() => request({ action: 'select', id })}
        >
          {selected ? '已选中' : '查看'}
        </VButton>
        {card.canApprove === true && (
          <VButton
            className="varo-task-board__approve"
            size="sm"
            style={button}
            disabled={blocked}
            onClick={() => request({ action: 'approve', id, columnId })}
          >
            批准
          </VButton>
        )}
        {columns.map((destination) => {
          const toColumnId = destination.id
          if (toColumnId === columnId || !card.allowedDestinationIds.includes(toColumnId)) { return null }
          return (
            <VButton
              key={toColumnId}
              className="varo-task-board__move"
              size="sm"
              variant="outline"
              style={moveButton}
              disabled={blocked || destination.disabled}
              onClick={() => request({ action: 'move', id, fromColumnId: columnId, toColumnId })}
            >
              {`移至${destination.label}`}
            </VButton>
          )
        })}
      </View>
    )
  }

  return (
    <View className="varo-task-board" style={layout} onTap={event => event.stopPropagation()}>
      {title && <Text style={{ fontSize: '18px', fontWeight: 600 }}>{title}</Text>}
      {loading && <Text>正在加载任务…</Text>}
      {busy && <Text>正在处理看板操作…</Text>}
      {error && <Text className="varo-task-board__error" style={errorStyle}>{error}</Text>}
      {invalid
        ? <Text className="varo-task-board__configuration-error" style={errorStyle}>{invalid}</Text>
        : (
            <Fragment key={`${locked}:${scope}`}>
              {columns.map((column) => {
                const items = cards.filter(card => card.columnId === column.id)
                return (
                  <Fragment key={column.id}>
                    <Text className="varo-task-board__column" style={lane}>{`${column.label} · ${items.length}`}</Text>
                    {items.map(renderCard)}
                    {!items.length && !loading && <Text className="varo-task-board__empty" style={hint}>本列暂无任务</Text>}
                  </Fragment>
                )
              })}
            </Fragment>
          )}
    </View>
  )
}
