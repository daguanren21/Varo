# AgentApproval

通用人工审批、选择、拒绝与确认卡片。

## 案例

<AgentComponentDemo component="approval" locale="zh" />

## 基础用法

```vue
<script setup lang="ts">
import type { AgentApprovalPreview } from '@/components/agent-ui/presentation'
import { ref } from 'vue'
import { AgentApproval } from '@/components/agent-ui/conversation'

const value = ref('')
const choices = [{ label: '今天发布', value: 'today' }, { label: '明天发布', value: 'tomorrow' }]
const preview: AgentApprovalPreview = {
  requestedBy: '内容团队',
  action: '发布公告',
  parameters: '首页公告，1 条',
  impact: '所有访客可见',
  riskLevel: '中等',
  reversibility: '可下架，但无法撤回已发送的通知',
}
</script>

<template>
  <AgentApproval v-model:value="value" title="确认发布" :choices="choices" :preview="preview" />
</template>
```

## Props

| Prop           | Type                   | Default             | 说明                                                             |
| -------------- | ---------------------- | ------------------- | ---------------------------------------------------------------- |
| `approveText`  | `string`               | `确认` / `确认执行` | 确认按钮（H5 / 小程序）                                          |
| `choices`      | `AgentChoice[]`        | `[]`                | 审批选项                                                         |
| `defaultValue` | `string`               | `''`                | 未传入 `value` 时的初始选择。显式空字符串仍受控。                |
| `warning`      | `string`               | `—`                 | 位于操作按钮前的风险提示                                         |
| `description`  | `string`               | `—`                 | 说明                                                             |
| `disabled`     | `boolean`              | `false`             | 禁止选择、批准与拒绝；用于保护失效或提交中的事务                 |
| `preview`      | `AgentApprovalPreview` | `—`                 | 两端均显示示例中的六个可选文本字段，忽略空白、非字符串和其他字段 |
| `statusText`   | `string`               | `需要你的确认`      | 状态文案，不改变 `disabled`                                      |
| `rejectText`   | `string`               | `拒绝`              | 拒绝按钮                                                         |
| `title`        | `string`               | `required`          | 审批标题                                                         |
| `value`        | `string`               | `—`                 | 受控选择，应用回传后生效                                         |

## Events

| Event          | Payload  | 说明     |
| -------------- | -------- | -------- |
| `approve`      | `string` | 确认     |
| `reject`       | `void`   | 拒绝     |
| `update:value` | `string` | 更新选择 |

独立卡片的 `approve` 参数是当前选择值，`reject` 无载荷。`AgentChoice` 从 `@/components/agent-ui/types` 导入。卡片只展示应用授权、已脱敏的摘要，不推断风险，也不执行工具。

有选项时，只有当前值匹配仍可用的选项才允许确认。选项被撤销后请更新选择；切换为无选项审批时清空旧值。

SDK 审批请使用 [AgentEventRenderer](./event-renderer)。它将 `tool-approval` 和 `server-tool-approval` 的 `metadata.varoApprovalPreview` 传给 `preview`，批准与拒绝都只发出当前中断 ID。应用从 `client.getInterrupts()` 重新获取对应中断，不能把选择值当作 ID。

## Slots

| Slot      | 说明     |
| --------- | -------- |
| `default` | 补充内容 |

::: info 平台差异

| Target | Import                                        |
| ------ | --------------------------------------------- |
| H5     | `@/components/agent-ui/conversation` 具名导出 |
| weapp  | `@/components/agent-ui/AgentApproval.vue`     |

:::
