# Agent Artifact Workspace Block

Use `AgentArtifactWorkspace` to choose a file and version, read code or a report, inspect a unified diff and review the selected version in a single column. The application supplies files, diffs, annotations and decisions. The workspace does not read files from disk, fetch URLs, run code or interpret content as HTML or Markdown.

## Installation

Choose a target and install the npm dependencies reported by the CLI. The Block includes `agent-advanced` and [Artifact Review](/en/ai/agent-artifact-review). It does not require the full `agent-ui` suite, a chat UI or an Agent SDK. Install the review component alone if you only need feedback and decisions.

```bash
pnpm dlx @varo-ui/cli add --target h5 blocks/agent-artifact-workspace
pnpm dlx @varo-ui/cli add --target weapp blocks/agent-artifact-workspace
```

Both targets install `src/components/blocks/agent-artifact-workspace.vue` and `agent-artifact-workspace.types.ts`. Let Tailwind scan `src/components/`. H5 source imports dependency styles. For WeChat, follow [Wevu Registry](/en/guide/shadcn-mode) to configure `weapp.styles` for `app.vue`, with `varo.css` first, then component styles and `varo-agent.css`. Keep the default attached setup and enable `weapp.vue.template.nativeSlotContext` and `scopedSlotsRequireProps`.

## API

- `files: readonly AgentArtifactFile[] | null`: each file has a unique `id`, `name`, `kind: 'code' | 'document'`, optional `language` and `versions`. Files with no versions cannot be selected. `null` or an empty array displays an empty state.
- Each `AgentArtifactVersion` has `id`, `label`, `content`, `diff`, `annotations` and `review`. Use stable nonempty string IDs. Version IDs must be unique within each file. Assign a new version ID when content changes. Different files can each have a `v1`.
- `diff: AgentDiffLine[]`: precomputed by the application. The type is in `src/components/agent-ui/file-diff.ts`. Each line has `content`, `type: 'context' | 'add' | 'remove' | 'hunk'` and optional `oldNumber`, `newNumber` and `id`. Supply complete lines or `[]` for no changes. The workspace does not compute patches or fetch collapsed lines.
- `selection?: AgentArtifactSelection | null`: `{ fileId, versionId }`. Omit it or pass `null` for local selection, initially the first version of the first file with versions. Pass an object for controlled selection and update `selection` in response to `@select`. An unavailable selection hides review until you select an available file.
- `@select`: sends one `{ fileId, versionId }` only when requesting a different file or version. Switching files selects that file's first version. An actual selection change returns to Content and clears the previous draft and confirmation.
- `@review`: sends an `AgentArtifactReviewIntent` with both IDs. `comment` includes `text`, `request-changes` requires a nonempty `reason`, and `approve` requires confirmation. See [Artifact Review](/en/ai/agent-artifact-review) for `annotations`, `review` and how to apply results. `disabled` or `busy` blocks selection changes and review submission.

Content (`内容`) uses `AgentArtifact` for literal text. Open (`打开`) expands the full text locally, hiding and disabling review until you return (`返回预览`). Diff (`差异`) uses `AgentFileDiff` in unified mode with long lines wrapped and independent accept/reject controls removed. Opening content, changing views or selecting a diff line never requests a review.

## Controlled selection and version isolation

Place this example under `src/`. For Wevu, import `computed` and `shallowRef` from `wevu`. Always match both IDs after switching files or versions. The example only updates local data. Authorization, asynchronous persistence, stale-result validation and publication belong to the host.

```vue
<script setup lang="ts">
import type { AgentArtifactReviewIntent, AgentArtifactSelection } from './components/agent-ui/agent-artifact-review.types'
import type { AgentArtifactFile, AgentArtifactVersion } from './components/blocks/agent-artifact-workspace.types'
import { computed, shallowRef } from 'vue'
import AgentArtifactWorkspace from './components/blocks/agent-artifact-workspace.vue'

const selection = shallowRef<AgentArtifactSelection>({ fileId: 'report', versionId: 'v2' })
const versions = shallowRef<AgentArtifactVersion[]>([
  {
    id: 'v2',
    label: 'V2',
    content: 'Net: 252',
    annotations: [],
    review: { status: 'pending' },
    diff: [{ type: 'remove', content: 'Net: 300' }, { type: 'add', content: 'Net: 252' }],
  },
  {
    id: 'v1',
    label: 'V1',
    content: 'Net: 300',
    annotations: [],
    review: { status: 'pending' },
    diff: [{ type: 'add', content: 'Net: 300' }],
  },
])
const files = computed<AgentArtifactFile[]>(() => [
  { id: 'report', name: 'Report.md', kind: 'document', versions: versions.value },
])

function review(intent: AgentArtifactReviewIntent) {
  if (intent.fileId !== selection.value.fileId || intent.versionId !== selection.value.versionId) { return }
  versions.value = versions.value.map((item): AgentArtifactVersion => {
    if (item.id !== intent.versionId || item.review.status !== 'pending') { return item }
    if (intent.action === 'comment') {
      const note = { id: String(item.annotations.length), author: 'Me', text: intent.text }
      return { ...item, annotations: [...item.annotations, note] }
    }
    return { ...item, review: intent.action === 'approve' ? { status: 'approved' } : { status: 'changes-requested', reason: intent.reason } }
  })
}
</script>

<template>
  <AgentArtifactWorkspace :files="files" :selection="selection" @select="selection = $event" @review="review" />
</template>
```
