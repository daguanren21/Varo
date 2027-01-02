// Generated from registry/blocks/mobile-operations/mobile-operations-actions.ts; edit the Registry source.
export interface OperationField { id: string, label: string, value: string }
export interface OperationChoice { id: string, label: string, disabled?: boolean }
export type OperationActionKind = 'approve' | 'reject' | 'mutate' | 'remove' | 'open' | 'download'
export interface OperationAction {
  id: string
  kind: OperationActionKind
  label: string
  allowed: boolean
  disabled?: boolean
  completed?: boolean
  reason?: string
}
export interface OperationRecord {
  id: string
  /** Increment whenever content or grants change. */
  revision: number
  title: string
  summary: string
  detail: string
  status: string
  statusLabel: string
  category: string
  fields: OperationField[]
  actions: OperationAction[]
  canView: boolean
  disabled?: boolean
  busy?: boolean
  error?: string
}
export interface OperationFilters { search: string, status: string, category: string }
export interface MobileOperationsProps {
  items: OperationRecord[]
  statuses: OperationChoice[]
  categories: OperationChoice[]
  filters: OperationFilters
  page: number
  total: number
  selectedId: string
  pageSize?: number
  title?: string
  loading?: boolean
  busy?: boolean
  disabled?: boolean
  error?: string
}
export interface OperationActionIntent {
  type: 'action'
  id: string
  revision: number
  actionId: string
  kind: OperationActionKind
}
export type OperationsIntent
  = | OperationActionIntent
    | { type: 'select', id: string, revision: number }
    | { type: 'close' }
    | { type: 'filter', filters: OperationFilters }
    | { type: 'page', page: number }

export const OPERATIONS_DEFAULT_PAGE_SIZE = 20
export const OPERATIONS_MAX_PAGE_SIZE = 50

const actionKinds = new Set<OperationActionKind>(['approve', 'reject', 'mutate', 'remove', 'open', 'download'])

function validId(id: string) {
  return typeof id === 'string' && !!id.trim()
}

function uniqueIds(entries: { id: string }[]) {
  if (!Array.isArray(entries)) { return false }
  if (!entries.length) { return true }
  const ids = new Set<string>()
  for (const entry of entries) {
    if (!validId(entry?.id) || ids.has(entry.id)) { return false }
    ids.add(entry.id)
  }
  return true
}

/** Reject invalid pages instead of hiding extra records or implying virtualization. */
export function operationsPageError(items: OperationRecord[], page: number, pageSize: number, total: number): string {
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > OPERATIONS_MAX_PAGE_SIZE) { return 'Page size must be an integer from 1 to 50.' }
  if (!Number.isSafeInteger(total) || total < 0) { return 'Total must be a non-negative integer.' }
  if (!Number.isInteger(page) || page < 1 || page > Math.max(1, Math.ceil(total / pageSize))) { return 'Current page is outside the supplied total.' }
  if (!Array.isArray(items) || items.length > pageSize || items.length > total - (page - 1) * pageSize) { return 'The supplied page exceeds its declared bounds; no records were truncated.' }
  if (!uniqueIds(items) || items.some(item => !Number.isSafeInteger(item.revision) || item.revision < 0)) {
    return 'Records require unique non-empty IDs and non-negative integer revisions.'
  }
  for (const item of items) {
    if (!uniqueIds(item.actions)) { return 'Action IDs must be non-empty and unique within a record.' }
    if (!uniqueIds(item.fields)) { return 'Field IDs must be non-empty and unique within a record.' }
  }
  return ''
}

export function canViewOperation(item: OperationRecord | undefined, blocked = false): boolean {
  return !blocked && item?.canView === true && !item.disabled && !item.busy
}

function granted(action: OperationAction) {
  return action.allowed === true && actionKinds.has(action.kind) && !action.disabled && !action.completed
}

/** UI eligibility only. The application must re-check its current policy and data. */
export function canRequestOperation(item: OperationRecord | undefined, intent: OperationActionIntent, blocked = false): boolean {
  if (!item || item.id !== intent.id || item.revision !== intent.revision || !canViewOperation(item, blocked)) { return false }
  const grant = item.actions.find(action => action.id === intent.actionId && action.kind === intent.kind)
  return !!grant && granted(grant)
}

export function operationFilterChanged(current: OperationFilters, next: OperationFilters): boolean {
  return current.search !== next.search || current.status !== next.status || current.category !== next.category
}

export function operationsIntentAllowed(props: MobileOperationsProps, intent: OperationsIntent): boolean {
  if (intent.type === 'close') { return !!props.selectedId }
  const size = props.pageSize ?? OPERATIONS_DEFAULT_PAGE_SIZE
  if (props.disabled || props.busy || props.loading || props.error || operationsPageError(props.items, props.page, size, props.total)) { return false }
  switch (intent.type) {
    case 'filter': {
      const next = intent.filters
      return operationFilterChanged(props.filters, next) && typeof next.search === 'string'
        && (next.status === props.filters.status || props.statuses.some(choice => !choice.disabled && choice.id === next.status))
        && (next.category === props.filters.category || props.categories.some(choice => !choice.disabled && choice.id === next.category))
    }
    case 'page': return Number.isInteger(intent.page) && intent.page !== props.page
      && intent.page >= 1 && intent.page <= Math.max(1, Math.ceil(props.total / size))
    case 'select': {
      const item = props.items.find(row => row.id === intent.id)
      return !!item && intent.id !== props.selectedId && intent.revision === item.revision && canViewOperation(item)
    }
    case 'action': return intent.id === props.selectedId
      && canRequestOperation(props.items.find(row => row.id === intent.id), intent)
    default: return false
  }
}

// Only project public list fields. A selected record can retain its detail under a lock, never after losing canView.
export function operationRows(props: MobileOperationsProps, blocked: boolean) {
  return props.items.map((item) => {
    const { id, revision, title, summary, statusLabel, error } = item
    const locked = id === props.selectedId || !canViewOperation(item, blocked)
    return { id, revision, title, summary, statusLabel, error, locked, key: JSON.stringify([id, revision, locked]) }
  })
}

export function operationActions(item: OperationRecord, blocked: boolean) {
  const inactive = !canViewOperation(item, blocked)
  return item.actions.map((action) => {
    const { id, label, kind, reason } = action
    const intent: OperationActionIntent = { type: 'action', id: item.id, revision: item.revision, actionId: id, kind }
    const locked = inactive || !granted(action)
    return { intent, label, reason, locked, key: JSON.stringify([item.id, item.revision, id, kind, locked]) }
  })
}
