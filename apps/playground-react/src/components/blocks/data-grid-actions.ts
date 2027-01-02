// Generated from registry/blocks/data-grid/data-grid-actions.ts; edit the Registry source.
export interface GridColumn { id: string, label: string, editable?: boolean, disabled?: boolean }
export interface GridRecord {
  id: string
  primary: string
  cells: Record<string, string>
  detail: string
  group?: string
  canEdit?: boolean
  disabled?: boolean
  busy?: boolean
}
export interface GridDraft { rowId: string, values: Record<string, string> }
export interface DataGridProps {
  records: GridRecord[]
  columns: GridColumn[]
  columnIds: string[]
  expandedIds: string[]
  query: string
  grouped: boolean
  page: number
  total: number
  pageSize?: number
  draft?: GridDraft | null
  fieldErrors?: Record<string, string>
  error?: string
  title?: string
  loading?: boolean
  busy?: boolean
  disabled?: boolean
}
export type GridIntent
  = | { action: 'columns', ids: string[] }
    | { action: 'expand', id: string, expanded: boolean }
    | { action: 'filter', query: string }
    | { action: 'group', grouped: boolean }
    | { action: 'page', page: number }
    | { action: 'edit', id: string }
    | { action: 'field', id: string, fieldId: string, value: string }
    | { action: 'save', id: string, values: Record<string, string> }
    | { action: 'cancel', id: string }

const hasOwn = Object.prototype.hasOwnProperty

function nonBlank(value: string | undefined) {
  return typeof value === 'string' && !!value.trim()
}

export function gridValue(values: Record<string, string> | undefined, id: string): string | undefined {
  return values && hasOwn.call(values, id) ? values[id] : undefined
}

export function gridConfigurationError(props: DataGridProps): string {
  const pageSize = props.pageSize ?? 20
  if (!Array.isArray(props.records) || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 50
    || !Number.isSafeInteger(props.total) || props.total < 0
    || !Number.isInteger(props.page) || props.page < 1 || props.page > Math.max(1, Math.ceil(props.total / pageSize))
    || props.records.length > pageSize || props.records.length > Math.max(0, props.total - (props.page - 1) * pageSize)) {
    return 'Grid configuration rejected: valid pages, totals and page size 1–50 are required; records are never truncated.'
  }
  const invalidColumns = 'Grid configuration rejected: supply 1–8 unique labelled columns and valid visible column IDs.'
  if (!Array.isArray(props.columns) || !props.columns.length || props.columns.length > 8
    || !Array.isArray(props.columnIds) || props.columnIds.length > props.columns.length) { return invalidColumns }
  const columnIds = new Set<string>()
  for (const column of props.columns) {
    if (!nonBlank(column?.id) || !nonBlank(column.label) || columnIds.has(column.id)) { return invalidColumns }
    columnIds.add(column.id)
  }
  for (const id of props.columnIds) {
    if (!columnIds.delete(id)) { return invalidColumns }
  }
  if (!Array.isArray(props.expandedIds)) { return 'Grid configuration rejected: supply expanded record IDs.' }
  const ids = new Set<string>()
  for (const record of props.records) {
    if (!nonBlank(record?.id) || ids.has(record.id) || !nonBlank(record.primary) || (props.grouped && !nonBlank(record.group))) {
      return 'Grid configuration rejected: records need unique IDs, primary labels and group labels when grouped.'
    }
    ids.add(record.id)
  }
  return ''
}

function writable(column: GridColumn) {
  return column.editable === true && !column.disabled
}

export function canEditRecord(props: DataGridProps, id: string): boolean {
  const record = props.records.find(item => item.id === id)
  return !props.loading && !props.busy && !props.disabled && record?.canEdit === true && !record.disabled && !record.busy
    && props.columns.some(writable)
}

export function gridSections(records: GridRecord[], grouped: boolean) {
  if (!grouped) { return [{ id: 'all', label: '', records }] }
  const groups = new Map<string, GridRecord[]>()
  for (const record of records) {
    const label = record.group ?? ''
    const rows = groups.get(label)
    if (rows) {
      rows.push(record)
    }
    else { groups.set(label, [record]) }
  }
  return Array.from(groups, ([label, rows]) => ({ id: label, label, records: rows }))
}

// Keep SFC template bindings flat. Project only displayed cells and open details.
export function gridRows(props: DataGridProps) {
  const visible = props.columns.filter(column => props.columnIds.includes(column.id))
  const expandedIds = new Set(props.expandedIds)
  return gridSections(props.records, props.grouped).map(section => ({
    id: section.id,
    label: section.label,
    rows: section.records.map((record) => {
      const { id, primary } = record
      const expanded = expandedIds.has(id)
      return {
        id,
        primary,
        expanded,
        detail: expanded ? record.detail : '',
        expandLabel: `${expanded ? 'Collapse' : 'Expand'} ${primary}`,
        editLabel: `Edit ${primary}`,
        expandLocked: !expanded && !!(props.disabled || props.loading || props.busy || record.disabled || record.busy),
        editLocked: !!props.draft || !canEditRecord(props, id),
        fields: visible.map(column => ({
          id: column.id,
          label: column.label,
          value: gridValue(record.cells, column.id) ?? 'Not supplied',
        })),
      }
    }),
  }))
}

export function gridEditorFields(props: DataGridProps) {
  const locked = !props.draft || !canEditRecord(props, props.draft.rowId)
  return props.columns.filter(column => column.editable === true).map(({ id, label, disabled }) => ({
    id,
    label,
    placeholder: `Edit ${label}`,
    value: gridValue(props.draft?.values, id) ?? '',
    error: gridValue(props.fieldErrors, id) ?? '',
    locked: locked || !!disabled,
  }))
}

export function gridIntentAllowed(props: DataGridProps, intent: GridIntent): boolean {
  if (intent.action === 'cancel') { return props.draft?.rowId === intent.id }
  if (intent.action === 'expand' && !intent.expanded) { return Array.isArray(props.expandedIds) && props.expandedIds.includes(intent.id) }
  if (props.disabled || props.loading || props.busy || gridConfigurationError(props)) { return false }
  switch (intent.action) {
    case 'filter': return !props.draft && intent.query !== props.query
    case 'group': return !props.draft && intent.grouped !== props.grouped
    case 'page': return !props.draft && Number.isInteger(intent.page) && intent.page >= 1
      && intent.page <= Math.max(1, Math.ceil(props.total / (props.pageSize ?? 20))) && intent.page !== props.page
    case 'columns': return new Set(intent.ids).size === intent.ids.length
      && intent.ids.every(id => props.columns.some(column => column.id === id))
      && props.columns.every(column => !column.disabled || intent.ids.includes(column.id) === props.columnIds.includes(column.id))
      && (intent.ids.length !== props.columnIds.length || intent.ids.some((id, index) => id !== props.columnIds[index]))
    case 'expand': return !props.expandedIds.includes(intent.id)
      && props.records.some(record => record.id === intent.id && !record.disabled && !record.busy)
    case 'edit': return !props.draft && canEditRecord(props, intent.id)
    case 'field': return props.draft?.rowId === intent.id && canEditRecord(props, intent.id)
      && typeof intent.value === 'string' && props.columns.some(column => column.id === intent.fieldId && writable(column))
      && gridValue(props.draft.values, intent.fieldId) !== intent.value
    case 'save': {
      const record = props.records.find(row => row.id === intent.id)
      if (!record || props.draft?.rowId !== intent.id || !canEditRecord(props, intent.id)) { return false }
      const draft = props.draft.values
      // A delayed proposal cannot replace a newer edit or omit a field that lost its grant.
      if (draft !== intent.values && Object.keys(draft).length !== Object.keys(intent.values).length) { return false }
      let changed = false
      for (const fieldId in intent.values) {
        if (!hasOwn.call(intent.values, fieldId)) { continue }
        const value = intent.values[fieldId]
        if (typeof value !== 'string' || value !== gridValue(draft, fieldId)) { return false }
        if (value === gridValue(record.cells, fieldId)) { continue }
        if (!props.columns.some(column => column.id === fieldId && writable(column))) { return false }
        changed = true
      }
      return changed
    }
  }
}
