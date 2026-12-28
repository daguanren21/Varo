export interface AgentCheckpointIntent {
  id: string
  revision: string
}

export interface AgentCheckpointItem extends AgentCheckpointIntent {
  title: string
  summary: string
  timeLabel: string
  restorable?: boolean
  disabled?: boolean
}

export interface AgentCheckpointProps {
  checkpoints: readonly AgentCheckpointItem[]
  currentId?: string
  disabled?: boolean
  restoring?: boolean
  error?: string
}

export interface CheckpointPreview extends AgentCheckpointIntent {
  currentId: string | null
  step: number
  confirming: boolean
}

export interface CheckpointAction {
  key: string
  kind: 'preview' | 'restart' | 'cancel' | 'confirm'
}

export interface CheckpointRow extends AgentCheckpointItem {
  key: string
  label: string
  status: string
  current: boolean
  selected: boolean
  confirming: boolean
  restorable: boolean
  disabled: boolean
}

export function checkpointRows(props: AgentCheckpointProps, preview: CheckpointPreview | null): CheckpointRow[] {
  const locked = Boolean(props.disabled || props.restoring)
  const currentId = props.currentId ?? null
  return props.checkpoints.map((item) => {
    const { id, revision, title, timeLabel } = item
    const current = id === currentId
    const disabled = locked || Boolean(item.disabled)
    const restorable = item.restorable === true && !current
    const selected = preview !== null && preview.id === id && preview.revision === revision && preview.currentId === currentId
      && (!preview.confirming || (restorable && !disabled))
    return {
      id,
      revision,
      title,
      timeLabel,
      summary: selected ? item.summary : '',
      // A cancelled, submitted or replaced confirmation must never target a later step, even for the same ID.
      key: selected ? `step:${preview.step}` : `item:${id.length}:${id}:${revision}`,
      label: `查看快照 ${title}`,
      status: current ? '当前' : item.disabled ? '已停用' : restorable ? '' : '仅查看',
      current,
      selected,
      confirming: selected && preview.confirming,
      restorable,
      disabled,
    }
  })
}

export function checkpointAction(rows: readonly CheckpointRow[], action: CheckpointAction, currentId: string | undefined, step: number) {
  const row = rows.find(item => item.key === action.key)
  if (!row || row.disabled) { return }
  if (action.kind === 'preview') {
    if (row.selected) { return { preview: null, restore: null } }
  }
  else {
    if (!row.selected || !row.restorable) { return }
    if (action.kind === 'restart' ? row.confirming : !row.confirming) { return }
  }
  const { id, revision } = row
  return {
    preview: { id, revision, currentId: currentId ?? null, step, confirming: action.kind === 'restart' },
    restore: action.kind === 'confirm' ? { id, revision } : null,
  }
}
