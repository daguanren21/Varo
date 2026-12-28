# Agent Checkpoint 检查点

按应用提供的顺序展示检查点。用户先查看快照摘要，选择「从此处重新开始」，再点「确认恢复」，组件才发出请求。切换预览或点「取消恢复」不会修改当前进度。

## 安装

按目标选择一条命令，再安装 CLI 列出的 npm 依赖。无需 Agent SDK 或完整的 `agent-ui`。

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-checkpoint
pnpm dlx @varo-ui/cli add --target weapp components/agent-checkpoint
```

两端都安装 `src/components/agent-ui/AgentCheckpoint.vue` 和 `agent-checkpoint.types.ts`。H5 源码导入所需样式。小程序保留同目录的行组件，按 [Wevu Registry](/guide/shadcn-mode) 配置 `weapp.styles`，在 `app.vue` 中依次加载 `varo.css`、`varo-button.css` 和 `varo-agent.css`。

## 接口

| 属性          | 类型                             | 作用                                             |
| ------------- | -------------------------------- | ------------------------------------------------ |
| `checkpoints` | `readonly AgentCheckpointItem[]` | 必填，按传入顺序展示。空数组显示「暂无检查点」。 |
| `currentId`   | `string`                         | 标记当前检查点，可查看但不能恢复。不传时不标记。 |
| `disabled`    | `boolean`                        | 禁用预览和恢复操作。                             |
| `restoring`   | `boolean`                        | 显示恢复进度，锁定操作。                         |
| `error`       | `string`                         | 显示应用提供的错误消息，不自动重试。             |

每个 `AgentCheckpointItem` 提供字符串 `id`、`title`、`timeLabel`、`summary` 和 `revision`。使用稳定且唯一的 `id`，快照内容变化时更换 `revision`。`summary` 只放适合展示的纯文本摘要，不传原始快照或密钥。仅 `restorable: true` 明确允许请求恢复，`disabled: true` 禁用该行。

`@restore` 每次确认只发出一个 `AgentCheckpointIntent`：`{ id, revision }`。确认前若版本或 `currentId` 改变、目标被移除或恢复权限撤销，原确认作废。H5 可按 Escape 取消确认，再按一次收起预览。

## 在应用中恢复草稿

以下 H5 示例放在 `src/` 下。小程序将 `shallowRef` 改从 `wevu` 导入，并将 `p` 换成 `text`。正文保留在应用中，只有摘要和标识进入组件。

```vue
<script setup lang="ts">
import type { AgentCheckpointIntent, AgentCheckpointItem } from './components/agent-ui/agent-checkpoint.types'
import { shallowRef } from 'vue'
import AgentCheckpoint from './components/agent-ui/AgentCheckpoint.vue'

const saved: (AgentCheckpointItem & { body: string })[] = [
  { id: 'a', revision: 'a1', title: '初稿', timeLabel: '09:20', summary: '仅列出行动项。', restorable: true, body: '核对库存。' },
  { id: 'b', revision: 'b1', title: '复核', timeLabel: '10:00', summary: '增加了完成期限。', restorable: true, body: '周五前核对库存。' },
]
const checkpoints = saved.map(({ body, ...item }) => item)
const draft = shallowRef(saved[1])

function restore({ id, revision }: AgentCheckpointIntent) {
  const next = saved.find(item => item.id === id && item.revision === revision)
  if (!next || next.id === draft.value.id || next.restorable !== true || next.disabled) { return }
  draft.value = next
}
</script>

<template>
  <p>{{ draft.body }}</p>
  <AgentCheckpoint :checkpoints="checkpoints" :current-id="draft.id" @restore="restore" />
</template>
```

异步恢复由应用执行。收到请求后，核对当前任务、版本和权限，再设置 `restoring` 并清空旧错误。结果返回时再次确认请求仍属于当前任务，只在成功后更新实际数据和 `currentId`。失败时保留原进度，设置 `error` 并解除 `restoring`；用户可在原预览中重新发起并确认。组件不读取存储、不执行回滚，也不保证撤销外部操作。
