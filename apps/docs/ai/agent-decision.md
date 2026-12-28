# Agent Decision Card 决策卡

在 Vue H5 或 Wevu 小程序中收集单选、多选和自定义回答。组件只发出回答请求；接受、保存和继续流程由应用负责。

## 安装

按目标选择一条命令，再安装 CLI 列出的 npm 依赖。无需 Agent SDK 或完整的 `agent-ui`。

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-decision
pnpm dlx @varo-ui/cli add --target weapp components/agent-decision
```

两端都安装 `src/components/agent-ui/AgentDecisionCard.vue` 和 `agent-decision.types.ts`。H5 源码导入依赖样式。小程序按 [Wevu Registry](/guide/shadcn-mode) 配置 `weapp.styles`：在 `app.vue` 中先加载 `varo.css`，再加载组件 CSS 和 `varo-agent.css`，不要在组件内导入全局样式。

## 接口

- `decision`：一个 `AgentDecision` 或按顺序排列的 `readonly AgentDecision[]`。每题提供唯一的 `id`、`title`、`status`、`options`，可选 `description`、`multiple`、`allowCustom`、`error` 和 `answer`。选项提供稳定的 `id`、`label`，可设 `description`、`recommended` 或 `disabled`。推荐不会预选。
- `disabled`：禁用编辑和提交。`@answer` 仅在点击「提交回答」时发出一个 `AgentDecisionIntent`：`{ decisionId, answer }`。
- 默认单选：`{ kind: 'option', optionId }`。设置 `multiple: true` 可反复选择或取消，提交 `{ kind: 'options', optionIds }`，按选择顺序保留至少一个有效选项，不含重复 ID。
- `allowCustom: true` 允许改用 `{ kind: 'text', text }`。文本去掉首尾空白后不能为空；输入文本与选择选项会互相清除。

数组只展示已回答的前几题和首个未回答的问题。`pending` 可编辑；异步提交前将当前题置为 `submitting` 以锁定编辑。`error` 保留可用草稿供修改，不会自动重试。应用回填 `answer` 或设置 `answered` 后显示只读结果，再展示下一题。已接受的选项若已移除，显示其 ID。切换问题 ID 会清空草稿。

## 连续问答

以下代码放在 `src/` 下的 H5 页面中；小程序将 `shallowRef` 改从 `wevu` 导入。应用先核对当前问题，再用 `decisionSubmission` 检查状态、选项和文本。异步回填前也要核对问题和请求是否仍有效。回答不等于审批或授权。

```vue
<script setup lang="ts">
import type { AgentDecision, AgentDecisionIntent } from './components/agent-ui/agent-decision.types'
import { shallowRef } from 'vue'
import { decisionSubmission, isDecisionAnswered } from './components/agent-ui/agent-decision.types'
import AgentDecisionCard from './components/agent-ui/AgentDecisionCard.vue'

const questions = shallowRef<AgentDecision[]>([
  {
    id: 'sections',
    title: '包含哪些内容？',
    multiple: true,
    status: 'pending',
    options: [{ id: 'summary', label: '摘要' }, { id: 'risks', label: '风险' }],
  },
  {
    id: 'audience',
    title: '主要读者是谁？',
    allowCustom: true,
    status: 'pending',
    options: [{ id: 'team', label: '项目组' }],
  },
])

function accept(intent: AgentDecisionIntent) {
  const current = questions.value.find(item => !isDecisionAnswered(item))
  if (!current || current.id !== intent.decisionId) { return }
  const answer = decisionSubmission(current, intent.answer)
  if (!answer) { return }
  questions.value = questions.value.map(item => item.id === current.id ? { ...item, status: 'answered', answer } : item)
}
</script>

<template>
  <AgentDecisionCard :decision="questions" @answer="accept" />
</template>
```
