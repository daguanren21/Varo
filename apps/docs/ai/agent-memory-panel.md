# Agent Memory Panel 长期记忆管理

在 Vue H5 和 Wevu 小程序中展示用户已授权的偏好。用户可以修改内容、暂停或恢复使用，也可以在确认后请求删除。组件只展示应用传入的内容并发出操作意图，不会自动记忆对话、持久化、上传或共享数据。

## 安装

按目标选择一条命令，再安装 CLI 列出的 npm 依赖。无需 Agent SDK 或完整的 `agent-ui`。

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-memory-panel
pnpm dlx @varo-ui/cli add --target weapp components/agent-memory-panel
```

两端都安装 `src/components/agent-ui/AgentMemoryPanel.vue` 和 `agent-memory-panel.types.ts`。H5 源码导入所需样式。小程序请保留同目录的 `agent-memory-row.vue`，按 [Wevu Registry](/guide/shadcn-mode) 配置 `weapp.styles`，在 `app.vue` 中先加载 `varo.css`，再加载按钮、卡片、图标和输入框样式，最后加载 `varo-agent.css`。

## 接口

| 属性       | 类型                          | 作用                                               |
| ---------- | ----------------------------- | -------------------------------------------------- |
| `entries`  | `readonly AgentMemoryEntry[]` | 必填。按传入顺序展示，空数组显示「暂无长期记忆」。 |
| `disabled` | `boolean`                     | 暂停整个面板的操作，仍展示已保存的内容和禁用按钮。 |
| `readonly` | `boolean`                     | 全部条目只读，不展示操作按钮。                     |

`AgentMemoryEntry` 必填字段为字符串 `id`、`revision`、`title`、`text` 和布尔值 `paused`。`id` 必须稳定且唯一，`revision` 不可为空。内容或暂停状态改变时，应用要提供新版本。重复或空的标识、空版本会使面板停止接收操作。

每条记忆可以单独设置 `readonly`、`saving` 和 `error`。`saving: true` 只锁定该条，`error` 是适合直接展示的错误文本。暂停不等于只读，仍可编辑、恢复或删除。不要传入私密对话、密钥、原始存储对象或未脱敏错误。

`@intent` 每次只发出一个 `AgentMemoryIntent`：

| 操作                             | 载荷                                          |
| -------------------------------- | --------------------------------------------- |
| 编辑后选择「保存」或「重试保存」 | `{ kind: 'edit', id, revision, text }`        |
| 暂停或恢复                       | `{ kind: 'pause' \| 'resume', id, revision }` |
| 选择「删除」后再选择「确认删除」 | `{ kind: 'delete', id, revision }`            |

编辑框按 UTF-16 代码单元计数，最多 280 个，包含首尾空白。提交时会去掉首尾空白，结果为空或与原文去空白后相同都不能保存。取消不发出事件；H5 也可按 Escape 取消编辑或删除确认。移除条目、更换标识或版本、禁用或改为只读都会使未提交的编辑和确认失效。

## 由应用接受修改

以下 H5 示例放在 `src/` 下，只在页面内更新偏好。小程序改从 `wevu` 导入 `shallowRef`。

```vue
<script setup lang="ts">
import type { AgentMemoryEntry, AgentMemoryIntent } from './components/agent-ui/agent-memory-panel.types'
import { shallowRef } from 'vue'
import AgentMemoryPanel from './components/agent-ui/AgentMemoryPanel.vue'

const entries = shallowRef<AgentMemoryEntry[]>([
  { id: 'style', revision: 'v1', title: '回答风格', text: '先给出结论。', paused: false },
  { id: 'date', revision: 'v1', title: '日期格式', text: '使用年月日。', paused: true },
])
let version = 1

function apply(intent: AgentMemoryIntent) {
  const current = entries.value.find(item => item.id === intent.id && item.revision === intent.revision)
  if (!current || current.readonly || current.saving) { return }
  if (intent.kind === 'delete') {
    entries.value = entries.value.filter(item => item !== current)
    return
  }
  const next = { ...current, revision: `v${++version}` }
  if (intent.kind === 'edit') { next.text = intent.text }
  else { next.paused = intent.kind === 'pause' }
  entries.value = entries.value.map(item => item === current ? next : item)
}
</script>

<template>
  <AgentMemoryPanel :entries="entries" @intent="apply" />
</template>
```

异步处理时，先核对当前用户、权限和版本，再将对应条目设为 `saving: true` 并清空旧错误。收到结果后再次核对请求是否仍有效。成功时用新版本替换原条目，删除成功则移除条目；失败时保留原内容和版本，解除 `saving` 并设置 `error`。编辑草稿会保留，用户可修改后重试；删除失败必须重新确认。组件不会自动重试。

是否启用长期记忆、保存多久、在哪些会话中使用，由应用在用户明确同意后决定。应用应从后续上下文中排除暂停或已删除的内容；面板操作本身不影响任何模型或存储。
