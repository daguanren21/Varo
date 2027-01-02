import type { AgentArtifactItem } from '../agent-ui/advanced-types'
import type { AgentArtifactReviewIntent, AgentArtifactReviewRecord, AgentArtifactReviewTarget, AgentArtifactSelection } from '../agent-ui/agent-artifact-review.types'
import type { AgentDiffLine, AgentFileDiffLabels } from '../agent-ui/file-diff'

export interface AgentArtifactVersion extends AgentArtifactReviewRecord {
  id: string
  label: string
  content: string
  diff: AgentDiffLine[]
}

export interface AgentArtifactFile {
  id: string
  name: string
  kind: 'code' | 'document'
  language?: string
  versions: readonly AgentArtifactVersion[]
}

export interface AgentArtifactWorkspaceProps {
  files: readonly AgentArtifactFile[] | null
  selection?: AgentArtifactSelection | null
  disabled?: boolean
  busy?: boolean
}

export type ArtifactView = 'content' | 'diff' | 'full'

export interface ArtifactPreview {
  key: string
  filename: string
  artifact: AgentArtifactItem
  diff: AgentDiffLine[]
  target: AgentArtifactReviewTarget
}

export interface ArtifactChoice {
  id: string
  key: string
  label: string
  selected: boolean
  disabled: boolean
  variant: 'outline' | 'ghost'
  destination: AgentArtifactSelection | 'content' | 'diff' | null
}

export interface ArtifactChoiceGroup {
  label: string
  choices: ArtifactChoice[]
}

export const artifactDiffLabels: Partial<AgentFileDiffLabels> = {
  additions: '行新增',
  deletions: '行删除',
  collapse: '收起差异',
  expand: '展开差异',
  empty: '暂无差异',
  line: '行',
  unchanged: '行未更改',
}

export function artifactPreview(files: readonly AgentArtifactFile[], selection?: AgentArtifactSelection | null): ArtifactPreview | null {
  const file = selection == null ? files.find(item => item.versions.length) : files.find(item => item.id === selection.fileId)
  if (!file?.id) { return null }
  const version = selection == null ? file.versions[0] : file.versions.find(item => item.id === selection.versionId)
  if (!version?.id) { return null }
  const key = JSON.stringify([file.id, version.id])
  const title = `${file.name} · ${version.label}`
  return {
    key,
    filename: file.name,
    // Whitelist local fields: AgentArtifact also accepts image sources and URLs.
    artifact: { id: key, title, kind: file.kind, language: file.language, content: version.content },
    diff: version.diff,
    target: { fileId: file.id, versionId: version.id, title, annotations: version.annotations, review: version.review },
  }
}

export function artifactChoiceGroups(files: readonly AgentArtifactFile[], preview: ArtifactPreview | null, view: ArtifactView, locked: boolean): ArtifactChoiceGroup[] {
  const groups: ArtifactChoiceGroup[] = []
  const current = preview?.target
  const scope = JSON.stringify([preview?.key, view])
  function choice(group: string, id: string, label: string, selected: boolean, destination: ArtifactChoice['destination']): ArtifactChoice {
    return {
      id,
      key: `${scope}:${group}:${JSON.stringify(destination ?? id)}`,
      label,
      selected,
      disabled: locked || !destination,
      variant: selected ? 'outline' : 'ghost',
      destination,
    }
  }
  const choices: ArtifactChoice[] = []
  let versions: readonly AgentArtifactVersion[] = []
  for (const file of files) {
    const first = file.versions[0]
    const selected = current?.fileId === file.id
    if (selected) { versions = file.versions }
    choices.push(choice('file', file.id, file.name, selected, first ? { fileId: file.id, versionId: first.id } : null))
  }
  if (choices.length) { groups.push({ label: '文件', choices }) }
  if (current) {
    groups.push({
      label: '版本',
      choices: versions.map(version => choice('version', version.id, version.label, current.versionId === version.id, { fileId: current.fileId, versionId: version.id })),
    }, {
      label: '视图',
      choices: [choice('view', 'content', '内容', view !== 'diff', 'content'), choice('view', 'diff', '差异', view === 'diff', 'diff')],
    })
  }
  return groups
}

export function artifactDestination(groups: ArtifactChoiceGroup[], key: string) {
  for (const group of groups) {
    const choice = group.choices.find(item => item.key === key)
    if (choice && !choice.disabled && !choice.selected) { return choice.destination }
  }
}

export function isCurrentArtifactReview(preview: ArtifactPreview | null, intent: AgentArtifactReviewIntent) {
  const target = preview?.target
  return target?.review.status === 'pending' && target.fileId === intent.fileId && target.versionId === intent.versionId
    && (intent.action === 'approve' || (intent.action === 'comment' ? Boolean(intent.text.trim()) : Boolean(intent.reason.trim())))
}
