# AgentMarkdown

支持流式输入的安全 Markdown AST 渲染器。

## 案例

<AgentComponentDemo component="markdown" locale="zh" />

## 基础用法

```vue
<script setup lang="ts">
import { AgentMarkdown } from '@/components/agent-ui'

const markdownContent = '## Result\n\n**Ready**'
</script>

<template>
  <AgentMarkdown :content="markdownContent" final />
</template>
```

## Weapp 渲染

原生版本按位置更新无状态的 Markdown 子节点，支持内容追加、替换、清空和重播。修改 Registry 模板时，不要将循环索引写成 `wx:key` 字段名：它表示数据项属性，而不是循环位置。

## Props

| Prop             | Type         | Default     | 说明                               |
| ---------------- | ------------ | ----------- | ---------------------------------- |
| `className`      | `ClassValue` | `undefined` | 通过目标对应的 `cn` 合并根节点样式 |
| `content`        | `string`     | `''`        | Markdown 内容                      |
| `customHtmlTags` | `string[]`   | `[]`        | 允许的自定义标签                   |
| `final`          | `boolean`    | `false`     | 输入是否结束                       |

## Events

| Event  | Payload  | 说明     |
| ------ | -------- | -------- |
| `link` | `string` | 链接点击 |

::: warning 小程序渲染
小程序通过平台无关的 `stream-markdown-parser` 生成安全 AST。纯文本使用原生 `text`，带格式的安全行内节点转换为微信 `rich-text nodes`，标题、列表、代码块、表格、图片和引用使用原生小程序节点。链接不交给 `rich-text` 渲染，由应用通过 `link` 事件决定如何打开；原始 HTML 不会直接注入。
:::

::: info 平台差异

| Target | Import                                    |
| ------ | ----------------------------------------- |
| H5     | Named export from `@/components/agent-ui` |
| weapp  | `@/components/agent-ui/AgentMarkdown.vue` |

:::
