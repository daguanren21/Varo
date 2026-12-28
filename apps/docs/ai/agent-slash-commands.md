# AgentSlashCommands 快捷命令

在消息开头输入 `/` 选择命令。组件复用 `AgentComposer`，只改写受控草稿并报告意图，不发送请求或执行命令。

## 安装

按目标选一条命令，另行安装 CLI 列出的 npm 依赖。小程序按 [Wevu Registry](/guide/shadcn-mode) 加载全局样式。无需安装完整的 `agent-ui`。

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-slash-commands
pnpm dlx @varo-ui/cli add --target weapp components/agent-slash-commands
```

## 受控草稿

以下示例只在本地记录提交的文本。小程序将 `shallowRef` 的导入从 `vue` 改为 `wevu`，组件和类型路径不变。

```vue
<script setup lang="ts">
import type { AgentSlashCommand } from '@/components/agent-ui/agent-slash-commands.types'
import { shallowRef } from 'vue'
import AgentSlashCommands from '@/components/agent-ui/AgentSlashCommands.vue'

const draft = shallowRef('/')
const submitted = shallowRef('')
const commands: readonly AgentSlashCommand[] = [
  { id: 'summary', label: '总结', template: '把 {内容} 总结成 {字数} 字' },
  { id: 'plan', label: '制定计划', template: '请列出下一步计划。' },
  { id: 'clear', label: '清空输入' },
]
</script>

<template>
  <AgentSlashCommands
    :model-value="draft"
    :commands="commands"
    @update:model-value="draft = $event"
    @submit="submitted = $event"
  />
</template>
```

## API 与交互

- 必传 `modelValue: string`、`commands: readonly AgentSlashCommand[]`。每项含唯一、非空且不带 `/` 的 `id: string`、`label: string`，以及可选 `description: string`、`template: string`、`disabled: boolean`。
- `placeholder?: string` 设置输入提示。`disabled?: boolean` 或 `busy?: boolean` 禁止编辑、选择和提交。`submitDisabled?: boolean` 仅禁止提交，仍可改写草稿。布尔项默认 `false`。
- 识别命令时忽略开头空白。`/` 后的关键词按 ID、名称或说明匹配，不区分大小写。H5 上下方向键跳过禁用项，Enter 选择当前项，Escape 收起；输入法组字时不接管按键。小程序点选命令或收起。收起保留原文；开头仍有 `/` 时，即使无匹配也不会发送。
- 模板中的 `{参数名}` 均为必填，重名只填一次。点击「插入草稿」后才替换，参数值去除首尾空白且不再解析。更换查询、移除或禁用所选命令、修改其模板都会取消填写。
- 选择无参数命令或完成填写后，先发出 `update:modelValue(string)`，再发出 `command(id: string)`；无模板时草稿变为空串。应用接收更新后再显示新草稿，`command` 不是执行授权。
- 仅在另行发送普通非空消息时发出 `submit(string)`，文本已去除首尾空白。应用决定是否接受、发送和清空草稿。
