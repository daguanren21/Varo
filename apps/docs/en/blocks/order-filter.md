# Order Filter Block

`Order Filter` supports multiple statuses, amount limits, range validation, active filter and result counts, reset and apply. H5 and Wevu use the SFC below. For React on WeChat, see the [editable source example](#order-filter-react).

## Registry

- Targets: `h5`, `weapp`
- Dependencies: `components/button`, `components/checkbox`, `components/input-number`, `components/tag`, `utils/cn`
- File: `src/components/blocks/order-filter.vue`

```bash
pnpm dlx @varo-ui/cli add --target weapp blocks/order-filter
pnpm dlx @varo-ui/cli add --target h5 blocks/order-filter
```

## Boundary

The Block maintains local filter state. The business wrapper handles `apply` / `reset`, remote dictionaries, pagination, API parameter mapping and result requests.

## React for WeChat mini programs {#order-filter-react}

Enable `rangeSlider` to adjust the same amount draft with [two thumbs](/en/components/range) or enter exact amounts in the fields. This option requires the [host plugin](/en/guide/installation#weapp-react-hosts). An inverted range hides the slider until the inputs are corrected. The slider is off by default.

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/order-filter utils/react-page
```

Follow the [order filter setup](/en/guide/installation#weapp-react-order-filter) to enable dynamic rendering, install dependencies and load global styles. Import `OrderFilter`, `OrderFilterProps`, `OrderFilterValue` and `OrderStatusOption` by name from `src/components/blocks/order-filter.tsx`, not `@varo-ui/react`. The example places the filter and result side by side in a fragment at the page root. It fits the default [template depth of 4](/en/guide/installation#weapp-react-depth), including raw text (`#text`), without a host plugin.

### Preview and apply

Save this as `src/pages/orders/view.tsx`. The filter takes yuan. Like `RetailOrderSummary.total`, the sample `total` uses integer cents. Convert both limits with `Math.round(amount * 100)` before comparing the order total, including both endpoints.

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

Follow the [page entry guide](/en/guide/installation#weapp-react-page) to register the view in `src/pages/orders/index.ts`. Keep `index.json` beside it (`{}` is sufficient) and add `pages/orders/index` to the application's `pages` list.

```ts
import { createReactPage } from '../../lib/varo-react-page'
import { OrderFilterDemo } from './view'

Page(createReactPage(OrderFilterDemo))
```

The preview starts at 3 orders with 未应用 (not applied) below it. Select 待付款 (awaiting payment) and 待发货 (awaiting dispatch) to preview 2 orders. Raise the minimum to ¥50 to leave 1. Apply to show 已应用：1 笔 (1 applied). Reset restores the preview to 3 but leaves the applied count at 1 until you apply again.

### Draft and callbacks

- `statuses` takes a readonly `OrderStatusOption[]`. Each option has `{ label: string, value: CheckboxValue, disabled?: boolean }`. A `CheckboxValue` is a string, number or boolean. Duplicate option values or blank labels throw. Defaults are 待付款 (`pending_payment`), 待发货 (`pending_ship`) and 已完成 (`done`, completed).
- `initialValue` accepts optional `statuses`, `minPrice` and `maxPrice` fields and initializes the draft only on mount. Any selected status matches; `[]` means all. Amounts range from ¥0 to ¥9999 with up to two decimal places and a ¥50 step. An initial `0` is valid. Nonfinite or out-of-range initial amounts throw.
- `resultCount` accepts a number or a pure synchronous `(draft: OrderFilterValue) => number` function. Do not make requests or update state in it. If the minimum exceeds the maximum or a selected status is removed or disabled, the filter shows an error, skips the count function, hides the count and blocks apply. You can reset the draft.
- `onApply(value)` receives a fresh `{ statuses, minPrice, maxPrice }` snapshot even if unchanged. Reset restores only the draft to `[]`, `0`, `9999`. It calls `onReset(value)` only when the draft changes and does not trigger apply.
- `title` and `className` customize the heading and appearance. Use `error` for an application error. `disabled` or `loading` locks editing, reset and apply. If provided, `onCancel()` remains available while locked. The application closes the filter.

For the [order list](/en/components/order-card#retail-order-list), pass `retailOrderFilters.filter(({ value }) => value !== 'all')` as `statuses` instead of using the sample's default status codes. Open 添加物品 → 出行补给 → 示例订单 → 筛选订单 to try filters shared by the list and statistics view.

## Related

- [Build Your Own Block](/en/blocks/build-your-own)
