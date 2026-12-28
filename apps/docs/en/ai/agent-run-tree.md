# Agent Run Tree

`AgentRunTree` shows agents, subagents and tool calls in a collapsible list. Your application supplies a read-only snapshot. Users expand branches to inspect progress and choose **查看** to request details. The component does not execute tasks or consume SDK events.

## Install independently

Choose one target and install the npm dependencies listed by the CLI. The full `agent-ui` suite is not required.

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-run-tree
pnpm dlx @varo-ui/cli add --target weapp components/agent-run-tree
```

Include `src/components/agent-ui` in Tailwind's scan. H5 source imports the required CSS. For mini programs, load `varo.css`, `varo-button.css` and `varo-agent.css` from `src/styles/` globally in that order. See [Wevu Registry](/en/guide/shadcn-mode).

## Select a node

Place this example directly under `src/`. For mini programs, import `shallowRef` from `wevu` instead of `vue`. Expand **Check sources** to see the tool it called.

```vue
<script setup lang="ts">
import type { AgentRunNode } from './components/agent-ui/agent-run-tree.types'
import { shallowRef } from 'vue'
import AgentRunTree from './components/agent-ui/AgentRunTree.vue'

const nodes: readonly AgentRunNode[] = [
  { id: 'brief', kind: 'agent', title: 'Write a brief', status: 'running' },
  { id: 'check', parentId: 'brief', kind: 'agent', title: 'Check sources', status: 'waiting' },
  { id: 'lookup', parentId: 'check', kind: 'tool', title: 'Search documents', status: 'completed', summary: 'Found three reports', durationMs: 860 },
]
const selectedId = shallowRef('')

function select(id: string) {
  if (nodes.some(node => node.id === id)) { selectedId.value = id }
}
</script>

<template>
  <AgentRunTree :nodes="nodes" :selected-id="selectedId" @select="select" />
</template>
```

## API

| Prop or event | Contract                                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `nodes`       | Required `readonly AgentRunNode[]`. An empty array shows the empty state.                                                |
| `selectedId?` | `string` ID accepted by the application. Only marks a visible node; it never expands ancestors.                          |
| `disabled?`   | `boolean`, default `false`. Blocks expansion, collapse and detail requests without hiding progress.                      |
| `@select(id)` | **查看** emits one `string` ID. Recheck the current run and permissions before showing details or updating `selectedId`. |

Import `AgentRunNode` from `agent-run-tree.types.ts`:

| Field                     | Contract                                                                                           |
| ------------------------- | -------------------------------------------------------------------------------------------------- |
| `id`, `title`             | Nonblank strings. IDs must be unique in each snapshot and stable across updates.                   |
| `parentId?`               | `string` ID of a node in the same snapshot. Omit for roots. Multiple roots are allowed.            |
| `kind`                    | `agent` or `tool`. A non-root agent is labeled as a subagent.                                      |
| `status`                  | `queued`, `running`, `waiting`, `completed`, `failed` or `cancelled`. Each state has a text label. |
| `summary?`, `durationMs?` | Display-safe text and a finite nonnegative duration in milliseconds. Zero is displayed.            |

## Update the snapshot

Siblings follow input order, even if a child appears before its parent. Root branches start expanded; nested branches start collapsed. Collapsing an ancestor, reordering nodes or updating progress preserves branch state. Removing a node or all its children clears its expansion state.

Replace the array with a complete snapshot. Duplicate or blank IDs, blank titles, missing parents and cycles produce an error instead of a partial tree. Pass only approved display fields. Do not include raw tool arguments, results, credentials or private reasoning.
