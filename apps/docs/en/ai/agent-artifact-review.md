# Agent Artifact Review

Use `AgentArtifactReview` to collect annotations and a decision for **one version of one file**. The application supplies a snapshot, validates the request and returns the accepted result. For file selection, text previews and diffs, install [Artifact Workspace](/en/ai/agent-artifact-workspace) instead. It already includes this component.

## Installation

Choose one target and install the npm dependencies reported by the CLI. Standalone review does not require an Agent SDK, chat UI or diff viewer.

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-artifact-review
pnpm dlx @varo-ui/cli add --target weapp components/agent-artifact-review
```

Both targets install `src/components/agent-ui/AgentArtifactReview.vue` and `agent-artifact-review.types.ts`. Let Tailwind scan `src/components/`. H5 source imports dependency styles. For WeChat, follow [Wevu Registry](/en/guide/shadcn-mode) to configure `weapp.styles` for `app.vue`, with `varo.css` first, then component styles and `varo-agent.css`. Keep the default attached setup and enable `weapp.vue.template.nativeSlotContext` and `scopedSlotsRequireProps`.

## API

- `target: AgentArtifactReviewTarget | null`: supply `fileId`, `versionId`, `title`, `annotations` and `review`. Use a title that identifies the file and version during confirmation. Both IDs must be nonempty strings. Give changed content a new version ID. `null` hides the panel. Changing either ID clears the draft and cancels confirmation.
- `annotations: readonly AgentArtifactAnnotation[]`: provide `{ id, author, text }` in display order. All fields are strings; `id` is unique within a version. Annotations render as plain text.
- `review: AgentArtifactReviewState`: `{ status: 'pending' }` allows review. `{ status: 'approved' }` and `{ status: 'changes-requested', reason: string }` are read-only. Only the host can change the displayed decision.
- `disabled?: boolean`, `busy?: boolean`: either blocks editing and submission and cancels an open confirmation. Use `busy` while submitting. Approval requires a fresh confirmation after unlocking.

`@review` sends one `AgentArtifactReviewIntent` object. Each includes `{ fileId, versionId }` and the following fields, discriminated by `action`:

| Action                            | Additional fields                       | Requirement                                                                             |
| --------------------------------- | --------------------------------------- | --------------------------------------------------------------------------------------- |
| Add annotation (`添加批注`)       | `{ action: 'comment', text }`           | Nonempty trimmed text. Sending clears the input without changing the decision.          |
| Request changes (`要求修改`)      | `{ action: 'request-changes', reason }` | Enter a nonempty reason in `评审意见`. The component trims it before emitting.          |
| Approve (`通过版本` → `确认通过`) | `{ action: 'approve' }`                 | Only the second tap emits. Cancelling emits nothing. Unsent draft text is not included. |

## Accept a review in the host

Place this example under `src/`. For Wevu, import `shallowRef` from `wevu`. This example only updates the current version in memory. In production, check authorization, version identity and pending status, set `busy` during persistence and verify the request and version again before applying an asynchronous result. Review requests never execute tools, publish content or modify files.

```vue
<script setup lang="ts">
import type { AgentArtifactReviewIntent, AgentArtifactReviewTarget } from './components/agent-ui/agent-artifact-review.types'
import { shallowRef } from 'vue'
import AgentArtifactReview from './components/agent-ui/AgentArtifactReview.vue'

const target = shallowRef<AgentArtifactReviewTarget>({
  fileId: 'report',
  versionId: 'v2',
  title: 'Report.md · V2',
  annotations: [],
  review: { status: 'pending' },
})

function accept(intent: AgentArtifactReviewIntent) {
  const current = target.value
  if (current.fileId !== intent.fileId || current.versionId !== intent.versionId || current.review.status !== 'pending') { return }
  if (intent.action === 'comment') {
    const note = { id: String(current.annotations.length), author: 'Me', text: intent.text }
    target.value = { ...current, annotations: [...current.annotations, note] }
    return
  }
  target.value = {
    ...current,
    review: intent.action === 'approve' ? { status: 'approved' } : { status: 'changes-requested', reason: intent.reason },
  }
}
</script>

<template>
  <AgentArtifactReview :target="target" @review="accept" />
</template>
```
