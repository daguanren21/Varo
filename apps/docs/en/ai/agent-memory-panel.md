# Agent Memory Panel

Show preferences the user has agreed to retain in Vue H5 or a Wevu mini program. Users can edit, pause, resume or request deletion after confirmation. The panel renders application-supplied entries and emits intents. It does not learn from conversations, persist, upload or share data.

## Installation

Choose one target and install the npm dependencies reported by the CLI. Neither the Agent SDK nor the full `agent-ui` suite is required.

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-memory-panel
pnpm dlx @varo-ui/cli add --target weapp components/agent-memory-panel
```

Both targets install `src/components/agent-ui/AgentMemoryPanel.vue` and `agent-memory-panel.types.ts`. The H5 source imports its styles. For mini programs, keep the adjacent `agent-memory-row.vue`. Follow [Wevu Registry](/en/guide/shadcn-mode) to configure `weapp.styles` for `app.vue`: load `varo.css` first, the button, card, icon and input styles next, and `varo-agent.css` last.

## API

| Prop       | Type                          | Behavior                                                                            |
| ---------- | ----------------------------- | ----------------------------------------------------------------------------------- |
| `entries`  | `readonly AgentMemoryEntry[]` | Required. Preserves input order. An empty array shows “暂无长期记忆” (no memories). |
| `disabled` | `boolean`                     | Disables the panel while keeping saved content and disabled buttons visible.        |
| `readonly` | `boolean`                     | Marks every entry as read-only and hides its actions.                               |

Each `AgentMemoryEntry` requires strings `id`, `revision`, `title`, `text` and a boolean `paused`. Use stable unique IDs and nonempty revisions. Supply a new revision whenever content or pause state changes. Duplicate or blank IDs and blank revisions prevent the panel from accepting actions.

Each entry can also specify `readonly`, `saving` and `error`. `saving: true` locks just that entry. Use safe, user-facing text for `error`. Paused entries can still be edited, resumed or deleted. Never pass private conversations, credentials, raw storage records or unsanitized errors.

`@intent` emits one `AgentMemoryIntent` per request:

| Action                                                        | Payload                                       |
| ------------------------------------------------------------- | --------------------------------------------- |
| Select “保存” (save) or “重试保存” (retry save) after editing | `{ kind: 'edit', id, revision, text }`        |
| Pause or resume                                               | `{ kind: 'pause' \| 'resume', id, revision }` |
| Select “删除” (delete), then “确认删除” (confirm deletion)    | `{ kind: 'delete', id, revision }`            |

The editor accepts up to 280 UTF-16 code units including surrounding whitespace. The submitted value is trimmed. Empty text and edits that leave the trimmed value unchanged cannot be saved. Canceling emits nothing; H5 also supports Escape to cancel editing or confirmation. Removing an entry, changing its ID or revision, disabling interactions or switching to read-only invalidates pending drafts and confirmations.

## Accepting changes in your application

Place this H5 example under `src/`. It updates only the current page. For mini programs, import `shallowRef` from `wevu` instead.

```vue
<script setup lang="ts">
import type { AgentMemoryEntry, AgentMemoryIntent } from './components/agent-ui/agent-memory-panel.types'
import { shallowRef } from 'vue'
import AgentMemoryPanel from './components/agent-ui/AgentMemoryPanel.vue'

const entries = shallowRef<AgentMemoryEntry[]>([
  { id: 'style', revision: 'v1', title: 'Response style', text: 'Lead with the conclusion.', paused: false },
  { id: 'date', revision: 'v1', title: 'Date format', text: 'Use year, month, day.', paused: true },
])
let version = 1

function apply(intent: AgentMemoryIntent) {
  const current = entries.value.find(item => item.id === intent.id && item.revision === intent.revision)
  if (!current || current.readonly || current.saving) { return }
  if (intent.kind === 'delete') {
    entries.value = entries.value.filter(item => item !== current)
    return
  }
  const next = { ...current, revision: `v${++version}` }
  if (intent.kind === 'edit') { next.text = intent.text }
  else { next.paused = intent.kind === 'pause' }
  entries.value = entries.value.map(item => item === current ? next : item)
}
</script>

<template>
  <AgentMemoryPanel :entries="entries" @intent="apply" />
</template>
```

For asynchronous changes, check the current user, permissions and revision before setting `saving: true` and clearing the previous error. Check that the request is still current before applying its result. On success, supply a new revision or remove the deleted entry. On failure, keep the original content and revision, clear `saving` and supply `error`. The user can revise the retained draft and retry. Failed deletions require fresh confirmation. Nothing retries automatically.

Your application owns opt-in, retention and the scope of future use. Exclude paused or deleted memories from subsequent context. A panel action alone does not affect any model or storage.
