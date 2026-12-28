# Agent Inbox Block

在 Vue H5 或 Wevu 小程序中筛选任务、查看审批和请求重试。应用持有任务快照、权限和执行结果。打开审批详情不会批准或执行操作。

## 安装

按目标选择一条命令，再安装 CLI 列出的 npm 依赖。无需 Agent SDK 或其他 Agent 单元。

```bash
pnpm dlx @varo-ui/cli add --target h5 blocks/agent-inbox
pnpm dlx @varo-ui/cli add --target weapp blocks/agent-inbox
```

两端都安装 `src/components/blocks/agent-inbox.vue` 和 `agent-inbox.types.ts`，并拉取 `VCard`、`VButton` 及其主题。H5 源码导入依赖样式。小程序按 [Wevu Registry](/guide/shadcn-mode) 配置 `weapp.styles`，在 `app.vue` 中先加载 `varo.css`，不要把全局样式导入局部 WXSS。微信目标设置 `weapp.vue.template.nativeSlotContext: true` 和 `scopedSlotsRequireProps: true`，保留默认 attached setup。

## 接口与筛选

- `tasks`：必传 `readonly AgentInboxTask[]`，每项提供稳定且唯一的 `id`、可区分的 `title` 和 `status`，可选 `summary`（摘要）、`detail`（补充说明）、`retryable`、`disabled`。
- `title`：默认为「任务收件箱」。`disabled`：禁用全部任务动作，不影响筛选。单个任务的 `disabled` 只禁用本行。
- `filter?: InboxFilter`：可选值为 `all`、`pending`、`running`、`failed`、`completed`。省略时组件自行切换，从 `all` 开始。传入后，以应用回传的值为准。
- `@update:filter(filter: InboxFilter)`：两种模式下，选择其他筛选项时都会发出。再次点击当前选项不发出事件。
- `pendingIds?: readonly string[]`：通过 `:pending-ids` 传入正在处理的任务 ID。只锁定对应行的打开、查看审批和重试，不改变任务状态、计数或筛选。应用在请求开始时加入 ID，结束时移除。
- `@open`：只携带任务 ID。`needs-approval` 行显示「查看审批」，其他行显示「打开」。组件不发出授权事件。
- `@retry`：只携带任务 ID，仅当 `status === 'failed'` 且 `retryable === true` 时显示重试。组件发出请求前检查最新可见任务及禁用状态，不会自行改变任务状态。

「待处理」包括 `queued`、`needs-input`、`needs-approval`，与请求锁 `pendingIds` 无关。运行中、失败、已完成分别对应 `running`、`failed`、`completed`；`cancelled` 只在全部中显示。五个计数覆盖完整快照（包括禁用任务），筛选保留原顺序。空快照与筛选无匹配时分别显示「暂无任务」和「当前筛选下暂无任务」。

## 仅查看请求

以下示例放在 `src/` 下的 H5 页面中，记录请求，不运行任务。小程序将 `ref` 改从 `wevu` 导入，使用 `text` 替代 `p`。实际应用需在处理请求前复核权限，收到结果后再提供新快照。

```vue
<script setup lang="ts">
import type { AgentInboxTask, InboxFilter } from './components/blocks/agent-inbox.types'
import { ref } from 'vue'
import AgentInbox from './components/blocks/agent-inbox.vue'

const tasks: readonly AgentInboxTask[] = [
  { id: 'publish', title: '发布报告', status: 'needs-approval', summary: '接收人：评审组', detail: '范围：报告正文' },
  { id: 'sources', title: '汇总来源', status: 'failed', retryable: true },
]
const filter = ref<InboxFilter>('all')
const message = ref('')

function record(action: 'open' | 'retry', id: string) {
  const task = tasks.find(item => item.id === id)
  if (!task || task.disabled) { return }
  if (action === 'open') { message.value = task.detail || task.title }
  else if (task.status === 'failed' && task.retryable) { message.value = `收到重试请求：${task.title}` }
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
