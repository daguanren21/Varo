# Order Filter Block

`Order Filter` 支持多选订单状态、设置金额范围、校验区间、查看活动条件数和结果数，以及重置和应用筛选。H5 和 Wevu 使用下方 SFC；微信小程序使用 [React 源码示例](#order-filter-react)。

## Registry

- Targets: `h5`、`weapp`
- Dependencies: `components/button`、`components/checkbox`、`components/input-number`、`components/tag`、`utils/cn`
- File: `src/components/blocks/order-filter.vue`

```bash
pnpm dlx @varo-ui/cli add --target weapp blocks/order-filter
pnpm dlx @varo-ui/cli add --target h5 blocks/order-filter
```

## 边界

Block 维护界面筛选状态。业务 wrapper 处理 `apply` / `reset`，负责远程状态字典、分页、接口参数映射和结果请求。

## 微信小程序 React {#order-filter-react}

设置 `rangeSlider` 后，可拖动[双滑块](/components/range)调整同一份金额草稿，也能直接输入精确到分的金额。此模式需要[宿主插件](/guide/installation#weapp-react-hosts)。最低金额高于最高金额时隐藏滑块，两个输入框仍可纠正。默认不显示滑块。

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/order-filter utils/react-page
```

按[订单筛选接入说明](/guide/installation#weapp-react-order-filter)启用动态渲染、安装依赖并加载全局样式。`OrderFilter`、`OrderFilterProps`、`OrderFilterValue` 和 `OrderStatusOption` 从 `src/components/blocks/order-filter.tsx` 具名导入，不是 `@varo-ui/react` 的导出。示例用 Fragment 将筛选器和结果并列放在页面根部，默认[模板深度 4](/guide/installation#weapp-react-depth)（含原始文本 `#text`）即可，无需宿主插件。

### 预览与应用

将以下内容保存为 `src/pages/orders/view.tsx`。筛选器用元，示例订单的 `total` 和 `RetailOrderSummary.total` 一样用整数分。先用 `Math.round(amount * 100)` 转换上下限，再比较订单总额，两端都包含在内。

```tsx
import type { OrderFilterValue } from '../../components/blocks/order-filter'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { OrderFilter } from '../../components/blocks/order-filter'

const orders = [
  { status: 'pending_payment', total: 2598 },
  { status: 'pending_ship', total: 5000 },
  { status: 'done', total: 1299 },
]

function countOrders({ statuses, minPrice, maxPrice }: OrderFilterValue) {
  const min = Math.round(minPrice * 100)
  const max = Math.round(maxPrice * 100)
  let count = 0
  for (const { status, total } of orders) {
    if (statuses.length && !statuses.includes(status)) { continue }
    if (total >= min && total <= max) { count++ }
  }
  return count
}

export function OrderFilterDemo() {
  const [applied, setApplied] = useState<OrderFilterValue>()
  return (
    <>
      <OrderFilter title="筛选订单" resultCount={countOrders} onApply={setApplied} />
      <Text>{applied ? `已应用：${countOrders(applied)} 笔` : '未应用'}</Text>
    </>
  )
}
```

按[页面入口](/guide/installation#weapp-react-page)在 `src/pages/orders/index.ts` 注册。保留同目录的 `index.json`（可为 `{}`），将 `pages/orders/index` 加入应用的 `pages` 列表。

```ts
import { createReactPage } from '../../lib/varo-react-page'
import { OrderFilterDemo } from './view'

Page(createReactPage(OrderFilterDemo))
```

初始预览 3 笔，下方显示「未应用」。勾选「待付款」和「待发货」后预览 2 笔，最低金额加到 50 元后只剩 1 笔。应用后显示「已应用：1 笔」。重置时预览回到 3 笔，下方仍显示 1 笔，直到再次应用。

### 草稿与回调

- `statuses` 接受只读的 `OrderStatusOption[]`，每项为 `{ label: string, value: CheckboxValue, disabled?: boolean }`。`CheckboxValue` 可以是字符串、数字或布尔值。选项值重复或标签为空白时抛错。默认选项是待付款 `pending_payment`、待发货 `pending_ship` 和已完成 `done`。
- `initialValue` 的 `statuses`、`minPrice`、`maxPrice` 都可省略，只在挂载时初始化草稿。多选时匹配任一状态，`[]` 表示全部。金额为 0–9999 元，最多两位小数，步长 50 元。初值 `0` 有效，非有限或越界金额会抛错。
- `resultCount` 可传数字或同步纯函数 `(draft: OrderFilterValue) => number`，不要在函数中发请求或更新状态。最低金额高于最高金额，或已选状态被移除、禁用时，显示错误，不计算或展示结果数，也不能应用。可重置草稿。
- 应用时 `onApply(value)` 收到新的 `{ statuses, minPrice, maxPrice }` 快照，即使草稿未变。重置只将草稿恢复为 `[]`、`0`、`9999`，仅在值发生变化时调用 `onReset(value)`，不会触发应用。
- `title`、`className` 设置标题和外观，`error` 显示业务错误。`disabled` 或 `loading` 禁止编辑、重置和应用。传入 `onCancel()` 后，即使锁定仍可取消，由应用关闭筛选器。

接入[订单列表](/components/order-card#retail-order-list)时，用 `retailOrderFilters.filter(({ value }) => value !== 'all')` 作为 `statuses`，不要把上面示例的默认状态码用于零售订单。可在「添加物品 → 出行补给 → 示例订单 → 筛选订单」试用列表和统计页共用的筛选条件。

## 相关文档

- [构建你自己的 Block](/blocks/build-your-own)
