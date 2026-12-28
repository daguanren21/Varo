# Agent Run Controls 消息队列与生成操作

在已有输入区旁显示待发送消息，并让用户选择等待、停止或中断当前生成。组件只发出请求。草稿、权限和 `ChatClient` 由应用管理，不需要安装整套聊天界面。

## 安装

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-run-controls
pnpm dlx @varo-ui/cli add --target weapp components/agent-run-controls
```

按目标选择一条命令，另行安装 CLI 列出的 npm 依赖。此单元只依赖 Button 及其基础组件和样式。原生项目按 [Wevu Registry](/guide/shadcn-mode) 加载全局样式。

## API

`AgentMessageQueue` 接收必填的 `items: readonly AgentQueueItem[]` 和可选的 `disabled: boolean`。每项为 `{ id: string, text: string, disabled?: boolean }`，ID 必须稳定且唯一。空队列隐藏；非空时显示数量和完整文本。仅当前仍存在且列表和条目均未禁用的消息可发出 `cancel(id: string)`。组件不自行移除消息。

`agentQueueItems(snapshot.queue)` 保留 SDK 排队 ID 与字符串或多模态消息中的文本，纯媒体消息显示“无文本消息”。不读取媒体地址、文件句柄或元数据。用户文本按纯文本显示；如需脱敏，由应用先处理。

`AgentRunControls` 的布尔 props 均可选，默认 `false`。所有事件均无载荷。

| 按钮       | 显示条件                    | 事件        | 应用操作                             |
| ---------- | --------------------------- | ----------- | ------------------------------------ |
| 停止生成   | `running`                   | `stop`      | `client.stop()`                      |
| 重试       | 未运行且 `retryable`        | `retry`     | 普通生成失败时调用 `client.reload()` |
| 加入队列   | `running` 且 `canQueue`     | `queue`     | 当前生成成功结束后再发送             |
| 中断并发送 | `running` 且 `canInterrupt` | `interrupt` | 取消当前流，立即发送新草稿           |

`disabled` 会禁用整个操作组。不要把普通输入区的禁用状态传给它：限制新消息时收回 `canQueue` 和 `canInterrupt`，保留停止入口。

## 接入已有会话

下面的 H5 示例每个会话挂载一次，使用应用已持有的客户端。应用负责客户端生命周期，切换客户端时按会话重新挂载。Weapp 组件导入路径相同，响应式和生命周期 API 改从 `wevu` 导入，在页面逻辑中持有客户端，不经原生属性传递 SDK 对象。配置见 [原生 Web Runtime](./index#原生ai-client-wevu)。

```vue
<script setup lang="ts">
import type { ChatClient, ChatClientSnapshot } from '@tanstack/ai-client'
import { computed, onUnmounted, shallowRef } from 'vue'
import { agentQueueItems } from '@/components/agent-ui/agent-run-controls.types'
import AgentMessageQueue from '@/components/agent-ui/AgentMessageQueue.vue'
import AgentRunControls from '@/components/agent-ui/AgentRunControls.vue'

const props = defineProps<{ client: ChatClient, draft: string, allowQueue: boolean, allowInterrupt: boolean }>()
const client = props.client
const snapshot = shallowRef(client.getSnapshot())
const unsubscribe = client.subscribeSnapshot(() => { snapshot.value = client.getSnapshot() })
onUnmounted(unsubscribe)
const items = computed(() => agentQueueItems(snapshot.value.queue))

function grants({ isLoading, status, interruptState: tx }: ChatClientSnapshot) {
  const blocked = tx.hasPendingInterrupts || tx.resuming || tx.interrupts.length > 0 || tx.interruptErrors.length > 0
  const canSend = isLoading && !blocked && Boolean(props.draft.trim())
  return {
    canQueue: canSend && props.allowQueue,
    canInterrupt: canSend && props.allowInterrupt,
    retryable: !isLoading && !blocked && status === 'error',
  }
}
const actions = computed(() => grants(snapshot.value))
async function send(whenBusy: 'queue' | 'interrupt') {
  const current = grants(client.getSnapshot())
  if (whenBusy === 'queue' ? current.canQueue : current.canInterrupt) {
    await client.sendMessage(props.draft, undefined, { whenBusy })
  }
}
async function retry() {
  if (grants(client.getSnapshot()).retryable) { await client.reload() }
}
function stop() {
  if (client.getSnapshot().isLoading) { client.stop() }
}
</script>

<template>
  <AgentMessageQueue :items="items" @cancel="client.cancelQueued($event)" />
  <AgentRunControls
    :running="snapshot.isLoading" :retryable="actions.retryable"
    :can-queue="actions.canQueue" :can-interrupt="actions.canInterrupt"
    @stop="stop" @retry="retry" @queue="send('queue')" @interrupt="send('interrupt')"
  />
</template>
```

`whenBusy: 'queue'` 不打断当前回复。以 `snapshot.queue` 为准，不另存队列，也不要把 Promise 完成当作已经送达。`cancelQueued(id)` 只能撤回尚未发送的条目。`whenBusy: 'interrupt'` 是取消当前流并发送新消息的单次调用，保留已有排队消息；先 `stop()` 再发送会清空队列。停止本地请求不保证远端工作已回滚。

“中断并发送”不用于处理待审批或待执行的客户端工具。即使没有可见的审批卡，也要检查 `interruptState.hasPendingInterrupts`。有待处理中断、恢复中或恢复失败时，不发送新消息、不用普通重试替代恢复。按 [中断处理流程](./event-renderer) 完成当前事务。
