# Agent Away Summary 离开摘要

`AgentAwaySummary` 显示应用汇总的任务更新，点击「标为已读」只发送已读请求。若已有带时间戳的任务列表，使用[任务中心](/ai/agent-task-center)自动汇总并筛选任务。

## 安装

按目标选择一条命令，再安装 CLI 列出的 npm 依赖。单独安装只需按钮、卡片及其依赖，不需要收件箱、聊天界面或 Agent SDK。

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-away-summary
pnpm dlx @varo-ui/cli add --target weapp components/agent-away-summary
```

让 Tailwind 扫描 `src/components/agent-ui/`。H5 源码导入依赖样式；小程序按 [Wevu Registry](/guide/shadcn-mode) 在 `app.vue` 中全局加载 `varo.css`、`varo-button.css` 和 `varo-card.css`，先加载 `varo.css`。微信目标开启 `weapp.vue.template.nativeSlotContext` 和 `scopedSlotsRequireProps`，保留默认的 attached setup。

## 接口

- `summary: AgentAwaySummaryData | null`：必传。`watermark` 是本次汇总所含任务的最大更新时间（Unix 毫秒，安全整数）。`pending` 为排队、待补充信息或待审批数，`failed` 为失败数，`running` 为运行中任务数，`completed` 为已完成数。各项为非负安全整数，一项任务只计入一组，不含已取消任务。
- `disabled?: boolean`：禁止发出已读请求，仍展示计数。
- `acknowledging?: boolean`：异步保存期间传入 `true`，暂时禁用「标为已读」，忽略重复点击，计数仍可更新。请求结束后由应用解除锁定；若保存失败，保留摘要供重试。解除锁定不会覆盖 `disabled`。
- `@acknowledge(watermark: number)`：只携带所见摘要的 `watermark`。摘要的时间戳或计数变化后，旧按钮的延迟点击无效。点击本身不清空摘要。

`summary` 为 `null`、计数全为零或数据无效时不显示卡片。组件不读取时钟或存储，不执行任务，也不授予权限。

## 确认当前摘要

以下示例位于 `src/` 下，小程序将 `shallowRef` 改从 `wevu` 导入。应用在接受请求后清空匹配的摘要。若保存期间又有任务更新，只移除已确认时间及之前的更新，保留后续更新。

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
