# Badge 徽标

## 演示

<PlatformTabsDemo example="badge" locale="zh" />

## 基础用法

```vue
<script setup lang="ts">
import { VBadge } from '@varo-ui/h5'
</script>

<template>
  <VBadge :content="3" size="sm" :class-names="{ content: 'unread-count' }" />
  <VBadge tone="primary">
    新
  </VBadge>
</template>
```

## 文字右上角角标

```vue
<template>
  <span class="badge-anchor">
    <span class="badge-anchor__label">
      消息
      <VBadge class="badge-anchor__mark" :content="3" aria-label="3 条未读消息" />
    </span>
  </span>
  <span class="badge-anchor">
    <span class="badge-anchor__label">
      通知
      <VBadge class="badge-anchor__mark" aria-label="新通知" dot />
    </span>
  </span>
</template>

<style scoped>
.badge-anchor {
  display: inline-flex;
  min-width: 72px;
  padding: 10px 14px;
  justify-content: center;
}

.badge-anchor + .badge-anchor {
  margin-left: 12px;
}

.badge-anchor__label {
  position: relative;
}

.badge-anchor__mark {
  position: absolute;
  top: 0;
  right: 0;
  transform: translate(70%, -55%);
}
</style>
```

## 计数与封顶

```vue
<template>
  <VBadge :content="12" />
  <VBadge :content="120" :max="99" tone="warning" />
</template>
```

## 零值与状态点

```vue
<template>
  <VBadge :content="0" show-zero tone="default" />
  <VBadge aria-label="在线" dot tone="success" />
</template>
```

## 变体与语义色

```vue
<template>
  <VBadge tone="primary">
    新
  </VBadge>
  <VBadge tone="success" variant="soft">
    稳定
  </VBadge>
  <VBadge tone="warning" variant="outline">
    审核
  </VBadge>
</template>
```

## Props

| Prop         | 类型                                                           | 默认值      | 描述             |
| ------------ | -------------------------------------------------------------- | ----------- | ---------------- |
| `content`    | `number \| string`                                             | `undefined` | 徽标内容         |
| `dot`        | `boolean`                                                      | `false`     | 仅显示状态点     |
| `max`        | `number`                                                       | `99`        | 数值内容的封顶值 |
| `showZero`   | `boolean`                                                      | `false`     | 显示数值 `0`     |
| `size`       | `'sm' \| 'md' \| 'lg'`                                         | `'md'`      | 徽标或状态点尺寸 |
| `classNames` | `object`                                                       | `undefined` | 为各部分追加类名 |
| `tone`       | `'default' \| 'primary' \| 'success' \| 'warning' \| 'danger'` | `'danger'`  | 语义色           |
| `variant`    | `'solid' \| 'soft' \| 'outline'`                               | `'solid'`   | 视觉变体         |

`classNames.root` 设置根元素的类名，`classNames.content` 只为非状态点的内容追加类名。H5 的 `class` 或 Wevu、React 的 `className` 优先于 `classNames.root`。

## Slots

| Slot      | 描述           |
| --------- | -------------- |
| `default` | 自定义徽标内容 |

## Data Attributes

| Attribute      | 描述         |
| -------------- | ------------ |
| `data-dot`     | 是否为状态点 |
| `data-size`    | 当前尺寸     |
| `data-tone`    | 当前语义色   |
| `data-variant` | 当前视觉变体 |
