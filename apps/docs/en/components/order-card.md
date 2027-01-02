# OrderCard

`VOrderCard` displays one order in a WeChat mini program (`weapp-react`). The application supplies the status label, item count and order total, and handles viewing details separately from the primary action. To filter multiple orders by status, install the [order list Block](#retail-order-list) directly.

## Setup

Enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react). Choose one installation method:

- **npm**: run `pnpm add @varo-ui/react` and import `@varo-ui/react/style.css` in `src/app.css`.
- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react order-card` and install the dependencies the CLI reports. Import the component from `src/components/ui/order-card`. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. Do not also load the package stylesheet.

At the page root, the card fits the default template depth of 4. If you pass `src` for a thumbnail, register the [host plugin](/en/guide/installation#weapp-react-hosts) `varoReactHosts()` in `weapp-vite.config.ts`.

In this npm example, tap the product summary or **Order details** to see the order ID. Tap **Track** to see the packing status.

```tsx
import { VOrderCard } from '@varo-ui/react'
import { useState } from 'react'

export function OrderCardDemo() {
  const [note, setNote] = useState('Blue, 450 ml')
  return (
    <VOrderCard
      orderId="A1"
      createdAt="2026-10-02 10:30"
      title="Travel cup"
      statusLabel="Awaiting dispatch"
      itemCount={2}
      totalCents={2598}
      description={note}
      detailText="Order details"
      actionText="Track"
      onView={id => setNote(`Order ID: ${id}`)}
      onAction={id => setNote(`Packing order ${id}`)}
    />
  )
}
```

## Fields and actions

- `VOrderCardProps` requires `orderId`, `createdAt`, `title`, `statusLabel`, `itemCount` and `totalCents`. The card throws for a blank ID, a count other than a positive safe integer or a total other than a nonnegative safe integer in cents. `2598` means ¥25.98 for the order, not per unit.
- `src`, `description` and `tone` set the thumbnail, extra detail and status tag tone (`VTagProps['tone']`). `id`, `className` and `style` apply to the outer container.
- Both the summary and the detail button call `onView(orderId)`. The primary button calls only `onAction(orderId)`. `detailText` defaults to 订单详情 and `actionText` to 处理订单. Omitting a handler hides its button. Without `onView`, the summary is static.
- `viewDisabled` disables the summary and detail button. `actionDisabled` disables only the primary action. `busy` or `disabled` locks both paths. Changes to the order, permissions or lock state invalidate earlier taps instead of replaying them later.

## Retail order list Block {#retail-order-list}

`RetailOrderList` is editable source only, not an export of `@varo-ui/react`. This command includes the order card and retail utilities:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-order-list
```

Install the dependencies the CLI reports and load global styles as described for editable source above. In `weapp-vite.config.ts`, import `varoReactHosts` from `./src/lib/varo-react-weapp-vite.ts` and register [`varoReactHosts({ maxDepth: 8 })`](/en/guide/installation#weapp-react-depth) once.

Place this example under `src/`. You can view A1 but cannot pay for it. Filter by 已完成 (completed) and tap 再次购买 (buy again) on B2 to preview the product name. Only B2 stays locked until you close the preview. Switch back to 全部 (all) to view A1 while the preview is open.

```tsx
import type { RetailOrderFilter, RetailOrderIntent } from './components/blocks/retail-order-list'
import type { RetailOrderSummary } from './lib/retail'
import { useState } from 'react'
import { RetailOrderList } from './components/blocks/retail-order-list'
import { VButton } from './components/ui/button'
import { normalizeRetailProduct } from './lib/retail'

const cup = normalizeRetailProduct({ id: 'cup', name: 'Travel cup', price: 1299 })
const orders: RetailOrderSummary[] = [
  { id: 'A1', createdAt: '2026-10-03', status: 'pending-payment', preview: cup, itemCount: 2, total: 2598 },
  { id: 'B2', createdAt: '2026-10-02', status: 'completed', preview: cup, itemCount: 1, total: 1299 },
]

export function RetailOrderListDemo() {
  const [status, setStatus] = useState<RetailOrderFilter>('all')
  const [title, setTitle] = useState('Sample orders')
  const [pending, setPending] = useState<RetailOrderIntent | null>(null)
  return (
    <>
      <RetailOrderList
        orders={orders}
        title={title}
        status={status}
        onStatusChange={setStatus}
        onView={order => setTitle(`${order.id}: ${order.itemCount} units`)}
        canAct={(order, action) => order.id === 'B2' && action === 'rebuy'}
        onAction={setPending}
        busyId={pending?.order.id}
      />
      {pending && (
        <VButton onClick={() => setPending(null)}>
          {`Close preview: ${pending.order.preview.name}`}
        </VButton>
      )}
    </>
  )
}
```

### Data and status filters

Import `RetailOrderList`, `RetailOrderListProps`, `RetailOrderFilter`, `RetailOrderAction` and `RetailOrderIntent` from `src/components/blocks/retail-order-list`. `RetailOrderSummary` and `normalizeRetailProduct` come from `src/lib/retail`.

The same module exports `retailOrderFilters` as `{ value, label }` entries in display order. For single-status filtering, share one `status` between the list and [order statistics](/en/guide/installation#weapp-react-statistics).

For multiple statuses and amount limits, include [blocks/order-filter](/en/blocks/order-filter#order-filter-react) in the same install command. Pass `retailOrderFilters.filter(({ value }) => value !== 'all')` to the `statuses` prop of `OrderFilter`. An empty selection means all. Commit the draft only in `onApply`. Convert both limits from yuan to integer cents with `Math.round(amount * 100)` and compare them with each order's `total`, including both endpoints.

In 添加物品 → 出行补给 → 示例订单 → [筛选订单](/en/guide/installation#weapp-react-order-filter), the list and statistics view share the applied filters. For multiple statuses, pass the list only orders within the amount range that match any selected status. Omit `status` and `onStatusChange`. Both views hide single-status shortcuts to avoid filtering those orders again by just one status.

- Pass the required `orders: readonly RetailOrderSummary[]`. Each `id` must be nonblank and unique. `createdAt` is display text and `preview` is the featured product. `itemCount` and `total` supply the card's count and total in integer cents. The Block does not calculate the total from the preview price. It checks every order before filtering and throws for invalid IDs, statuses, counts or totals, even on hidden rows.
- `title` sets the list heading. The controlled `status` takes a `RetailOrderFilter`: `all` by default or any status below. The segmented control appears only when you supply `onStatusChange(next)`. It shows 全部 (all) followed by the five options in table order. Pass the new `status` back to change the results. If no orders match, the list shows 暂无相关订单.

| `status`           | Status label | `RetailOrderAction` | Primary button                  |
| ------------------ | ------------ | ------------------- | ------------------------------- |
| `pending-payment`  | 待付款       | `pay`               | 立即付款 (pay now)              |
| `pending-delivery` | 待发货       | `track`             | 查看进度 (track)                |
| `pending-receipt`  | 待收货       | `confirm-receipt`   | 确认收货 (confirm receipt)      |
| `completed`        | 已完成       | `rebuy`             | 再次购买 (buy again)            |
| `after-sale`       | 售后中       | `after-sale`        | 查看售后 (view service request) |

### Permissions and pending requests

- Viewing requires `onView(order)`. If supplied, `canView(order)` must also return `true`. The primary action has a separate grant: omitting `onAction` hides its button. With a handler, the button remains disabled unless `canAct(order, action)` explicitly returns `true`. Status selects the action, not the permission.
- `onAction` receives a `RetailOrderIntent`: `{ order, action }`. Callbacks receive detached order snapshots, including copies of `preview` and `preview.tags`. Update `orders` to commit new state.
- `disabled` or `loading` locks all interactions. Set `busyId` to the order ID while a request is pending and clear it when the request ends. This locks only that row's details and primary action. `error` preserves data, viewing and filtering but blocks all primary actions. Supply `onRetry()` for manual retry on error.
- The application handles navigation, confirmation, requests, errors and refreshes. The server must recheck order ownership, current status, amounts and permissions and prevent duplicate operations. The Block makes no network requests and does not change orders itself.

添加物品 → 出行补给 → 示例订单 uses local records. Confirming simulated receipt moves an order to Completed. Registering a simulated after-sales request on the [sample receipt](/en/components/price-breakdown#retail-receipt) moves its order to After-sales. Leaving Travel supplies resets both changes. 再次购买 opens product details without adding anything to the cart. The example does not place orders, take payment, confirm actual delivery or issue refunds.
