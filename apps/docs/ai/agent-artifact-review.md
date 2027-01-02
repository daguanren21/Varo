# Agent Artifact Review 产物评审

用 `AgentArtifactReview` 收集**一个文件的一个版本**的批注和评审结论。应用提供版本快照，校验请求后回填结果。需要选择文件、看正文或比较差异时，直接安装[产物工作台](/ai/agent-artifact-workspace)，不必重复安装此组件。

## 安装

按目标选择一条命令，再安装 CLI 列出的 npm 依赖。独立使用不需要 Agent SDK、聊天界面或差异查看器。

```bash
pnpm dlx @varo-ui/cli add --target h5 components/agent-artifact-review
pnpm dlx @varo-ui/cli add --target weapp components/agent-artifact-review
```

两端都安装 `src/components/agent-ui/AgentArtifactReview.vue` 和 `agent-artifact-review.types.ts`。让 Tailwind 扫描 `src/components/`。H5 源码导入依赖样式；微信小程序按 [Wevu Registry](/guide/shadcn-mode) 配置 `weapp.styles`，在 `app.vue` 中先加载 `varo.css`，再加载组件样式和 `varo-agent.css`。保留默认的 attached setup，开启 `weapp.vue.template.nativeSlotContext` 与 `scopedSlotsRequireProps`。

## 接口

- `target: AgentArtifactReviewTarget | null`：传入 `fileId`、`versionId`、`title`、`annotations` 和 `review`。`title` 应让用户能核对文件名和版本。两个 ID 都是非空字符串；同一文件的新内容必须换版本 ID。`null` 不显示评审区。切换任一 ID 会清空草稿并取消确认。
- `annotations: readonly AgentArtifactAnnotation[]`：按展示顺序提供 `{ id, author, text }`，字段都是字符串，`id` 在该版本内唯一。批注按纯文本显示。
- `review: AgentArtifactReviewState`：`{ status: 'pending' }` 可评审；`{ status: 'approved' }` 和 `{ status: 'changes-requested', reason: string }` 只读。应用回填后才会显示新结论。
- `disabled?: boolean`、`busy?: boolean`：任一为真时禁止输入和提交，并撤销未完成的确认。用 `busy` 表示提交中，解锁后须重新确认。

`@review` 每次只发送一个 `AgentArtifactReviewIntent` 对象。每个对象都带 `{ fileId, versionId }`，并按 `action` 区分：

| 操作                | 其余字段                                | 条件                                                         |
| ------------------- | --------------------------------------- | ------------------------------------------------------------ |
| 添加批注            | `{ action: 'comment', text }`           | 去掉首尾空白后非空；发送后清空输入，不改变结论               |
| 要求修改            | `{ action: 'request-changes', reason }` | 必须在「评审意见」中填写非空修改原因；发送去掉首尾空白的文本 |
| 通过版本 → 确认通过 | `{ action: 'approve' }`                 | 只有第二次确认才发送；取消不发送，草稿不作为批注附送         |

## 应用回填结果

以下示例放在 `src/` 下；小程序改从 `wevu` 导入 `shallowRef`。示例只更新内存中的当前版本。真实应用应复核授权、版本和待评审状态，异步保存期间设置 `busy`，回填时再次核对请求与版本。评审请求不会执行工具、发布或修改文件。

```vue
<script setup lang="ts">
import type { AgentArtifactReviewIntent, AgentArtifactReviewTarget } from './components/agent-ui/agent-artifact-review.types'
import { shallowRef } from 'vue'
import AgentArtifactReview from './components/agent-ui/AgentArtifactReview.vue'

const target = shallowRef<AgentArtifactReviewTarget>({
  fileId: 'report',
  versionId: 'v2',
  title: '日报.md · V2',
  annotations: [],
  review: { status: 'pending' },
})

function accept(intent: AgentArtifactReviewIntent) {
  const current = target.value
  if (current.fileId !== intent.fileId || current.versionId !== intent.versionId || current.review.status !== 'pending') { return }
  if (intent.action === 'comment') {
    const note = { id: String(current.annotations.length), author: '我', text: intent.text }
    target.value = { ...current, annotations: [...current.annotations, note] }
    return
  }
  target.value = {
    ...current,
    review: intent.action === 'approve' ? { status: 'approved' } : { status: 'changes-requested', reason: intent.reason },
  }
}
</script>

<template>
  <AgentArtifactReview :target="target" @review="accept" />
</template>
```
