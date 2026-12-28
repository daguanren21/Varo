# Agent Generative UI

`AgentGenerativeUI` displays a validated document on H5 and WeChat Mini Programs. It supports plain text, metrics, single-choice groups and named actions. Your application owns the selection and action allowlist. The component emits intents without executing model instructions.

## Installation

Choose one target and install the npm dependencies reported by the CLI. The component does not require TanStack AI, A2UI or the full `agent-ui` suite.

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-generative-ui
pnpm dlx @varo-ui/cli add --target weapp components/agent-generative-ui
```

Both targets install `src/components/agent-ui/AgentGenerativeUI.vue` and `agent-generative-ui.types.ts`. The H5 source imports its styles. For mini programs, keep `agent-generative-control.vue` next to the renderer and follow [Wevu Registry](/en/guide/shadcn-mode) to load `varo.css`, `varo-button.css` and `varo-agent.css` in that order through `weapp.styles` for `app.vue`.

## Preview a daily report

Place this H5 example under `src/`. For mini programs, import `shallowRef` from `wevu` and replace `p` with `text`. The application updates `selected` when the user picks a format. Only the explicitly permitted `preview` action can request a preview.

```vue
<script setup lang="ts">
import type { AgentGenerativeUIDocument, AgentGenerativeUIIntent, AgentGenerativeUISurface } from './components/agent-ui/agent-generative-ui.types'
import { shallowRef } from 'vue'
import AgentGenerativeUI from './components/agent-ui/AgentGenerativeUI.vue'

const card: AgentGenerativeUIDocument = {
  revision: 'r1',
  parts: [
    { type: 'metric', id: 'net', label: 'Net revenue', value: '¥252' },
    { type: 'text', id: 'note', text: 'Refunds have been deducted.' },
    { type: 'choice', id: 'format', label: 'Preview format', options: [{ id: 'brief', label: 'Summary' }, { id: 'detail', label: 'Details' }] },
    { type: 'action', id: 'show', label: 'Preview report', name: 'preview' },
  ],
}
const surface: AgentGenerativeUISurface = { id: 'report', status: 'ready', document: card }
const allowedActions = ['preview']
const selected = shallowRef({ format: 'brief' })
const receipt = shallowRef('')

function receive(intent: AgentGenerativeUIIntent) {
  if (surface.status !== 'ready' || intent.surfaceId !== surface.id || intent.revision !== card.revision) { return }
  if (intent.kind === 'choice' && intent.partId === 'format' && ['brief', 'detail'].includes(intent.value)) {
    selected.value = { format: intent.value }
    receipt.value = ''
  }
  if (intent.kind === 'action' && intent.partId === 'show' && intent.name === 'preview' && allowedActions.includes(intent.name)) {
    receipt.value = selected.value.format === 'detail' ? 'Gross ¥300, refunds ¥48, net ¥252.' : 'Net ¥252.'
  }
}
</script>

<template>
  <AgentGenerativeUI :surface="surface" :selected="selected" :allowed-actions="allowedActions" @intent="receive" />
  <p role="status">
    {{ receipt }}
  </p>
</template>
```

## API

| Prop             | Type                               | Behavior                                                                                                                       |
| ---------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `surface`        | `AgentGenerativeUISurface \| null` | Required. Includes `id`, `status` and an optional `document`. Pass `null` for the empty state.                                 |
| `selected`       | `Readonly<Record<string, string>>` | Choice part ID → option ID. Omit for no selection. Selecting the current option emits nothing.                                 |
| `allowedActions` | `readonly string[]`                | Names explicitly authorized by the application. All actions are disabled by default. Never derive this list from the document. |
| `disabled`       | `boolean`                          | Locks every interaction without changing the selection.                                                                        |

Each accepted click emits one `AgentGenerativeUIIntent` via `@intent`. A choice emits `{ kind: 'choice', surfaceId, revision, partId, value }`, where `value` is the option ID. An action emits `{ kind: 'action', surfaceId, revision, partId, name }`. Neither includes labels, a selection snapshot or arbitrary arguments.

Replace snapshots rather than mutating them. Change `revision` whenever the document changes. Reset the corresponding selection and results when switching surfaces or revisions. A delayed click cannot target a replacement control. Before acting, check the current revision, target part and permissions again. The application handles confirmation, authorization and idempotency for side effects.

## Document validation

`AgentGenerativeUIDocument` contains only `revision` and `parts`. Import `isAgentGenerativeUIDocument(value)` from `agent-generative-ui.types.ts` to narrow unknown JSON to this type. The component also validates the entire document before display. An invalid part prevents all content and controls from rendering.

- `parts` contains 1–12 parts. Each has `type` and `id`, plus only the fields listed below.
- Surface, part and option IDs, revisions and action names are strings of 1–64 characters. Start with an ASCII letter or digit; subsequent characters may also include `_` and `-`. `prototype` and names on `Object.prototype` are reserved. Part and option IDs must be unique across the document.
- Display strings cannot be blank. Use letters, numbers, spaces, common punctuation and symbols such as currency and percent signs. Do not send URLs, code, HTML, templates, bindings or extra properties. Length limits use JavaScript string length.

| `type`   | Additional fields                                                                                          |
| -------- | ---------------------------------------------------------------------------------------------------------- |
| `text`   | `text`: up to 256 characters.                                                                              |
| `metric` | `label` and `value`: strings of up to 48 characters each.                                                  |
| `choice` | `label`: up to 48 characters. `options`: 1–6 entries shaped as `{ id, label }`, with the same label limit. |
| `action` | `label`: up to 48 characters. `name`: the name checked against the allowlist.                              |

## Using TanStack AI

If your application uses `@tanstack/ai-client`, call `genUiSurfaces` with the complete message list and an adapter implementing `client.extractSurfaces` whenever messages change. The adapter folds updates by surface ID and maps protocol data into the Varo document above. Pass the matching `GenUISurface` as `surface`, not the SDK or a network connection.

```ts
import type { GenUIAdapter, GenUIMessageLike } from '@tanstack/ai-client'
import { genUiSurfaces } from '@tanstack/ai-client'

export function currentReport(adapter: GenUIAdapter<unknown, unknown>, messages: readonly GenUIMessageLike[]) {
  return genUiSurfaces({ adapter, messages }).find(item => item.id === 'report') ?? null
}
```

`streaming` shows progress only. `ready` validates and displays the document. `error` and `cancelled` show only a failure or stop notice, even if the adapter retains the previous document. The component never displays `issues` or `extra`. Remove sensitive data before passing a surface to the UI.

This component uses the TanStack surface lifecycle. It does not implement the A2UI protocol. For precompiled catalogs, sessions and data binding on WeChat, install [Agent A2UI](/en/ai/agent-a2ui) separately.
