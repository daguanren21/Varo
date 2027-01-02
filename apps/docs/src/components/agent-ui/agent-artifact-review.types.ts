export interface AgentArtifactSelection {
  fileId: string
  versionId: string
}

export interface AgentArtifactAnnotation {
  id: string
  author: string
  text: string
}

export type AgentArtifactReviewState
  = | { status: 'pending' }
    | { status: 'approved' }
    | { status: 'changes-requested', reason: string }

export interface AgentArtifactReviewRecord {
  review: AgentArtifactReviewState
  annotations: readonly AgentArtifactAnnotation[]
}

export interface AgentArtifactReviewTarget extends AgentArtifactSelection, AgentArtifactReviewRecord {
  title: string
}

export interface AgentArtifactReviewProps {
  target: AgentArtifactReviewTarget | null
  disabled?: boolean
  busy?: boolean
}

export type AgentArtifactReviewIntent = AgentArtifactSelection & (
  | { action: 'comment', text: string }
  | { action: 'request-changes', reason: string }
  | { action: 'approve' }
)

export interface ArtifactReviewEditor {
  key: number
  draft: string
  confirming: boolean
}

export type ArtifactReviewAction
  = | { key: number, type: 'edit', value: string }
    | { key: number, type: 'start' | 'cancel' | 'approve' | 'comment' | 'request-changes' }

const badges = {
  'pending': { label: '待评审', color: 'bg-[var(--varo-agent-primary-soft)] text-[var(--varo-ui-primary-text)]' },
  'approved': { label: '已通过', color: 'bg-[var(--varo-agent-success-soft)] text-[var(--varo-ui-success-text)]' },
  'changes-requested': { label: '需修改', color: 'bg-[var(--varo-agent-warning-soft)] text-[var(--varo-ui-warning-text)]' },
}

export function artifactReviewBadge(target: AgentArtifactReviewTarget | null) {
  if (!target?.fileId || !target.versionId) { return null }
  return badges[target.review.status]
}

// Each confirmation belongs to one editor step, including after cancel and reopen on the same version.
export function artifactReviewStep(key = 0, draft = '', confirming = false): ArtifactReviewEditor {
  return { key, draft, confirming }
}

export function applyArtifactReviewAction(
  props: AgentArtifactReviewProps,
  editor: ArtifactReviewEditor,
  action: ArtifactReviewAction,
): { editor: ArtifactReviewEditor, intent?: AgentArtifactReviewIntent } | undefined {
  const { target } = props
  if (props.busy || props.disabled || !target?.fileId || !target.versionId || target.review.status !== 'pending' || action.key !== editor.key) { return }
  const { fileId, versionId } = target
  const { key, draft, confirming } = editor
  if (confirming) {
    if (action.type === 'cancel') { return { editor: artifactReviewStep(key + 1, draft) } }
    if (action.type === 'approve') {
      return { editor: artifactReviewStep(key + 1, draft), intent: { fileId, versionId, action: 'approve' } }
    }
    return
  }
  if (action.type === 'edit') { return { editor: artifactReviewStep(key, action.value) } }
  if (action.type === 'start') { return { editor: artifactReviewStep(key + 1, draft, true) } }
  const text = draft.trim()
  if (!text) { return }
  if (action.type === 'comment') {
    return { editor: artifactReviewStep(key + 1), intent: { fileId, versionId, action: 'comment', text } }
  }
  if (action.type === 'request-changes') {
    return { editor: artifactReviewStep(key + 1, draft), intent: { fileId, versionId, action: 'request-changes', reason: text } }
  }
}
