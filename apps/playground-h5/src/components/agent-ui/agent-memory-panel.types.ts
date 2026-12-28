export interface AgentMemoryEntry {
  id: string
  revision: string
  title: string
  text: string
  paused: boolean
  readonly?: boolean
  saving?: boolean
  error?: string
}

export interface AgentMemoryPanelProps {
  entries: readonly AgentMemoryEntry[]
  disabled?: boolean
  readonly?: boolean
}

export type AgentMemoryIntent
  = | { kind: 'edit', id: string, revision: string, text: string }
    | { kind: 'pause' | 'resume' | 'delete', id: string, revision: string }

export type MemoryAction
  = | { key: string, kind: 'edit' | 'pause' | 'resume' | 'delete' | 'cancel' | 'confirm' | 'save' }
    | { key: string, kind: 'input', text: string }

export interface MemoryRow extends AgentMemoryEntry {
  key: string
  mode: 'view' | 'edit' | 'confirm'
  locked: boolean
  draft: string
  validation: string
  saveDisabled: boolean
  toggleText: string
  toggleLabel: string
  editLabel: string
  inputLabel: string
  deleteLabel: string
  cancelEditLabel: string
  cancelDeleteLabel: string
  confirmLabel: string
  saveText: string
  saveLabel: string
}

export const memoryTextLimit = 280
const closedEditor = { draft: '', validation: '', saveDisabled: true }

function editState(original: string, draft: string, locked: boolean) {
  const text = draft.trim()
  const validation = !text ? '记忆内容不能为空' : draft.length > memoryTextLimit ? `最多输入 ${memoryTextLimit} 个字符` : ''
  return { draft, validation, saveDisabled: locked || !!validation || text === original.trim() }
}

// Keep an editor with its revision across reordering and host rejection, never across removal or permission loss.
export function memoryRows(props: AgentMemoryPanelProps, previous: readonly MemoryRow[], generation: number): MemoryRow[] | string {
  const entries = props.entries ?? []
  if (!entries.length) { return [] }
  const prior = new Map<string, MemoryRow>()
  for (const row of previous) { prior.set(row.id, row) }
  const seen = new Set<string>()
  const rows: MemoryRow[] = []
  for (const entry of entries) {
    if (!entry?.id?.trim() || !entry.revision?.trim() || seen.has(entry.id)) { return '记忆标识或版本无效' }
    const { id, revision, title, text, paused, saving, error } = entry
    seen.add(id)
    const readonly = Boolean(props.readonly || entry.readonly)
    const locked = Boolean(props.disabled || readonly || saving)
    const old = prior.get(id)
    const same = old && old.revision === revision && old.text === text && old.title === title && old.paused === paused
    const editor = same && old.mode === 'edit' && !readonly && !props.disabled ? old : undefined
    if (same && (old.mode !== 'edit' || editor) && old.locked === locked && old.readonly === readonly && old.saving === saving && old.error === error) {
      rows.push(old)
      continue
    }
    const toggleText = paused ? '恢复' : '暂停'
    const saveText = editor && error ? '重试保存' : '保存'
    rows.push({
      id,
      revision,
      title,
      text,
      paused,
      readonly,
      saving,
      error,
      locked,
      key: `${generation}:${rows.length}`,
      mode: editor ? 'edit' : 'view',
      ...editor ? editState(text, editor.draft, locked) : closedEditor,
      toggleText,
      toggleLabel: `${toggleText} ${title}`,
      editLabel: `编辑 ${title}`,
      inputLabel: `记忆内容 ${title}`,
      deleteLabel: `删除 ${title}`,
      cancelEditLabel: `取消编辑 ${title}`,
      cancelDeleteLabel: `取消删除 ${title}`,
      confirmLabel: `确认删除 ${title}`,
      saveText,
      saveLabel: `${saveText} ${title}`,
    })
  }
  return rows
}

interface MemoryStep {
  row: MemoryRow
  intent?: AgentMemoryIntent
}

export function memoryStep(row: MemoryRow, action: MemoryAction, generation: number): MemoryStep | undefined {
  if (row.locked || row.key !== action.key) { return }
  const { id, revision, mode } = row
  const { kind } = action
  if (kind === 'input') {
    if (mode === 'edit' && action.text !== row.draft) {
      return { row: { ...row, ...editState(row.text, action.text, false) } }
    }
    return
  }
  // Rotate the key before dispatch so queued taps cannot reuse a consumed confirmation or submit a later draft.
  const key = String(generation)
  if (kind === 'cancel' && mode !== 'view') {
    return { row: { ...row, key, mode: 'view', ...closedEditor, saveText: '保存', saveLabel: `保存 ${row.title}` } }
  }
  if (mode === 'edit') {
    if (kind === 'save' && !row.saveDisabled) {
      return { row: { ...row, key }, intent: { kind: 'edit', id, revision, text: row.draft.trim() } }
    }
    return
  }
  if (mode === 'confirm') {
    if (kind === 'confirm') {
      return { row: { ...row, key, mode: 'view' }, intent: { kind: 'delete', id, revision } }
    }
    return
  }
  if (kind === 'edit') {
    return { row: { ...row, key, mode: 'edit', ...editState(row.text, row.text, false) } }
  }
  if (kind === 'delete') { return { row: { ...row, key, mode: 'confirm' } } }
  if ((kind === 'pause' && !row.paused) || (kind === 'resume' && row.paused)) {
    return { row: { ...row, key }, intent: { kind, id, revision } }
  }
}
