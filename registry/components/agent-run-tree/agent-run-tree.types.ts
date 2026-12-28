export interface AgentRunNode {
  id: string
  parentId?: string
  kind: 'agent' | 'tool'
  title: string
  status: 'queued' | 'running' | 'waiting' | 'completed' | 'failed' | 'cancelled'
  summary?: string
  durationMs?: number
}

interface RunTree {
  roots: AgentRunNode[]
  children: Map<string, AgentRunNode[]>
}

export interface AgentRunRow {
  id: string
  title: string
  summary: string
  level: number
  label: string
  kindLabel: string
  status: AgentRunNode['status']
  statusText: string
  statusLabel: string
  statusStyle: string
  duration: string
  selected: boolean
  style: string
  expanded: boolean
  toggleText: string
  toggleLabel: string
  selectLabel: string
}

const statuses = {
  queued: { text: '排队中', color: 'var(--varo-agent-text)' },
  running: { text: '进行中', color: 'var(--varo-ui-primary-text)' },
  waiting: { text: '等待中', color: 'var(--varo-ui-warning-text)' },
  completed: { text: '已完成', color: 'var(--varo-ui-success-text)' },
  failed: { text: '失败', color: 'var(--varo-ui-danger-text)' },
  cancelled: { text: '已取消', color: 'var(--varo-agent-text)' },
}

export function indexRunTree(nodes: readonly AgentRunNode[]): RunTree | string {
  const roots: AgentRunNode[] = []
  const children = new Map<string, AgentRunNode[]>()
  const ids = new Set<string>()
  for (const node of nodes) {
    if (typeof node?.id !== 'string' || !node.id.trim() || typeof node.title !== 'string' || !node.title.trim()) {
      return '运行节点的 ID 和标题不能为空'
    }
    if (ids.has(node.id)) { return '运行节点 ID 重复' }
    ids.add(node.id)
    if (node.parentId == null) {
      roots.push(node)
      continue
    }
    const siblings = children.get(node.parentId)
    if (siblings) { siblings.push(node) }
    else { children.set(node.parentId, [node]) }
  }
  for (const parentId of children.keys()) {
    if (!ids.has(parentId)) { return '运行树缺少父节点' }
  }

  // With unique IDs and at most one parent, a cycle is unreachable from any root.
  // Count even collapsed descendants before exposing any part of the snapshot.
  let visited = 0
  const pending = [roots]
  while (pending.length) {
    const group = pending.pop()!
    visited += group.length
    for (const node of group) {
      const branch = children.get(node.id)
      if (branch) { pending.push(branch) }
    }
  }
  return visited === nodes.length ? { roots, children } : '运行节点存在循环引用'
}

type Expansion = ReadonlyMap<string, boolean>

export function retainRunExpansion(tree: RunTree | string, expansion: Expansion): Expansion {
  let next: Map<string, boolean> | undefined
  for (const id of expansion.keys()) {
    if (typeof tree === 'string' || !tree.children.has(id)) {
      next ??= new Map(expansion)
      next.delete(id)
    }
  }
  return next ?? expansion
}

export function setRunExpansion(rows: readonly AgentRunRow[], expansion: Expansion, id: string, expanded: boolean): Expansion {
  const row = rows.find(item => item.id === id)
  if (!row?.toggleText || row.expanded === expanded) { return expansion }
  // A branch can move between root and child positions without losing the user's choice.
  return new Map(expansion).set(id, expanded)
}

export function runTreeRows(tree: RunTree | string, expansion: Expansion, selectedId?: string): AgentRunRow[] {
  const rows: AgentRunRow[] = []
  if (typeof tree === 'string') { return rows }
  const stack = [{ siblings: tree.roots, index: 0, parent: '' }]
  while (stack.length) {
    const level = stack.length
    const group = stack[level - 1]
    if (group.index === group.siblings.length) {
      stack.pop()
      continue
    }
    const { id, kind, title, summary, status, durationMs } = group.siblings[group.index++]
    const children = tree.children.get(id)
    const expanded = !!children && (expansion.get(id) ?? level === 1)
    const toggleText = children ? expanded ? '收起' : '展开' : ''
    const kindLabel = kind === 'tool' ? '工具' : level === 1 ? '主 Agent' : '子 Agent'
    const selected = selectedId === id
    const state = statuses[status]
    const indent = Math.min(level - 1, 3) * 12
    const accent = selected ? 'var(--varo-agent-primary)' : 'var(--varo-agent-border-strong)'
    rows.push({
      id,
      title,
      summary: summary ?? '',
      level,
      label: `第 ${level} 层，${kindLabel} ${title}${group.parent ? `，上级 ${group.parent}` : ''}`,
      kindLabel: level > 4 ? `${kindLabel}，上级 ${group.parent}` : kindLabel,
      status,
      statusText: state.text,
      statusLabel: `${title}：${state.text}`,
      statusStyle: `color:${state.color}`,
      duration: durationMs != null && Number.isFinite(durationMs) && durationMs >= 0 ? `${durationMs} ms` : '',
      selected,
      style: `margin-left:${indent}px;border-left:2px solid ${accent};${selected ? 'background:var(--varo-agent-primary-soft)' : ''}`,
      expanded,
      toggleText,
      toggleLabel: toggleText ? `${toggleText} ${title}` : '',
      selectLabel: `查看 ${title}`,
    })
    if (children && expanded) { stack.push({ siblings: children, index: 0, parent: title }) }
  }
  return rows
}
