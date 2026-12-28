# Agent Task Center 任务中心

用 `AgentTaskCenter` 在[任务收件箱](/ai/agent-inbox)上方显示[离开期间的更新](/ai/agent-away-summary)。应用提供任务快照和上次已读时间；打开任务、请求重试或切换筛选都不会标记已读。

## 安装

按目标选择一条命令，再安装 CLI 列出的 npm 依赖。Block 包含两个独立单元，不需要 Agent SDK 或聊天界面。

```bash
pnpm dlx @varo-ui/cli add --target h5 blocks/agent-task-center
pnpm dlx @varo-ui/cli add --target weapp blocks/agent-task-center
```

两端都安装 `src/components/blocks/agent-task-center.vue` 和 `agent-task-center.types.ts`。让 Tailwind 扫描 `src/components/`。H5 源码导入依赖样式；微信小程序按 [Wevu Registry](/guide/shadcn-mode) 配置 `weapp.styles`，在 `app.vue` 中先加载 `varo.css`，再加载按钮与卡片样式。设置 `weapp.vue.template.nativeSlotContext: true` 和 `scopedSlotsRequireProps: true`，保留默认的 attached setup。

## 接口

- `tasks`：必传 `readonly AgentCenterTask[]`。`AgentCenterTask` 在 `AgentInboxTask` 基础上增加 `updatedAt: number`（Unix 毫秒）。每个稳定且唯一的 `id` 只提供一条最新记录，不传状态变更流水。
- `since?: number`：上次已读的 Unix 毫秒时间戳。省略时只显示收件箱；`0` 是有效起点。只统计 `updatedAt > since` 的任务。时间戳须为安全整数；无效的 `since` 不生成摘要，无效的 `updatedAt` 不参与汇总。
- `disabled?: boolean`：禁用标为已读、打开和重试，不影响筛选。单个任务的 `disabled` 只锁定该行操作。
- `filter?: InboxFilter`、`@update:filter(filter: InboxFilter)`：沿用[收件箱的筛选项](/ai/agent-inbox)。省略 `filter` 时从 `all` 开始自行切换；传入后，选择其他项只请求更新，应用回传新值后才切换。两种模式均发出变更事件。
- `pendingIds?: readonly string[]`：通过 `:pending-ids` 传入请求中的任务 ID，只锁定对应行的打开、查看审批和重试，不影响已读操作。
- `acknowledging?: boolean`：保存已读时间时设为 `true`，只锁定「标为已读」，不影响筛选或任务操作。保存成功后更新 `since`，失败时保留原值；两种情况都要解除锁定。
- `@open(id: string)`、`@retry(id: string)`：沿用收件箱规则。「查看审批」只请求打开；仅失败且 `retryable: true` 的任务可请求重试。应用负责复核权限和执行。
- `@acknowledge(watermark: number)`：仅点击「标为已读」时请求，值为本次摘要中最大的 `updatedAt`，不是点击时间。应用接受后推进 `since`；组件不保存已读状态，也不修改任务。

摘要与收件箱采用[相同的任务分类](/ai/agent-inbox#接口与筛选)，排队任务计入「待处理」。摘要只统计 `since` 之后的更新，包括禁用任务；收件箱按完整列表筛选，因此摘要数字不是筛选按钮。「全部」仍显示 `cancelled`，但已取消任务不计入摘要或已读时间。无符合条件的更新时隐藏摘要。

## 由应用确认已读

将以下示例放在 `src/` 下。小程序从 `wevu` 导入 `shallowRef`，将 `p` 换成 `text`。示例只记录操作请求；实际应用异步保存已读时间时应按用户和任务范围隔离，只推进到收到的时间戳，不用当前时间覆盖后续更新。

```vue
<script setup lang="ts">
import type { InboxFilter } from './components/blocks/agent-inbox.types'
import type { AgentCenterTask } from './components/blocks/agent-task-center.types'
import { shallowRef } from 'vue'
import AgentTaskCenter from './components/blocks/agent-task-center.vue'

const since = shallowRef(1735689600000)
const filter = shallowRef<InboxFilter>('all')
const tasks: readonly AgentCenterTask[] = [
  { id: 'review', title: '发布报告', status: 'needs-approval', updatedAt: 1735689660000 },
  { id: 'load', title: '加载资料', status: 'failed', retryable: true, updatedAt: 1735689720000 },
]
const request = shallowRef('')

function record(action: 'open' | 'retry', id: string) {
  request.value = action === 'open' ? `查看任务：${id}` : `请求重试：${id}`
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
