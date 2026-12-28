# Agent Checkpoint

Display checkpoints in the order supplied by your application. Users preview a summary, choose “从此处重新开始” (restart here), then select “确认恢复” (confirm restore) to send a request. Switching previews or selecting “取消恢复” (cancel restore) leaves progress unchanged.

## Installation

Choose one target and install the npm dependencies reported by the CLI. Neither the Agent SDK nor the full `agent-ui` suite is required.

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-checkpoint
pnpm dlx @varo-ui/cli add --target weapp components/agent-checkpoint
```

Both targets install `src/components/agent-ui/AgentCheckpoint.vue` and `agent-checkpoint.types.ts`. The H5 source imports its styles. For mini programs, keep the adjacent row component and follow [Wevu Registry](/en/guide/shadcn-mode) to load `varo.css`, `varo-button.css` and `varo-agent.css` in that order through `weapp.styles` for `app.vue`.

## API

| Prop          | Type                             | Behavior                                                                                |
| ------------- | -------------------------------- | --------------------------------------------------------------------------------------- |
| `checkpoints` | `readonly AgentCheckpointItem[]` | Required. Preserves input order and displays an empty state for an empty array.         |
| `currentId`   | `string`                         | Marks the current checkpoint. It can be inspected but not restored. Omit for no marker. |
| `disabled`    | `boolean`                        | Disables preview and restore actions.                                                   |
| `restoring`   | `boolean`                        | Shows progress and locks actions.                                                       |
| `error`       | `string`                         | Displays an application-supplied error without automatically retrying.                  |

Each `AgentCheckpointItem` requires string fields `id`, `title`, `timeLabel`, `summary` and `revision`. Use unique, stable IDs and change the revision when snapshot content changes. Supply a safe plain-text summary, never a raw snapshot or secrets. Only `restorable: true` opts in to restore requests. `disabled: true` disables that row.

`@restore` emits one `AgentCheckpointIntent` per confirmation: `{ id, revision }`. Changing the revision or `currentId`, removing the item or revoking eligibility invalidates pending confirmation. On H5, Escape cancels confirmation; press it again to close the preview.

## Restoring a local draft

Use this H5 example under `src/`. For mini programs, import `shallowRef` from `wevu` and replace `p` with `text`. The application keeps the draft body private and only passes display metadata and identifiers to the component.

```vue
<script setup lang="ts">
import type { AgentCheckpointIntent, AgentCheckpointItem } from './components/agent-ui/agent-checkpoint.types'
import { shallowRef } from 'vue'
import AgentCheckpoint from './components/agent-ui/AgentCheckpoint.vue'

const saved: (AgentCheckpointItem & { body: string })[] = [
  { id: 'a', revision: 'a1', title: 'Draft', timeLabel: '09:20', summary: 'Action items only.', restorable: true, body: 'Check stock levels.' },
  { id: 'b', revision: 'b1', title: 'Review', timeLabel: '10:00', summary: 'Added a deadline.', restorable: true, body: 'Check stock levels by Friday.' },
]
const checkpoints = saved.map(({ body, ...item }) => item)
const draft = shallowRef(saved[1])

function restore({ id, revision }: AgentCheckpointIntent) {
  const next = saved.find(item => item.id === id && item.revision === revision)
  if (!next || next.id === draft.value.id || next.restorable !== true || next.disabled) { return }
  draft.value = next
}
</script>

<template>
  <p>{{ draft.body }}</p>
  <AgentCheckpoint :checkpoints="checkpoints" :current-id="draft.id" @restore="restore" />
</template>
```

Your application performs asynchronous recovery. Check the active run, revision and permissions, then set `restoring` and clear the previous error. Before applying a result, verify that the request still belongs to the active run. Update real state and `currentId` only on success. On failure, keep the original progress, set `error` and clear `restoring` so the user can retry from the preview with a fresh confirmation. The component does not read storage, execute rollback or undo external actions.
