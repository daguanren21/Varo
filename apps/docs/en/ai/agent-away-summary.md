# Agent Away Summary

`AgentAwaySummary` displays task update counts supplied by your application. Mark as read (`标为已读`) only sends a request. If you already have timestamped tasks, use the [Task Center](/en/ai/agent-task-center) to derive the summary and filter the task list.

## Installation

Choose one target, then install the npm dependencies reported by the CLI. This standalone component only needs the button, card and their dependencies. No inbox, chat UI or Agent SDK is required.

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-away-summary
pnpm dlx @varo-ui/cli add --target weapp components/agent-away-summary
```

Let Tailwind scan `src/components/agent-ui/`. H5 source imports dependency styles. In mini programs, follow [Wevu Registry](/en/guide/shadcn-mode) to load `varo.css`, `varo-button.css` and `varo-card.css` globally in `app.vue`, with `varo.css` first. In WeChat, enable `weapp.vue.template.nativeSlotContext` and `scopedSlotsRequireProps` and keep the default attached setup.

## API

- `summary: AgentAwaySummaryData | null`: required. `watermark` is the latest update timestamp among the included tasks, a safe integer in Unix milliseconds. `pending` counts queued tasks and those awaiting input or approval, `failed` counts failures, `running` counts running tasks, and `completed` counts finished tasks. Use nonnegative safe integers, count each task once and omit cancelled tasks.
- `disabled?: boolean`: suppresses read requests without hiding counts.
- `acknowledging?: boolean`: pass `true` while saving to disable Mark as read and ignore repeat taps. Counts can still change. Release the lock when the request settles and keep the summary available for retry on failure. Releasing the lock does not override `disabled`.
- `@acknowledge(watermark: number)`: emits only the displayed summary's `watermark`. A delayed click from the old button is ignored if the timestamp or counts change. Clicking does not clear the summary.

The card stays hidden for `null`, all-zero counts or invalid data. It does not read the clock or storage, execute tasks or grant permissions.

## Accept the displayed summary

Place this example under `src/`. For Wevu, import `shallowRef` from `wevu`. Your application clears the matching summary after accepting the request. If updates arrive while you persist a read, remove only changes through the accepted timestamp and keep the later ones.

```vue
<script setup lang="ts">
import type { AgentAwaySummaryData } from './components/agent-ui/agent-away-summary.types'
import { shallowRef } from 'vue'
import AgentAwaySummary from './components/agent-ui/AgentAwaySummary.vue'

const summary = shallowRef<AgentAwaySummaryData | null>({
  watermark: 1735689720000,
  pending: 2,
  failed: 0,
  running: 1,
  completed: 3,
})

function acknowledge(watermark: number) {
  if (summary.value?.watermark === watermark) { summary.value = null }
}
</script>

<template>
  <AgentAwaySummary :summary="summary" @acknowledge="acknowledge" />
</template>
```
