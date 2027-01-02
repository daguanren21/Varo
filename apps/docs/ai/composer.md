# AgentComposer

自动增长输入、建议词、键盘提交与发送状态。

## 案例

<AgentComponentDemo component="composer" locale="zh" />

## 基础用法

```vue
<script setup lang="ts">
import { AgentComposer } from '@/components/agent-ui'
</script>

<template>
  <AgentComposer v-model="prompt" :suggestions="suggestions" @submit="send" />
</template>
```

## Props

| Prop             | Type       | Default        | 说明                                                                                    |
| ---------------- | ---------- | -------------- | --------------------------------------------------------------------------------------- |
| `ariaLabel`      | `string`   | `Agent 输入`   | 输入区无障碍名称                                                                        |
| `busy`           | `boolean`  | `false`        | 禁止提交；H5 同时禁用编辑，小程序保留草稿编辑能力                                       |
| `confirmHold`    | `boolean`  | `true`         | 小程序确认后保持键盘打开；[快捷命令](./agent-slash-commands) 设为 `false`，方便点选命令 |
| `disabled`       | `boolean`  | `false`        | 禁用输入和提交                                                                          |
| `submitDisabled` | `boolean`  | `false`        | 允许编辑，但阻止提交                                                                    |
| `maxLength`      | `number`   | `4000` / `500` | 输入框最大长度（H5 / 小程序）                                                           |
| `modelValue`     | `string`   | `''`           | 输入内容                                                                                |
| `placeholder`    | `string`   | `—`            | 占位文案                                                                                |
| `suggestions`    | `string[]` | `[]`           | 提示建议                                                                                |

## Events

| Event               | Payload  | 说明       |
| ------------------- | -------- | ---------- |
| `update:modelValue` | `string` | 更新输入   |
| `submit`            | `string` | 提交提示词 |

## Slots

| Slot       | 说明         |
| ---------- | ------------ |
| `leading`  | 前置操作；H5 |
| `trailing` | 后置操作；H5 |

::: info 平台差异

| Target | Import                                    |
| ------ | ----------------------------------------- |
| H5     | Named export from `@/components/agent-ui` |
| weapp  | `@/components/agent-ui/AgentComposer.vue` |

:::
