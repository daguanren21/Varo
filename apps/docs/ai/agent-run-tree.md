# Agent Run Tree 运行树

`AgentRunTree` 用可折叠列表展示主 Agent、子 Agent 和工具调用。应用传入一份只读快照，用户展开分支查看进度，点击「查看」请求节点详情。组件不执行任务，也不读取 SDK 事件。

## 按需安装

按目标选择一条命令，再安装 CLI 列出的 npm 依赖。不需要完整的 `agent-ui`。

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-run-tree
pnpm dlx @varo-ui/cli add --target weapp components/agent-run-tree
```

让 Tailwind 扫描 `src/components/agent-ui`。H5 源码导入所需 CSS。小程序按 [Wevu Registry](/guide/shadcn-mode) 将 `src/styles/` 下的 `varo.css`、`varo-button.css`、`varo-agent.css` 按此顺序全局加载。

## 选择节点

示例文件位于 `src/` 下。小程序将 `shallowRef` 的导入来源从 `vue` 改为 `wevu`。展开「核对来源」可看到它调用的工具。

```vue
<script setup lang="ts">
import type { AgentRunNode } from './components/agent-ui/agent-run-tree.types'
import { shallowRef } from 'vue'
import AgentRunTree from './components/agent-ui/AgentRunTree.vue'

const nodes: readonly AgentRunNode[] = [
  { id: 'brief', kind: 'agent', title: '撰写简报', status: 'running' },
  { id: 'check', parentId: 'brief', kind: 'agent', title: '核对来源', status: 'waiting' },
  { id: 'lookup', parentId: 'check', kind: 'tool', title: '检索文档', status: 'completed', summary: '找到三份报告', durationMs: 860 },
]
const selectedId = shallowRef('')

function select(id: string) {
  if (nodes.some(node => node.id === id)) { selectedId.value = id }
}
</script>

<template>
  <AgentRunTree :nodes="nodes" :selected-id="selectedId" @select="select" />
</template>
```

## API

| 属性或事件    | 约定                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------- |
| `nodes`       | 必填，`readonly AgentRunNode[]`。空数组显示「暂无运行记录」。                                     |
| `selectedId?` | `string`，应用确认的节点 ID。只标记当前可见的节点，不自动展开祖先。                               |
| `disabled?`   | `boolean`，默认 `false`。禁用展开、收起和查看，仍显示当前进度。                                   |
| `@select(id)` | 点击「查看」时发送一个 `string` ID。应用复查当前运行和权限后决定是否展示详情、更新 `selectedId`。 |

`AgentRunNode` 从 `agent-run-tree.types.ts` 导入：

| 字段                      | 约定                                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------- |
| `id`、`title`             | 非空 `string`。ID 在当前快照内唯一，同一节点跨更新保持不变。                                 |
| `parentId?`               | `string`，指向同一快照中的父节点。根节点省略此字段，允许多个根。                             |
| `kind`                    | `agent` 或 `tool`。非根 Agent 显示为子 Agent。                                               |
| `status`                  | `queued`、`running`、`waiting`、`completed`、`failed` 或 `cancelled`。每个状态都有可读文本。 |
| `summary?`、`durationMs?` | 可公开显示的文本摘要和非负有限毫秒数，`0` 也会显示。                                         |

## 更新快照

同级节点按输入顺序排列，子节点可以出现在父节点之前。根分支初始展开，其余分支初始收起。收起上级、调整顺序或更新进度会保留各分支的展开状态。移除节点或其全部子节点后，该分支的展开状态清除。

用完整的新数组替换快照。重复或空白 ID、空白标题、缺失父节点或循环引用会显示错误，不展示部分运行树。仅传入经筛选的展示字段，不要传原始工具参数、返回值、密钥或内部推理内容。
