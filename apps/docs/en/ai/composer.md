# AgentComposer

Auto-growing prompt input, suggestions, keyboard submit, and send state.

## Demo

<AgentComponentDemo component="composer" locale="en" />

## Basic Usage

```vue
<script setup lang="ts">
import { AgentComposer } from '@/components/agent-ui'
</script>

<template>
  <AgentComposer v-model="prompt" :suggestions="suggestions" @submit="send" />
</template>
```

## Props

| Prop             | Type       | Default        | Description                                                                                                                         |
| ---------------- | ---------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `ariaLabel`      | `string`   | `Agent 输入`   | Accessible input name                                                                                                               |
| `busy`           | `boolean`  | `false`        | Blocks submission. H5 also disables editing; WeChat preserves draft editing.                                                        |
| `confirmHold`    | `boolean`  | `true`         | Keep the WeChat keyboard open after confirmation. [Slash commands](./agent-slash-commands) set this to `false` for touch selection. |
| `disabled`       | `boolean`  | `false`        | Disable editing and submitting                                                                                                      |
| `submitDisabled` | `boolean`  | `false`        | Allow editing but block submission                                                                                                  |
| `maxLength`      | `number`   | `4000` / `500` | Maximum input length (H5 / WeChat)                                                                                                  |
| `modelValue`     | `string`   | `''`           | Prompt value                                                                                                                        |
| `placeholder`    | `string`   | `—`            | Placeholder                                                                                                                         |
| `suggestions`    | `string[]` | `[]`           | Suggestions                                                                                                                         |

## Events

| Event               | Payload  | Description   |
| ------------------- | -------- | ------------- |
| `update:modelValue` | `string` | Update prompt |
| `submit`            | `string` | Submit prompt |

## Slots

| Slot       | Description         |
| ---------- | ------------------- |
| `leading`  | Leading action; H5  |
| `trailing` | Trailing action; H5 |

::: info Target notes

| Target | Import                                    |
| ------ | ----------------------------------------- |
| H5     | Named export from `@/components/agent-ui` |
| weapp  | `@/components/agent-ui/AgentComposer.vue` |

:::
