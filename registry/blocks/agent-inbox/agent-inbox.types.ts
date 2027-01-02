export interface AgentInboxTask {
  id: string
  title: string
  summary?: string
  detail?: string
  status: 'queued' | 'running' | 'needs-input' | 'needs-approval' | 'failed' | 'completed' | 'cancelled'
  retryable?: boolean
  disabled?: boolean
}

const filters = [
  { id: 'all', label: '全部' },
  { id: 'pending', label: '待处理' },
  { id: 'running', label: '运行中' },
  { id: 'failed', label: '失败' },
  { id: 'completed', label: '已完成' },
] as const
export type InboxFilter = typeof filters[number]['id']
const neutral = 'bg-[var(--varo-ui-surface-muted)] text-[var(--varo-ui-text-regular)]'
const waiting = 'bg-[var(--varo-ui-warning-soft)] text-[var(--varo-ui-warning-text)]'
const statuses = {
  'queued': { label: '已排队', filter: 'pending', color: neutral },
  'needs-input': { label: '待补充信息', filter: 'pending', color: waiting },
  'needs-approval': { label: '待审批', filter: 'pending', color: waiting },
  'running': { label: '运行中', filter: 'running', color: 'bg-[var(--varo-ui-primary-soft)] text-[var(--varo-ui-primary-text)]' },
  'failed': { label: '失败', filter: 'failed', color: 'bg-[var(--varo-ui-danger-soft)] text-[var(--varo-ui-danger-text)]' },
  'completed': { label: '已完成', filter: 'completed', color: 'bg-[var(--varo-ui-success-soft)] text-[var(--varo-ui-success-text)]' },
  'cancelled': { label: '已取消', filter: null, color: neutral },
} satisfies Record<AgentInboxTask['status'], { label: string, filter: Exclude<InboxFilter, 'all'> | null, color: string }>

export function inboxCategory(status: AgentInboxTask['status']) {
  return statuses[status].filter
}

export function inboxCounts(tasks: readonly AgentInboxTask[]) {
  const totals = { all: tasks.length, pending: 0, running: 0, failed: 0, completed: 0 }
  for (const task of tasks) {
    const filter = inboxCategory(task.status)
    if (filter !== null) { totals[filter]++ }
  }
  return totals
}

export function inboxFilters(counts: Record<InboxFilter, number>, filter: InboxFilter) {
  return filters.map(({ id, label }) => ({
    id,
    label: `${label} (${counts[id]})`,
    name: label,
    count: counts[id],
    selected: id === filter,
    className: id === filter
      ? '!min-h-10 !rounded-lg !border-0 !bg-[var(--varo-ui-surface)] !px-1 !py-0 !text-xs !text-[var(--varo-ui-primary-text)] !shadow-[var(--varo-ui-shadow-sm)]'
      : '!min-h-10 !rounded-lg !border-0 !px-1 !py-0 !text-xs !font-medium !text-[var(--varo-ui-text-regular)]',
  }))
}

export function inboxRows(tasks: readonly AgentInboxTask[], filter: InboxFilter, disabled: boolean, pendingIds?: readonly string[]) {
  const pending = !disabled && pendingIds?.length ? new Set(pendingIds) : undefined
  const visible = []
  for (const task of tasks) {
    const status = statuses[task.status]
    if (filter !== 'all' && status.filter !== filter) { continue }
    const retryable = task.status === 'failed' && task.retryable === true
    const openText = task.status === 'needs-approval' ? '查看审批' : '打开'
    visible.push({
      id: task.id,
      actionKey: `${task.status}:${task.id}`,
      title: task.title,
      summary: task.summary ?? '',
      detail: task.detail ?? '',
      status: task.status,
      statusLabel: status.label,
      statusAriaLabel: `状态：${status.label}`,
      statusColor: status.color,
      openText,
      openVariant: task.status === 'needs-input' || task.status === 'needs-approval' ? 'outline' as const : 'ghost' as const,
      openLabel: `${openText} ${task.title}`,
      retryable,
      retryLabel: retryable ? `重试 ${task.title}` : '',
      disabled: disabled || task.disabled === true || pending?.has(task.id) === true,
    })
  }
  return visible
}
