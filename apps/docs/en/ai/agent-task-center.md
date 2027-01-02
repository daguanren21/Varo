# Agent Task Center Block

Use `AgentTaskCenter` to show an [Away Summary](/en/ai/agent-away-summary) above the [Agent Inbox](/en/ai/agent-inbox). Your application supplies task snapshots and the last read time. Opening a task, requesting a retry or filtering never marks updates as read.

## Installation

Choose one target, then install the npm dependencies reported by the CLI. The Block includes both independent units. No Agent SDK or chat UI is required.

```bash
pnpm dlx @varo-ui/cli add --target h5 blocks/agent-task-center
pnpm dlx @varo-ui/cli add --target weapp blocks/agent-task-center
```

Both targets install `src/components/blocks/agent-task-center.vue` and `agent-task-center.types.ts`. Let Tailwind scan `src/components/`. H5 source imports dependency styles. For WeChat, follow [Wevu Registry](/en/guide/shadcn-mode) to configure `weapp.styles` for `app.vue` with `varo.css` first, followed by button and card styles. Set `weapp.vue.template.nativeSlotContext: true` and `scopedSlotsRequireProps: true` and keep the default attached setup.

## API

- `tasks`: required `readonly AgentCenterTask[]`. `AgentCenterTask` extends `AgentInboxTask` with `updatedAt: number` in Unix milliseconds. Supply one latest record per stable, unique `id`, not a history of transitions.
- `since?: number`: last read timestamp in Unix milliseconds. Omit it for the inbox alone; `0` is a valid cutoff. Only `updatedAt > since` counts. Timestamps must be safe integers. An invalid `since` hides the summary; an invalid `updatedAt` excludes that task from the summary.
- `disabled?: boolean`: blocks marking as read, opening and retrying, not filtering. A task's own `disabled` flag only locks that row.
- `filter?: InboxFilter` and `@update:filter(filter: InboxFilter)`: use the [inbox filters](/en/ai/agent-inbox). Omit `filter` for local selection starting at `all`. In controlled mode the selection changes only when your application supplies the new value. Both modes emit the event when the user selects a different filter.
- `pendingIds?: readonly string[]`: pass in-flight task IDs via `:pending-ids` to lock Open, Review approval and Retry for those rows only. Mark as read remains available.
- `acknowledging?: boolean`: set to `true` while saving a read request. This locks only Mark as read, not filters or task actions. Update `since` on success, keep it unchanged on failure and release the lock in either case.
- `@open(id: string)` and `@retry(id: string)`: follow the inbox rules. Review approval (`查看审批`) only requests opening a task. Retry requires a failed task with `retryable: true`. Your application rechecks permissions and executes any actions.
- `@acknowledge(watermark: number)`: only requested by Mark as read (`标为已读`). The value is the largest `updatedAt` in the displayed summary, not the click time. Advance `since` after accepting it. The Block neither stores the read state nor modifies tasks.

Counts use the [inbox categories](/en/ai/agent-inbox), including queued tasks under Pending. The summary covers only updates after `since`, including disabled tasks. The inbox filters the entire list, so summary counts are not filter buttons. Cancelled tasks appear under All but do not contribute to counts or the watermark. No matching changes means no summary.

## Accept a read request

Place this example under `src/`. For Wevu, import `shallowRef` from `wevu` and replace `p` with `text`. It only records action requests. When persisting read state asynchronously, scope it to the user and task set and advance only to the received timestamp. Using the current time could hide later changes.

```vue
<script setup lang="ts">
import type { InboxFilter } from './components/blocks/agent-inbox.types'
import type { AgentCenterTask } from './components/blocks/agent-task-center.types'
import { shallowRef } from 'vue'
import AgentTaskCenter from './components/blocks/agent-task-center.vue'

const since = shallowRef(1735689600000)
const filter = shallowRef<InboxFilter>('all')
const tasks: readonly AgentCenterTask[] = [
  { id: 'review', title: 'Publish report', status: 'needs-approval', updatedAt: 1735689660000 },
  { id: 'load', title: 'Load sources', status: 'failed', retryable: true, updatedAt: 1735689720000 },
]
const request = shallowRef('')

function record(action: 'open' | 'retry', id: string) {
  request.value = action === 'open' ? `Open task: ${id}` : `Retry requested: ${id}`
}

function acknowledge(watermark: number) {
  since.value = Math.max(since.value, watermark)
}
</script>

<template>
  <AgentTaskCenter
    :tasks="tasks" :since="since"
    :filter="filter" @update:filter="filter = $event"
    @open="record('open', $event)"
    @retry="record('retry', $event)"
    @acknowledge="acknowledge"
  />
  <p v-if="request" role="status">
    {{ request }}
  </p>
</template>
```
