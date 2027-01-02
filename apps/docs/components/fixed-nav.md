# FixedNav 悬浮导航

`VFixedNav` 提供可展开的快捷操作，稳定支持 H5 和微信小程序（`weapp`）。微信版内置视口停靠样式，H5 保留现有行为，由应用决定布局。

## 演示

<PlatformTabsDemo example="fixed-nav" locale="zh" />

H5 演示使用「操作」入口，包含「分享」「收藏」（徽标 `3`）和「客服」。小程序演示使用「快捷操作」入口，可通过「移到左侧」或「移到右侧」切换悬浮位置。

## H5 用法

```vue
<script setup lang="ts">
import { VFixedNav } from '@varo-ui/h5'
import { ref } from 'vue'

const visible = ref(true)
const selected = ref('')
const navList = [
  { id: 'share', text: '分享' },
  { id: 'favorite', text: '收藏', num: 3 },
  { id: 'support', text: '客服' },
]

function selectItem(item: { text: string }) {
  selected.value = item.text
  visible.value = false
}
</script>

<template>
  <VFixedNav v-model:visible="visible" :nav-list="navList" active-text="操作" @select="selectItem" />
  <p v-if="selected">
    已选择：{{ selected }}
  </p>
</template>
```

## 微信小程序用法

安装 Registry 项 `fixed-nav` 并导入原生 SFC。通过[全局样式入口](/guide/shadcn-mode#注册托管全局样式)加载 `varo.css` 和 `varo-fixed-nav.css`。

```bash
pnpm dlx @varo-ui/cli add --target weapp fixed-nav
```

也可从 `@varo-ui/weapp` 导入 `VFixedNav`，并按[安装指南](/guide/installation)接入原生包的全局样式。

```vue
<script setup lang="ts">
import type { FixedNavItem } from '@/components/ui/fixed-nav.types'
import { shallowRef } from 'wevu'
import VFixedNav from '@/components/ui/v-fixed-nav.vue'

const visible = shallowRef(false)
const selected = shallowRef('')
const navList: FixedNavItem[] = [
  { id: 'orders', text: '订单' },
  { id: 'messages', text: '消息', num: 2 },
  { id: 'help', text: '帮助', num: 0 },
]

function selectItem([item]: [FixedNavItem, number]) {
  selected.value = item.text
  visible.value = false
}
</script>

<template>
  <VFixedNav v-model:visible="visible" :nav-list="navList" active-text="快捷操作" @select="selectItem" />
  <text>{{ selected }}</text>
</template>
```

小程序版固定在视口左下角或右下角。CSS 在基础偏移上增加宿主提供的安全区距离，不支持时回退到基础偏移。组件无法得知自定义应用标签栏的高度；应用须自行预留空间，必要时将组件移出创建层叠上下文或应用了变换的容器。

## Props

| Prop             | 类型                | 默认值      | 描述                              |
| ---------------- | ------------------- | ----------- | --------------------------------- |
| `visible`        | `boolean`           | `undefined` | 受控展开状态，显式 `false` 为收起 |
| `defaultVisible` | `boolean`           | `false`     | 非受控的初始展开状态              |
| `navList`        | `FixedNavItem[]`    | `[]`        | 导航操作列表                      |
| `position`       | `'left' \| 'right'` | `'right'`   | 悬浮位置                          |
| `activeText`     | `string`            | `'导航'`    | 触发按钮文本                      |

未传入 `visible`（小程序初始化为 `null`）时，组件以 `defaultVisible` 初始化内部状态；受控时由父组件更新 `visible`。

`FixedNavItem` 包含必填 `text: string`，以及可选的 `id: string | number`、`icon: string`（图标文本）和 `num: number | string`（徽标）。提供 `id` 时，同一列表内必须唯一。数值 `0` 会显示为徽标。

## Events

| Event            | Payload                                              | 描述                        |
| ---------------- | ---------------------------------------------------- | --------------------------- |
| `update:visible` | `boolean`                                            | 请求展开或收起              |
| `visibleChange`  | `boolean`                                            | 在 `update:visible` 后发出  |
| `select`         | H5：`(item, index)`；Wevu：单个 `[item, index]` 元组 | 选择导航项，索引从 `0` 开始 |

选择导航项不会自动跳转或收起。由父组件处理操作，并在需要时将 `visible` 设为 `false`。

## 微信小程序 React

按[微信 React 接入说明](/guide/installation#weapp-react)加载全局样式。默认仍是固定按钮。启用 `draggable` 时注册一次 [varoReactHosts()](/guide/installation#weapp-react-hosts)。用 `varo add --target weapp-react fixed-nav` 安装源码后从 `src/components/ui/fixed-nav` 导入；npm 示例：

```tsx
import { VFixedNav } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

export function Shortcuts() {
  const [open, setOpen] = useState(false)
  const [place, choose] = useState('东门')
  return (
    <>
      <Text>{place}</Text>
      <VFixedNav
        draggable
        activeText="选点"
        visible={open}
        onVisibleChange={setOpen}
        navList={[{ text: '东门' }, { text: '西门' }]}
        onSelect={(item) => { choose(item.text); setOpen(false) }}
      />
    </>
  )
}
```

`visible` / `defaultVisible` 控制展开状态，`onSelect(item, index)` 只通知选择。`disabled` 禁用按钮、导航项和拖动。`id`、`className`、`style` 作用于根节点。

开启拖动后，`position` 选择初始停靠侧。拖动 88 × 44 px 的入口，松手默认吸附到最近的左右边缘，不会触发展开。用 `snap={false}` 自由停放。`dragPosition`、`defaultDragPosition`、`onDragPositionChange` 对应 [Drag](/components/drag) 的受控位置、非受控初值及松手回调，与菜单展开独立。

默认通过 [`createReactPage`](/guide/installation#weapp-react-page) 的窗口信息计算范围，左右和顶部留 12 px，底部留 72 px。也可将 `dragBounds` 设为 `{ left, right, top, bottom }`，指定入口左上角的视口坐标范围，此时不订阅页面窗口。使用短标签，避开带变换的祖先，按需为自定义标签栏和安全区预留空间。
