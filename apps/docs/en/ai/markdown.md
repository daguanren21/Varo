# AgentMarkdown

A streaming-safe Markdown AST renderer.

## Demo

<AgentComponentDemo component="markdown" locale="en" />

## Basic Usage

```vue
<script setup lang="ts">
import { AgentMarkdown } from '@/components/agent-ui'

const markdownContent = '## Result\n\n**Ready**'
</script>

<template>
  <AgentMarkdown :content="markdownContent" final />
</template>
```

## Weapp Rendering

The native renderer reconciles stateless Markdown children by position when content is appended, replaced, cleared, or replayed. When editing Registry templates, do not use a loop index as a `wx:key` field name: it identifies an item property, not the loop position.

## Props

| Prop             | Type         | Default     | Description                                            |
| ---------------- | ------------ | ----------- | ------------------------------------------------------ |
| `className`      | `ClassValue` | `undefined` | Root classes merged by the target-specific `cn` helper |
| `content`        | `string`     | `''`        | Markdown content                                       |
| `customHtmlTags` | `string[]`   | `[]`        | Allowed custom tags                                    |
| `final`          | `boolean`    | `false`     | Whether input is final                                 |

## Events

| Event  | Payload  | Description   |
| ------ | -------- | ------------- |
| `link` | `string` | Link selected |

::: warning Mini-program rendering
Mini programs use the platform-neutral `stream-markdown-parser` to produce a safe AST. Plain text uses native `text` elements. Safe formatted inline nodes become WeChat `rich-text nodes`; headings, lists, code blocks, tables, images, and quotes use native nodes. Links bypass `rich-text` and emit `link` for the application to handle. Raw HTML is never injected.
:::

::: info Target notes

| Target | Import                                    |
| ------ | ----------------------------------------- |
| H5     | Named export from `@/components/agent-ui` |
| weapp  | `@/components/agent-ui/AgentMarkdown.vue` |

:::
