# Agent Side Question 独立提问

主任务运行时，用户可以在底部抽屉里问另一个问题。`AgentSideQuestion` 只显示主任务的状态和短标签，不读取主会话。主任务完成或失败时，抽屉保持打开，独立草稿和消息不变。

## 安装

按目标选择一条命令，再安装 CLI 列出的 npm 依赖。这个 Block 按需安装，复用 `AgentAssistantSheet` 和会话组件，不需要安装完整的 `components/agent-ui`。

```bash
pnpm dlx @varo-ui/cli add --target h5 blocks/agent-side-question
pnpm dlx @varo-ui/cli add --target weapp blocks/agent-side-question
```

两端的入口都是 `src/components/blocks/agent-side-question.vue`，类型见同目录的 `agent-side-question.types.ts`。已有助手面板的项目需一并合并支持 `isolated` 的新版 `agent-assistant-sheet.vue`；先备份本地修改，`--force` 会覆盖文件。

让 Tailwind 扫描 `src/components/`。H5 源码导入依赖样式。微信小程序按 [Wevu Registry](/guide/shadcn-mode) 设置 `weapp.styles`，只在 `app.vue` 加载安装的全局样式，`varo.css` 在前。开启 `weapp.vue.template.nativeSlotContext` 和 `scopedSlotsRequireProps`，保留默认的 attached setup。

## 接口

- `mainTaskStatus` 必传，取值为 `'running' | 'completed' | 'failed'`。`mainTaskLabel?: string` 可展示简短进度。这两项只供阅读，不随问题发送。
- `open: boolean`、`draft: string`、`messages: readonly AgentSideQuestionMessage[]` 必传，均由应用控制。用 `v-model:draft` 接收 `update:draft`，空字符串也是有效值。每条独立消息只需 `{ id, role: 'user' | 'assistant', content }`，`id` 唯一且稳定，`content` 按纯文本展示。
- `quote?: AgentAssistantContext | null` 是用户明确选中的 `{ id, label, text }`。类型来自 `agent-assistant-sheet.types.ts`。没有引用或 `id`、`text` 为空时，提交不包含 `quote`。
- `busy?: boolean` 仅表示独立回答正在生成，此时可停止或关闭，不能编辑、提交、重置或移除引用。`disabled?: boolean` 禁用打开和操作，但允许关闭已打开的面板。两者默认均为 `false`。

`@intent` 每次收到一个 `AgentSideQuestionIntent` 对象：

| `type`           | 其他字段                       | 应用处理                                                                         |
| ---------------- | ------------------------------ | -------------------------------------------------------------------------------- |
| `open` / `close` | 无                             | 更新 `open`。关闭不等于停止或重置。                                              |
| `submit`         | `prompt: string`、可选 `quote` | 仅提交当前已接受的非空草稿，去掉首尾空白。确认接收后由应用清空草稿和一次性引用。 |
| `stop`           | 无                             | 只取消当前独立回答。                                                             |
| `reset`          | 无                             | 清空独立消息、草稿和引用，不动主任务。                                           |
| `remove-quote`   | `id: string`                   | 核对引用 ID 后清除它。                                                           |

## 只在独立会话中回答

下面的 `src/` 示例在本地统计文字长度。先点「引用所选文字」才会附上所选内容，否则只统计问题本身。微信小程序从 `wevu` 导入 `shallowRef`，并改用 `import VButton from './components/ui/v-button.vue'`。

```vue
<script setup lang="ts">
import type { AgentAssistantContext } from './components/blocks/agent-assistant-sheet.types'
import type { AgentSideQuestionIntent, AgentSideQuestionMessage } from './components/blocks/agent-side-question.types'
import { shallowRef } from 'vue'
import AgentSideQuestion from './components/blocks/agent-side-question.vue'
import { VButton } from './components/ui/button'

const open = shallowRef(false)
const draft = shallowRef('这段文字有多长？')
const quote = shallowRef<AgentAssistantContext | null>(null)
const messages = shallowRef<AgentSideQuestionMessage[]>([])
let id = 0

function cite() {
  quote.value = { id: 'line', label: '所选文字', text: '今天的退款已核对。' }
  open.value = true
}
function handle(intent: AgentSideQuestionIntent) {
  if (intent.type === 'open' || intent.type === 'close') { open.value = intent.type === 'open' }
  if (intent.type === 'remove-quote' && intent.id === quote.value?.id) { quote.value = null }
  if (intent.type === 'submit') {
    const text = intent.quote?.text ?? intent.prompt
    messages.value = [
      ...messages.value,
      { id: String(++id), role: 'user', content: intent.prompt },
      { id: String(++id), role: 'assistant', content: `共 ${Array.from(text).length} 个字符。` },
    ]
  }
  if (intent.type === 'reset') { messages.value = [] }
  if (intent.type === 'submit' || intent.type === 'reset') {
    draft.value = ''
    quote.value = null
  }
}
</script>

<template>
  <VButton variant="outline" aria-label="引用所选文字" @click="cite">
    引用所选文字
  </VButton>
  <AgentSideQuestion
    v-model:draft="draft" main-task-status="running" main-task-label="核对退款"
    :open="open" :messages="messages" :quote="quote" @intent="handle"
  />
</template>
```

## 隔离边界

不要传主会话历史、SDK 快照或审批回调。独立模式不渲染插入草稿、切换历史或审批操作，也不转发额外的属性和监听器。组件不创建客户端、发请求或写入历史。

接入模型时，应用须为独立会话分配单独的客户端、会话 ID、存储和取消句柄，服务端也要隔离上下文。只发送当前问题和获准使用的引用，不能把主会话拼进请求。将 `busy` 绑定到独立请求；停止或卸载时取消该请求并释放订阅，忽略旧请求的迟到结果。不要用主任务状态作为组件的 `key`。
