# OrderCard 订单卡片

`VOrderCard` 在微信小程序 `weapp-react` 中展示一笔订单。应用提供状态文案、件数和订单总额，分别处理查看详情和主操作。需要按状态筛选多笔订单时，直接安装[订单列表 Block](#retail-order-list)。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)启用动态渲染，选择一种安装方式：

- **npm**：执行 `pnpm add @varo-ui/react`，在 `src/app.css` 中导入 `@varo-ui/react/style.css`。
- **可编辑源码**：执行 `pnpm dlx @varo-ui/cli add --target weapp-react order-card`，安装 CLI 列出的依赖。从 `src/components/ui/order-card` 导入组件。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要同时加载包样式。

卡片放在页面根部时，默认模板深度 4 即可。传 `src` 显示缩略图时，在 `weapp-vite.config.ts` 中注册[宿主插件](/guide/installation#weapp-react-hosts) `varoReactHosts()`。

以下 npm 示例中，点商品摘要或「订单详情」显示订单号，点「查看进度」显示备货信息。

```tsx
import { VOrderCard } from '@varo-ui/react'
import { useState } from 'react'

export function OrderCardDemo() {
  const [note, setNote] = useState('蓝色，450 ml')
  return (
    <VOrderCard
      orderId="A1"
      createdAt="2026-10-02 10:30"
      title="随行杯"
      statusLabel="待发货"
      itemCount={2}
      totalCents={2598}
      description={note}
      actionText="查看进度"
      onView={id => setNote(`订单号：${id}`)}
      onAction={id => setNote(`${id} 正在备货`)}
    />
  )
}
```

## 字段与操作

- `VOrderCardProps` 必传 `orderId`、`createdAt`、`title`、`statusLabel`、`itemCount` 和 `totalCents`。订单号不能是空白字符串，件数须为正安全整数，总额须为非负安全整数分，否则抛错。`2598` 表示 ¥25.98，不是单价。
- `src`、`description` 和 `tone` 分别设置缩略图、补充说明和状态标签色调（`VTagProps['tone']`）。`id`、`className` 和 `style` 用于外层容器。
- 商品摘要和详情按钮都调用 `onView(orderId)`，主按钮只调用 `onAction(orderId)`。`detailText` 默认「订单详情」，`actionText` 默认「处理订单」。不传回调时隐藏对应按钮；没有 `onView` 时摘要只读。
- `viewDisabled` 禁用摘要和详情按钮，`actionDisabled` 只禁用主操作。`busy` 或 `disabled` 同时锁定两条路径。更换订单、改变权限或锁定状态后，旧点击不会在恢复时补发。

## 订单列表 Block {#retail-order-list}

`RetailOrderList` 只提供可编辑源码，不从 `@varo-ui/react` 导入。以下命令已包含订单卡片和零售工具：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-order-list
```

安装 CLI 列出的依赖并按上方源码方式加载全局样式。在 `weapp-vite.config.ts` 中从 `./src/lib/varo-react-weapp-vite.ts` 导入 `varoReactHosts`，只注册一次 [`varoReactHosts({ maxDepth: 8 })`](/guide/installation#weapp-react-depth)。

把示例放在 `src/` 下。A1 可以查看，但不能付款。筛选「已完成」，点 B2 的「再次购买」可预览商品名。关闭预览前只有 B2 被锁定，切回「全部」仍可查看 A1。

```tsx
import type { RetailOrderFilter, RetailOrderIntent } from './components/blocks/retail-order-list'
import type { RetailOrderSummary } from './lib/retail'
import { useState } from 'react'
import { RetailOrderList } from './components/blocks/retail-order-list'
import { VButton } from './components/ui/button'
import { normalizeRetailProduct } from './lib/retail'

const cup = normalizeRetailProduct({ id: 'cup', name: '随行杯', price: 1299 })
const orders: RetailOrderSummary[] = [
  { id: 'A1', createdAt: '2026-10-03', status: 'pending-payment', preview: cup, itemCount: 2, total: 2598 },
  { id: 'B2', createdAt: '2026-10-02', status: 'completed', preview: cup, itemCount: 1, total: 1299 },
]

export function RetailOrderListDemo() {
  const [status, setStatus] = useState<RetailOrderFilter>('all')
  const [title, setTitle] = useState('示例订单')
  const [pending, setPending] = useState<RetailOrderIntent | null>(null)
  return (
    <>
      <RetailOrderList
        orders={orders}
        title={title}
        status={status}
        onStatusChange={setStatus}
        onView={order => setTitle(`${order.id}：${order.itemCount} 件`)}
        canAct={(order, action) => order.id === 'B2' && action === 'rebuy'}
        onAction={setPending}
        busyId={pending?.order.id}
      />
      {pending && (
        <VButton onClick={() => setPending(null)}>
          {`关闭预览：${pending.order.preview.name}`}
        </VButton>
      )}
    </>
  )
}
```

### 数据和状态筛选

从 `src/components/blocks/retail-order-list` 导入 `RetailOrderList`、`RetailOrderListProps`、`RetailOrderFilter`、`RetailOrderAction` 和 `RetailOrderIntent`。`RetailOrderSummary` 和 `normalizeRetailProduct` 来自 `src/lib/retail`。

同一模块导出 `retailOrderFilters`，按显示顺序提供 `{ value, label }`。只按单个状态筛选时，让列表与[订单统计](/guide/installation#weapp-react-statistics)共用一个 `status`。

需要多选和金额范围时，在同一条安装命令中加入 [blocks/order-filter](/blocks/order-filter#order-filter-react)。将 `retailOrderFilters.filter(({ value }) => value !== 'all')` 传给 `OrderFilter` 的 `statuses`，空选择表示全部。仅在 `onApply` 中保存筛选草稿。用 `Math.round(amount * 100)` 把上下限从元转成整数分，与订单的 `total` 比较，包含两个端点。

在「添加物品 → 出行补给 → 示例订单 → [筛选订单](/guide/installation#weapp-react-order-filter)」中，列表和统计页共用已应用的条件。多选时，先按金额和任一已选状态筛出订单，再传给列表，省略 `status` 和 `onStatusChange`。两处都隐藏单状态快捷选项，避免再按一个状态过滤。

- 必传 `orders: readonly RetailOrderSummary[]`。每笔订单的 `id` 须非空白且唯一；`createdAt` 是展示文本，`preview` 是预览商品。`itemCount` 和 `total` 分别对应卡片的件数和总额（整数分），不按预览商品的单价推算。筛选前会校验全部订单，标识、状态、件数或总额无效时抛错，即使该行不会显示。
- `title` 设置列表标题。`status` 是受控的 `RetailOrderFilter`，默认为 `all`，也可传下表中的任一状态。仅提供 `onStatusChange(next)` 时才显示分段选择器；「全部」之后依次为以下五项。应用回传新 `status` 才切换结果。无匹配记录时显示「暂无相关订单」。

| `status`           | 状态   | `RetailOrderAction` | 主按钮   |
| ------------------ | ------ | ------------------- | -------- |
| `pending-payment`  | 待付款 | `pay`               | 立即付款 |
| `pending-delivery` | 待发货 | `track`             | 查看进度 |
| `pending-receipt`  | 待收货 | `confirm-receipt`   | 确认收货 |
| `completed`        | 已完成 | `rebuy`             | 再次购买 |
| `after-sale`       | 售后中 | `after-sale`        | 查看售后 |

### 授权与请求中状态

- 查看需要 `onView(order)`。如果提供了 `canView(order)`，它还必须返回 `true`。主操作单独授权：不传 `onAction` 时隐藏主按钮，传入后只有 `canAct(order, action)` 明确返回 `true` 才启用。订单状态只决定操作类型，不代表授权。
- `onAction` 接收 `RetailOrderIntent`，即 `{ order, action }`。回调拿到的是独立订单快照，`preview` 和 `preview.tags` 也已复制。应用通过更新 `orders` 提交新状态。
- `disabled` 或 `loading` 锁定全部交互。单笔请求开始时将 `busyId` 设为订单号，结束后清除；仅该行的查看和主操作被锁定。`error` 保留数据、查看和筛选，但阻止所有主操作。出错时提供 `onRetry()` 才能手动重试。
- 应用负责跳转、确认、请求、错误反馈和刷新。服务端须重新核对订单归属、最新状态、金额与操作权限，防止重复执行。Block 不请求网络，也不会自行更改订单。

「添加物品 → 出行补给 → 示例订单」只使用本地记录。确认模拟收货会把订单移到「已完成」；在[历史凭证](/components/price-breakdown#retail-receipt)中登记模拟售后会把对应订单移到「售后中」。离开「出行补给」后重置。「再次购买」只打开商品详情，不自动加购。示例不会实际下单、付款、确认收货或退款。
