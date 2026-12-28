# Agent Context Meter

`AgentContextMeter` displays token counts supplied by your application. Select the usage pill to expand the H5 panel or open the mini program's bottom drawer. The component neither estimates tokens nor runs compaction.

## Install independently

Choose one target and install the npm dependencies listed by the CLI. The full `agent-ui` suite is not required.

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-context-meter
pnpm dlx @varo-ui/cli add --target weapp components/agent-context-meter
```

Include `src/components/agent-ui` in Tailwind's scan. H5 source imports component CSS. For mini programs, load `varo.css`, `varo-button.css` and `varo-drawer.css` from `src/styles/` globally, with `varo.css` first. See [Wevu Registry](/en/guide/shadcn-mode).

## Usage and actions

| Input or event             | Contract                                                                                                                                                                                       |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `segments`                 | Required `readonly AgentContextSegment[]`. Each entry is `{ id: string, label: string, tokens: number }`. IDs must be unique. IDs and labels must be nonblank. An empty array means zero used. |
| `limit?`                   | Token capacity. Omit it for unknown capacity; the total is still shown. `0` means no capacity. Neither case shows a percentage.                                                                |
| `warnAt?`, `dangerAt?`     | Ratios, defaulting to `0.8` and `0.95`. Require `0 ≤ warnAt < dangerAt ≤ 1`. Warnings start at the unrounded thresholds. Over-budget usage shows the exact excess.                             |
| `compactable?`             | Set to `true` to show the compact action. Zero usage or invalid data prevents requests.                                                                                                        |
| `compacting?`, `disabled?` | Block requests without blocking inspection or dismissal.                                                                                                                                       |
| `error?`                   | Application-provided error text. No automatic retry. Users can request compaction again if the action remains enabled.                                                                         |
| `@compact()`               | No payload. A request never changes usage or clears an error.                                                                                                                                  |

Token counts, their sum and any supplied `limit` must be nonnegative safe integers. Invalid entries, duplicate IDs and overflow suppress the entire sum rather than displaying a partial count. Invalid limits or thresholds are reported in the details without discarding valid counts.

## Forward a request from a thread component

This example lives directly under `src/`. Supply the current thread snapshot, for example `segments: [{ id: 'history', label: 'Conversation history', tokens: 84000 }]`.

```vue
<script setup lang="ts">
import type { AgentContextSegment } from './components/agent-ui/agent-context-meter.types'
import AgentContextMeter from './components/agent-ui/AgentContextMeter.vue'

const props = defineProps<{
  thread: {
    id: string
    segments: readonly AgentContextSegment[]
    limit?: number
    compactable: boolean
    compacting: boolean
    error?: string
  }
}>()
const emit = defineEmits<{ compactThread: [id: string] }>()

function requestCompact() {
  const thread = props.thread
  if (thread.compactable && !thread.compacting) { emit('compactThread', thread.id) }
}
</script>

<template>
  <AgentContextMeter
    :segments="thread.segments"
    :limit="thread.limit"
    :compactable="thread.compactable"
    :compacting="thread.compacting"
    :error="thread.error"
    @compact="requestCompact"
  />
</template>
```

Recheck the active thread and permissions before accepting a request. Set `compacting` while processing it. Replace `segments` only after receiving a valid result for the current thread. On failure, keep the previous counts and supply an `error` safe to display.
