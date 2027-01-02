# Agent Artifact Workspace 产物工作台

`AgentArtifactWorkspace` 在一列中选择文件和版本、预览代码或报告、查看统一差异并评审当前版本。文件、差异、批注和结论由应用提供。工作台不读取磁盘、不请求远程地址、不执行代码，也不把正文当成 HTML 或 Markdown 渲染。

## 安装

按目标选择一条命令，再安装 CLI 列出的 npm 依赖。Block 包含 `agent-advanced` 和[产物评审](/ai/agent-artifact-review)，无需完整 `agent-ui`、聊天界面或 Agent SDK。只需要批注和结论时可单独安装评审组件。

```bash
pnpm dlx @varo-ui/cli add --target h5 blocks/agent-artifact-workspace
pnpm dlx @varo-ui/cli add --target weapp blocks/agent-artifact-workspace
```

两端都安装 `src/components/blocks/agent-artifact-workspace.vue` 和 `agent-artifact-workspace.types.ts`。让 Tailwind 扫描 `src/components/`。H5 源码导入依赖样式；小程序按 [Wevu Registry](/guide/shadcn-mode) 配置 `weapp.styles`，在 `app.vue` 中先加载 `varo.css`，再加载组件样式和 `varo-agent.css`。保留默认的 attached setup，开启 `weapp.vue.template.nativeSlotContext` 与 `scopedSlotsRequireProps`。

## 接口

- `files: readonly AgentArtifactFile[] | null`：每个文件包含唯一的 `id`、`name`、`kind: 'code' | 'document'`、可选 `language` 和 `versions`。没有版本的文件不可选。传入 `null` 或空数组时显示「暂无产物」。
- 每个 `AgentArtifactVersion` 包含 `id`、`label`、`content`、`diff`、`annotations`、`review`。文件与版本 ID 必须是稳定的非空字符串，版本 ID 在文件内唯一。正文改变时提供新版本 ID。不同文件可以都包含 `v1`。
- `diff: AgentDiffLine[]`：应用预先计算的差异，类型位于 `src/components/agent-ui/file-diff.ts`。每行含 `content` 和 `type: 'context' | 'add' | 'remove' | 'hunk'`，可带 `oldNumber`、`newNumber` 和 `id`。传入完整行；没有变化可传 `[]`。工作台不计算补丁，也不加载折叠行。
- `selection?: AgentArtifactSelection | null`：`{ fileId, versionId }`。省略或传 `null` 时由工作台维护选择，初始显示首个有版本的文件的首个版本。传入对象时为受控模式，应用需接收 `@select` 并更新 `selection`。选中项失效时隐藏评审区，重新选择文件即可恢复。
- `@select`：只在请求切换文件或版本时发出一个 `{ fileId, versionId }`。切换文件选择它的首个版本。实际切换后回到「内容」，清除上一版本的评审草稿和确认。
- `@review`：发送带两个 ID 的 `AgentArtifactReviewIntent`。`comment` 带批注 `text`，`request-changes` 要求非空 `reason`，`approve` 需二次确认。`annotations`、`review` 及回填规则见[产物评审](/ai/agent-artifact-review)。`disabled` 或 `busy` 为真时，不能切换选择或提交评审。

「内容」用 `AgentArtifact` 显示纯文本。「打开」只在当前页展开全文，隐藏并禁用评审，点击「返回预览」退出。「差异」用 `AgentFileDiff` 统一显示新旧行，长行折行，不提供独立的接受或拒绝按钮。打开、切换视图或选中差异行不会发出评审请求。

## 受控选择与版本隔离

以下示例放在 `src/` 下；小程序改从 `wevu` 导入 `computed` 和 `shallowRef`。更换文件和版本后，请始终用两个 ID 核对请求。示例只更新本地数据；授权、异步保存、校验过期结果或发布由应用负责。

```vue
<script setup lang="ts">
import type { AgentArtifactReviewIntent, AgentArtifactSelection } from './components/agent-ui/agent-artifact-review.types'
import type { AgentArtifactFile, AgentArtifactVersion } from './components/blocks/agent-artifact-workspace.types'
import { computed, shallowRef } from 'vue'
import AgentArtifactWorkspace from './components/blocks/agent-artifact-workspace.vue'

const selection = shallowRef<AgentArtifactSelection>({ fileId: 'report', versionId: 'v2' })
const versions = shallowRef<AgentArtifactVersion[]>([
  {
    id: 'v2',
    label: 'V2',
    content: '实收 252 元',
    annotations: [],
    review: { status: 'pending' },
    diff: [{ type: 'remove', content: '实收 300 元' }, { type: 'add', content: '实收 252 元' }],
  },
  {
    id: 'v1',
    label: 'V1',
    content: '实收 300 元',
    annotations: [],
    review: { status: 'pending' },
    diff: [{ type: 'add', content: '实收 300 元' }],
  },
])
const files = computed<AgentArtifactFile[]>(() => [
  { id: 'report', name: '日报.md', kind: 'document', versions: versions.value },
])

function review(intent: AgentArtifactReviewIntent) {
  if (intent.fileId !== selection.value.fileId || intent.versionId !== selection.value.versionId) { return }
  versions.value = versions.value.map((item): AgentArtifactVersion => {
    if (item.id !== intent.versionId || item.review.status !== 'pending') { return item }
    if (intent.action === 'comment') {
      const note = { id: String(item.annotations.length), author: '我', text: intent.text }
      return { ...item, annotations: [...item.annotations, note] }
    }
    return { ...item, review: intent.action === 'approve' ? { status: 'approved' } : { status: 'changes-requested', reason: intent.reason } }
  })
}
</script>

<template>
  <AgentArtifactWorkspace :files="files" :selection="selection" @select="selection = $event" @review="review" />
</template>
```
