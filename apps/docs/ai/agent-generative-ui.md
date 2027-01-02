# Agent Generative UI 生成界面

`AgentGenerativeUI` 在 H5 和微信小程序上展示一份经过校验的界面文档。只支持纯文本、指标、单选和命名操作。应用提供选中值和操作白名单，组件只发出意图，不执行模型指令。

## 安装

按目标选择一条命令，安装 CLI 列出的 npm 依赖。组件本身不需要 TanStack AI、A2UI 或完整的 `agent-ui`。

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-generative-ui
pnpm dlx @varo-ui/cli add --target weapp components/agent-generative-ui
```

两端都安装 `src/components/agent-ui/AgentGenerativeUI.vue` 和 `agent-generative-ui.types.ts`。H5 源码导入所需样式。小程序保留同目录的 `agent-generative-control.vue`，按 [Wevu Registry](/guide/shadcn-mode) 配置 `weapp.styles`，为 `app.vue` 依次加载 `varo.css`、`varo-button.css` 和 `varo-agent.css`。

## 预览日报

以下 H5 示例放在 `src/` 下。小程序从 `wevu` 导入 `shallowRef`，将 `p` 换为 `text`。选项变化后应用更新 `selected`；只有预先允许的 `preview` 才能请求预览。

```vue
<script setup lang="ts">
import type { AgentGenerativeUIDocument, AgentGenerativeUIIntent, AgentGenerativeUISurface } from './components/agent-ui/agent-generative-ui.types'
import { shallowRef } from 'vue'
import AgentGenerativeUI from './components/agent-ui/AgentGenerativeUI.vue'

const card: AgentGenerativeUIDocument = {
  revision: 'r1',
  parts: [
    { type: 'metric', id: 'net', label: '今日实收', value: '¥252' },
    { type: 'text', id: 'note', text: '已扣除当日退款。' },
    { type: 'choice', id: 'format', label: '预览格式', options: [{ id: 'brief', label: '精简版' }, { id: 'detail', label: '明细版' }] },
    { type: 'action', id: 'show', label: '预览日报', name: 'preview' },
  ],
}
const surface: AgentGenerativeUISurface = { id: 'report', status: 'ready', document: card }
const allowedActions = ['preview']
const selected = shallowRef({ format: 'brief' })
const receipt = shallowRef('')

function receive(intent: AgentGenerativeUIIntent) {
  if (surface.status !== 'ready' || intent.surfaceId !== surface.id || intent.revision !== card.revision) { return }
  if (intent.kind === 'choice' && intent.partId === 'format' && ['brief', 'detail'].includes(intent.value)) {
    selected.value = { format: intent.value }
    receipt.value = ''
  }
  if (intent.kind === 'action' && intent.partId === 'show' && intent.name === 'preview' && allowedActions.includes(intent.name)) {
    receipt.value = selected.value.format === 'detail' ? '订单 ¥300，退款 ¥48，实收 ¥252。' : '实收 ¥252。'
  }
}
</script>

<template>
  <AgentGenerativeUI :surface="surface" :selected="selected" :allowed-actions="allowedActions" @intent="receive" />
  <p role="status">
    {{ receipt }}
  </p>
</template>
```

## 接口

| 属性             | 类型                               | 作用                                                               |
| ---------------- | ---------------------------------- | ------------------------------------------------------------------ |
| `surface`        | `AgentGenerativeUISurface \| null` | 必填。包含 `id`、`status` 和可选的 `document`；`null` 显示空状态。 |
| `selected`       | `Readonly<Record<string, string>>` | 单选项所在部件的 ID → 选项 ID。省略时不选中，重复选择不发事件。    |
| `allowedActions` | `readonly string[]`                | 由应用明确授权的操作名称；默认全部禁用。不要从文档推导。           |
| `disabled`       | `boolean`                          | 锁定所有交互，不改变选中值。                                       |

`@intent` 每次有效点击只发出一个 `AgentGenerativeUIIntent`。单选为 `{ kind: 'choice', surfaceId, revision, partId, value }`，其中 `value` 是选项 ID；操作为 `{ kind: 'action', surfaceId, revision, partId, name }`。事件不携带标签、选中值集合或任意参数。

更新时整体替换快照。文档变化必须更换 `revision`，切换界面或版本时重置对应的选中值和结果。原界面的延迟点击不会转向新操作。执行前由应用再次核对当前版本、目标部件和权限；对有副作用的操作另行确认、鉴权并保证幂等。

## 文档校验

`AgentGenerativeUIDocument` 只包含 `revision` 和 `parts`。从 `agent-generative-ui.types.ts` 导入 `isAgentGenerativeUIDocument(value)` 可将未知 JSON 收窄到该类型。组件在展示前也会校验整份文档，任意一处无效都不展示正文或按钮。

- `parts` 有 1–12 个部件。每个部件都有 `type` 和 `id`，仅可增加下表列出的字段。
- 界面、部件、选项 ID、版本和操作名称均为 1–64 位字符串，首位为 ASCII 字母或数字，其余还可用 `_`、`-`。禁止 `prototype` 和 `Object.prototype` 上的名称。文档内所有部件和选项 ID 不得重复。
- 展示字符串不能全为空白。只允许文字、数字、空格、常用标点及货币和百分号等符号。不要传入 URL、代码、HTML、模板、绑定或额外属性。长度按 JavaScript 字符串长度计算。

| `type`   | 额外字段                                                                             |
| -------- | ------------------------------------------------------------------------------------ |
| `text`   | `text`：最多 256 个字符。                                                            |
| `metric` | `label`、`value`：各最多 48 个字符的字符串。                                         |
| `choice` | `label`：最多 48 个字符；`options`：1–6 个 `{ id, label }`，选项标签也限 48 个字符。 |
| `action` | `label`：最多 48 个字符；`name`：供白名单匹配的名称。                                |

## 接入 TanStack AI

已使用 `@tanstack/ai-client` 的应用可在消息更新时，把完整消息列表和实现了 `client.extractSurfaces` 的适配器交给 `genUiSurfaces`。适配器按界面 ID 合并更新，将协议内容转换成上面的 Varo 文档。把结果中对应的 `GenUISurface` 作为 `surface`，无需把 SDK 或网络连接传入组件。

```ts
import type { GenUIAdapter, GenUIMessageLike } from '@tanstack/ai-client'
import { genUiSurfaces } from '@tanstack/ai-client'

export function currentReport(adapter: GenUIAdapter<unknown, unknown>, messages: readonly GenUIMessageLike[]) {
  return genUiSurfaces({ adapter, messages }).find(item => item.id === 'report') ?? null
}
```

`streaming` 只提示正在生成；`ready` 校验并展示文档；`error` 和 `cancelled` 只提示失败或停止，即使适配器保留了上次的文档。组件不展示 `issues` 或 `extra`；传入界面前仍应移除敏感信息。

这里复用的是 TanStack 的界面生命周期，不是 A2UI 协议实现。如需微信小程序的预编译 catalog、会话和数据绑定，请单独安装 [Agent A2UI](/ai/agent-a2ui)。
