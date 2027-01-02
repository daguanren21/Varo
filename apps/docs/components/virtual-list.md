# VirtualList 虚拟列表

`VVirtualList` 仅用于微信小程序 `weapp-react`。启用[动态渲染和全局样式](/guide/installation#weapp-react)，注册一次[宿主插件](/guide/installation#weapp-react-hosts) `varoReactHosts()`。列表滚动的是内部 `scroll-view`，不依赖页面触底事件。

```bash
pnpm dlx @varo-ui/cli add --target weapp-react virtual-list
```

以下示例使用 npm 入口。源码安装时从 `src/components/ui/virtual-list` 导入列表，从 `src/lib/varo-react-weapp-vite.ts` 导入构建插件。按[页面入口](/guide/installation#weapp-react-page)注册 `Inventory`；嵌套复杂行时请计算[模板深度](/guide/installation#weapp-react-depth)。

## 跳转与变高行

```tsx
import { VVirtualList } from '@varo-ui/react'
import { Button, Text } from '@weapp-vite/react'
import { useState } from 'react'

const items = Array.from({ length: 10000 }, (_, id) => ({ id }))
const itemHeight = ({ id }: { id: number }) => id % 4 === 0 ? 68 : 44
function renderItem({ id }: { id: number }) {
  return (
    <Text>
      货位
      {id + 1}
    </Text>
  )
}

export function Inventory() {
  const [index, setIndex] = useState(0)
  return (
    <>
      <Button onTap={() => setIndex(8000)}>跳到第 8001 行</Button>
      <Text>
        首行：
        {index + 1}
      </Text>
      <VVirtualList
        items={items}
        height={240}
        itemHeight={itemHeight}
        scrollToIndex={index}
        onIndexChange={setIndex}
        renderItem={renderItem}
      />
    </>
  )
}
```

- 每行有唯一、稳定的 `id`（字符串或有限数字，`0` 与 `'0'` 不同）。`renderItem(item, index)` 只渲染可见行及上下各 `overscan` 行（默认 2，非负整数）。离开窗口的行会卸载，编辑状态应按 ID 保存在外部。
- 原生 `scroll-view` 管理实时滚动位置。可见首尾行都没变时，列表不会逐像素回写 `scrollTop` 或重绘行。首行变化时仍会触发 `onIndexChange`。保持 `renderItem` 和未修改的数据项引用稳定，可复用窗口内重叠的行。
- `height` 是视口高度；`itemHeight` 接受固定值或 `(item, index) => number`。高度以 px 计，至少为 1，包含整行间距。超出行高的内容会被裁剪。固定行高直接计算偏移，变高行通过累计高度二分查找。
- 行展开时更新 `itemHeight` 回调；有实际测量值时传 `measuredHeights`，如 `new Map([[0, 92]])`。相同 ID 的测量值优先于回调；移除记录可恢复估算。组件不自动测量内容。`items`、行高回调或测量表引用改变时重建索引，成本与总行数成正比。用不可变替换批量提交变化，滚动期间保持引用稳定。
- 非受控模式用 `defaultScrollToIndex` 指定初始位置。更新高度或插入数据时保留首行 ID 和行内偏移；行消失时回退到原索引。受控模式用 `scrollToIndex` 指定从 0 开始的索引，滚动跨行时用 `onIndexChange(index)` 接受新位置，否则回到已接受的位置。受控索引优先于 ID，重排时请同步更新索引。跳转受滚动边界限制，末尾几行不一定能贴顶。

## 加载更多

`onLoad` 响应原生触底、滚至末尾或列表下方的加载按钮，短列表可直接点击。三者共享请求锁，直至行数或 `loading`、`errorText`、`finished` 改变。由应用发起请求、传入 `loading`、追加数据并结束加载。失败时传非空 `errorText`，仅可手动重试，优先调用 `onRetry`，否则调用 `onLoad`。`finished` 阻止继续加载；`disabled` 暂停滚动和加载，但不替代行内控件自己的禁用设置。

`emptyText`、`loadingText`、`loadText`、`retryText`、`finishedText` 覆盖默认文案。状态与按钮位于视口外。`id`、`className`、`style` 作用于外层容器。
