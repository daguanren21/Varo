// Generated from registry/blocks/data-grid/react.tsx; edit the Registry source.
import type { DataGridProps, GridColumn, GridDraft, GridIntent, GridRecord } from './data-grid-actions'
import { Text, View } from '@weapp-vite/react'
import { Fragment } from 'react'
import { VButton } from '@varo-ui/react'
import { VInput } from '@varo-ui/react'
import { canEditRecord, gridConfigurationError, gridEditorFields, gridIntentAllowed, gridSections, gridValue } from './data-grid-actions'

const layout = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '10px', lineHeight: 1.5, overflowWrap: 'anywhere' }
const line = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', minWidth: 0 }
const row = { ...line, padding: '12px', background: 'var(--varo-ui-surface)', borderRadius: 'var(--varo-ui-radius)', border: '1px solid var(--varo-ui-border)' }
const editing = { ...row, borderColor: 'var(--varo-ui-primary)' }
const full = { width: '100%', minWidth: 0 }
const heading = { fontSize: '16px', fontWeight: 600, flex: '1 1 100px', minWidth: 0 }
const note = { fontSize: '14px', color: 'var(--varo-ui-text-regular)', whiteSpace: 'pre-wrap' }
const warning = { ...note, ...full, color: 'var(--varo-ui-danger-text)' }
const cell = { ...note, flex: '1 1 112px', minWidth: 0 }
const button = { minWidth: 0, minHeight: '44px', maxWidth: '100%', padding: '6px 12px', whiteSpace: 'normal', overflowWrap: 'anywhere' }
const pageLabel = { ...note, flex: '1 1 100px', textAlign: 'center', fontVariantNumeric: 'tabular-nums' }
const cellsLine = { ...line, ...full }
const description = { ...note, ...full }

function rowKey(record: GridRecord, visible: GridColumn[]) {
  return JSON.stringify([
    record.id,
    record.primary,
    record.canEdit === true,
    !!record.disabled,
    !!record.busy,
    ...visible.map(column => gridValue(record.cells, column.id)),
  ])
}

interface EditorProps {
  grid: DataGridProps
  draft: GridDraft
  inactive: boolean
  request: (intent: GridIntent) => void
}

function GridEditor({ grid, draft, inactive, request }: EditorProps) {
  const { rowId, values } = draft
  const saveLocked = inactive || !gridIntentAllowed(grid, { action: 'save', id: rowId, values })
  // Only Save tracks text revisions. Never remount an input for each keystroke.
  const revision = JSON.stringify(Object.entries(values))
  function save() {
    if (JSON.stringify(Object.entries(values)) === revision) {
      request({ action: 'save', id: rowId, values: { ...values } })
    }
  }
  return (
    <>
      {gridEditorFields(grid).map(field => (
        <VInput
          key={field.id}
          className="varo-data-grid__field"
          style={full}
          label={field.label}
          placeholder={`填写${field.label}`}
          value={field.value}
          errorMessage={field.error}
          disabled={inactive || field.locked}
          onChange={value => request({ action: 'field', id: rowId, fieldId: field.id, value })}
        />
      ))}
      <VButton key={revision} className="varo-data-grid__save" style={button} size="sm" disabled={saveLocked} onClick={save}>
        保存修改
      </VButton>
      <VButton className="varo-data-grid__cancel" style={button} size="sm" variant="text" disabled={inactive} onClick={() => request({ action: 'cancel', id: rowId })}>
        取消
      </VButton>
    </>
  )
}

export function DataGrid(props: DataGridProps & { onIntent?: (intent: GridIntent) => void }) {
  const { title = '数据表格', records, columns, columnIds, expandedIds, query, grouped, page, pageSize = 20, total, draft, loading, busy, disabled, error, onIntent } = props
  const invalid = gridConfigurationError(props)
  const locked = Boolean(loading || busy || disabled || !onIntent)
  const queryLocked = locked || !!draft
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const visible = invalid ? [] : columns.filter(column => columnIds.includes(column.id))
  const expanded = new Set(invalid ? [] : expandedIds)
  // Replace discrete controls when their target changes. Keep text inputs mounted through typing.
  const scope = invalid
    ? ''
    : JSON.stringify([
        locked,
        draft?.rowId,
        grouped,
        page,
        pageSize,
        total,
        query,
        ...columns.map(column => [
          column.id,
          column.label,
          column.editable === true,
          !!column.disabled,
          columnIds.includes(column.id),
        ]),
      ])

  function send(intent: GridIntent) {
    if (onIntent && gridIntentAllowed(props, intent)) { onIntent(intent) }
  }

  function renderRow(record: GridRecord) {
    const { id, primary, cells } = record
    const open = expanded.has(id)
    const active = draft?.rowId === id
    const key = rowKey(record, visible)
    function request(intent: GridIntent) {
      const current = records.find(row => row.id === id)
      if (intent.action === 'cancel' || (current && key === rowKey(current, visible))) { send(intent) }
    }
    return (
      <View key={key} className="varo-data-grid__row" style={active ? editing : row}>
        <Text className="varo-data-grid__primary" style={heading}>{primary}</Text>
        <VButton
          key={String(open)}
          className="varo-data-grid__expand"
          size="sm"
          style={button}
          variant="text"
          disabled={!onIntent || (!open && (locked || record.disabled || record.busy))}
          onClick={() => request({ action: 'expand', id, expanded: !open })}
        >
          {open ? '收起' : '展开'}
        </VButton>
        <VButton
          className="varo-data-grid__edit"
          size="sm"
          style={button}
          variant="outline"
          disabled={queryLocked || !canEditRecord(props, id)}
          onClick={() => request({ action: 'edit', id })}
        >
          {active ? '编辑中' : '编辑'}
        </VButton>
        {visible.length > 0 && (
          <View style={cellsLine}>
            {visible.map(column => (
              <Text key={column.id} className="varo-data-grid__cell" style={cell}>
                {`${column.label}：${gridValue(cells, column.id) ?? '未提供'}`}
              </Text>
            ))}
          </View>
        )}
        {open && <Text className="varo-data-grid__detail" style={description}>{record.detail}</Text>}
        {active && <GridEditor grid={props} draft={draft} inactive={!onIntent} request={request} />}
      </View>
    )
  }

  return (
    <View className="varo-data-grid" style={layout} onTap={event => event.stopPropagation()}>
      {title && <Text style={heading}>{title}</Text>}
      {loading && <Text style={note}>正在加载记录…</Text>}
      {busy && <Text style={note}>正在处理…</Text>}
      {error && <Text className="varo-data-grid__error" style={warning}>{error}</Text>}
      {invalid
        ? (
            <>
              <Text className="varo-data-grid__configuration-error" style={warning}>{invalid}</Text>
              {draft && (
                <VButton key={draft.rowId} className="varo-data-grid__cancel" style={button} variant="outline" disabled={!onIntent} onClick={() => send({ action: 'cancel', id: draft.rowId })}>
                  取消编辑
                </VButton>
              )}
            </>
          )
        : (
            <>
              <VInput
                className="varo-data-grid__filter"
                placeholder="筛选记录"
                clearable
                value={query}
                disabled={queryLocked}
                onChange={value => send({ action: 'filter', query: value })}
              />
              <Fragment key={scope}>
                <View style={line}>
                  <VButton className="varo-data-grid__group" style={button} size="sm" variant="outline" disabled={queryLocked} onClick={() => send({ action: 'group', grouped: !grouped })}>
                    {grouped ? '取消分组' : '分组'}
                  </VButton>
                  {columns.map(({ id, label, disabled }) => {
                    const shown = columnIds.includes(id)
                    return (
                      <VButton
                        key={id}
                        className="varo-data-grid__column"
                        size="sm"
                        style={button}
                        variant={shown ? 'outline' : 'text'}
                        disabled={locked || disabled}
                        onClick={() => send({ action: 'columns', ids: shown ? columnIds.filter(value => value !== id) : [...columnIds, id] })}
                      >
                        {`${shown ? '隐藏' : '显示'}${label}`}
                      </VButton>
                    )
                  })}
                </View>
                {draft && !records.some(record => record.id === draft.rowId) && (
                  <View style={editing}>
                    <Text style={warning}>正在编辑的记录不在当前页，可取消编辑。</Text>
                    <GridEditor grid={props} draft={draft} inactive={!onIntent} request={send} />
                  </View>
                )}
                {gridSections(records, grouped).map(section => (
                  <Fragment key={section.id}>
                    {section.label && <Text className="varo-data-grid__section" style={heading}>{section.label}</Text>}
                    {section.records.map(renderRow)}
                  </Fragment>
                ))}
                {!records.length && !loading && <Text className="varo-data-grid__empty" style={note}>没有匹配的记录</Text>}
                <View style={line}>
                  <VButton className="varo-data-grid__prev" size="sm" style={button} variant="outline" disabled={queryLocked || page === 1} onClick={() => send({ action: 'page', page: page - 1 })}>上一页</VButton>
                  <Text className="varo-data-grid__page" style={pageLabel}>{`${page}/${pageCount} · 共 ${total} 条`}</Text>
                  <VButton className="varo-data-grid__next" size="sm" style={button} variant="outline" disabled={queryLocked || page === pageCount} onClick={() => send({ action: 'page', page: page + 1 })}>下一页</VButton>
                </View>
              </Fragment>
            </>
          )}
    </View>
  )
}
