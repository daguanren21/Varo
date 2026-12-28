# Agent Context Meter 上下文用量

用 `AgentContextMeter` 显示应用提供的 token 用量。点击用量胶囊，在 H5 展开明细面板，在小程序打开底部抽屉。组件不估算 token，也不执行压缩。

## 按需安装

按目标选择一条命令，再安装 CLI 列出的 npm 依赖。无需安装完整的 `agent-ui`。

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-context-meter
pnpm dlx @varo-ui/cli add --target weapp components/agent-context-meter
```

让 Tailwind 扫描 `src/components/agent-ui`。H5 源码导入组件 CSS；小程序按 [Wevu Registry](/guide/shadcn-mode) 全局加载 `src/styles/` 下的 `varo.css`、`varo-button.css` 和 `varo-drawer.css`，先加载 `varo.css`。

## 用量与操作

| 输入或事件                 | 约定                                                                                                                                           |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `segments`                 | 必填，`readonly AgentContextSegment[]`。每项为 `{ id: string, label: string, tokens: number }`。ID 唯一，ID 和名称不能为空。空数组表示已用 0。 |
| `limit?`                   | token 上限。不传表示未知，仍显示总数；`0` 表示没有可用容量。两者都不显示百分比。                                                               |
| `warnAt?`、`dangerAt?`     | 提醒比例，默认 `0.8`、`0.95`，要求 `0 ≤ warnAt < dangerAt ≤ 1`。按未舍入的比例判断，达到阈值即提醒。超限显示超出的实际数量。                   |
| `compactable?`             | 显式设为 `true` 才显示「压缩上下文」。总量为 0 或数据无效时不能请求。                                                                          |
| `compacting?`、`disabled?` | 阻止压缩请求，不影响查看或关闭明细。                                                                                                           |
| `error?`                   | 应用提供的错误文本。不会自动重试；若操作仍可用，用户可以重新请求。                                                                             |
| `@compact()`               | 无参数，仅表示用户请求。点击不会修改用量或清除错误。                                                                                           |

`tokens`、总和及已提供的 `limit` 都必须是非负安全整数。分项无效、ID 重复或总和溢出时，组件不展示部分合计。上限或阈值无效时，明细会说明原因并保留有效计数。

## 从会话组件转发请求

以下示例位于 `src/` 下。应用提供当前会话快照，例如 `segments: [{ id: 'history', label: '对话历史', tokens: 84000 }]`。

```vue
<script setup lang="ts">
import type { AgentContextSegment } from './components/agent-ui/agent-context-meter.types'
import AgentContextMeter from './components/agent-ui/AgentContextMeter.vue'

const props = defineProps<{
  thread: {
    id: string
    segments: readonly AgentContextSegment[]
    limit?: number
    compactable: boolean
    compacting: boolean
    error?: string
  }
}>()
const emit = defineEmits<{ compactThread: [id: string] }>()

function requestCompact() {
  const thread = props.thread
  if (thread.compactable && !thread.compacting) { emit('compactThread', thread.id) }
}
</script>

<template>
  <AgentContextMeter
    :segments="thread.segments"
    :limit="thread.limit"
    :compactable="thread.compactable"
    :compacting="thread.compacting"
    :error="thread.error"
    @compact="requestCompact"
  />
</template>
```

应用接收请求时复查会话与权限，开始处理后设置 `compacting`。仅在收到当前会话的有效结果时替换 `segments`；失败时保留原计数并提供可公开显示的 `error`。
