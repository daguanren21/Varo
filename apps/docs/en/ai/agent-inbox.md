# Agent Inbox Block

Filter tasks, review approvals and request retries in Vue H5 or Wevu mini programs. Your application owns task snapshots, permissions and results. Opening an approval neither grants permission nor executes an action.

## Installation

Choose one target, then install the npm dependencies reported by the CLI. No Agent SDK or other Agent unit is required.

```bash
pnpm dlx @varo-ui/cli add --target h5 blocks/agent-inbox
pnpm dlx @varo-ui/cli add --target weapp blocks/agent-inbox
```

Both targets install `src/components/blocks/agent-inbox.vue` and `agent-inbox.types.ts`, plus `VCard`, `VButton` and their theme. H5 source imports dependency styles. For mini programs, follow [Wevu Registry](/en/guide/shadcn-mode) to configure `weapp.styles` for `app.vue` with `varo.css` first. Do not import global styles into local WXSS. In WeChat, set `weapp.vue.template.nativeSlotContext: true` and `scopedSlotsRequireProps: true` and retain default attached setup.

## API and filtering

- `tasks`: required `readonly AgentInboxTask[]`. Each row needs a stable, unique `id`, a distinguishable `title` and a `status`. Optional fields: `summary`, `detail`, `retryable` and `disabled`.
- `title`: defaults to `任务收件箱` (Task inbox). `disabled` blocks task actions, not filtering. A task's own `disabled` flag locks just that row.
- `filter?: InboxFilter`: one of `all`, `pending`, `running`, `failed` or `completed`. Omit it for local filtering starting at `all`. When supplied, the selection changes only when your application updates the prop.
- `@update:filter(filter: InboxFilter)`: emitted in either mode when the user selects a different filter. Selecting the active filter does nothing.
- `pendingIds?: readonly string[]`: pass in-flight task IDs via `:pending-ids`. This locks Open, Review approval and Retry only for those rows, without changing status, counts or filters. Add each ID when its request starts and remove it when the request settles.
- `@open`: emits only the task ID. `needs-approval` rows show `查看审批` (Review approval); other rows show `打开` (Open). No grant event is emitted.
- `@retry`: emits only the task ID. Retry appears only for `status === 'failed'` and `retryable === true`. Before emitting, the Block checks the latest visible task and disabled state. It never transitions tasks itself.

Pending (`待处理`) includes `queued`, `needs-input` and `needs-approval`, independently of `pendingIds`. Running, Failed and Completed match `running`, `failed` and `completed`; `cancelled` appears only under All. The five counts describe the whole snapshot, including disabled tasks. Filtering preserves order. An empty snapshot displays `暂无任务` (No tasks); a filter with no matches displays `当前筛选下暂无任务` (No matching tasks).

## Review-only example

This H5 page under `src/` records requests without executing tasks. In Wevu, import `ref` from `wevu` and replace `p` with `text`. In production, recheck permissions before acting and supply a new snapshot only after receiving a result.

```vue
<script setup lang="ts">
import type { AgentInboxTask, InboxFilter } from './components/blocks/agent-inbox.types'
import { ref } from 'vue'
import AgentInbox from './components/blocks/agent-inbox.vue'

const tasks: readonly AgentInboxTask[] = [
  { id: 'publish', title: 'Share report', status: 'needs-approval', summary: 'Recipients: reviewers', detail: 'Scope: report body' },
  { id: 'sources', title: 'Collect sources', status: 'failed', retryable: true },
]
const filter = ref<InboxFilter>('all')
const message = ref('')

function record(action: 'open' | 'retry', id: string) {
  const task = tasks.find(item => item.id === id)
  if (!task || task.disabled) { return }
  if (action === 'open') { message.value = task.detail || task.title }
  else if (task.status === 'failed' && task.retryable) { message.value = `Retry requested: ${task.title}` }
}
</script>

<template>
  <AgentInbox
    :tasks="tasks" :filter="filter" @update:filter="filter = $event"
    @open="record('open', $event)" @retry="record('retry', $event)"
  />
  <p v-if="message" role="status">
    {{ message }}
  </p>
</template>
```
