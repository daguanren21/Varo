# PriceBreakdown

`VPriceBreakdown` displays application-supplied rows and a total on WeChat `weapp-react`. The total stays visible when collapsed. It never sums the rows or infers payment success.

## Setup

Load all installed global styles as described in [WeChat React setup](/en/guide/installation#weapp-react). The component needs no `varoReactHosts()` on its own. For editable source, run `varo add --target weapp-react price-breakdown` and import from `src/components/ui/price-breakdown`. With npm:

```tsx
import { VPriceBreakdown } from '@varo-ui/react'
import { useState } from 'react'

const items = [
  { id: 'goods', label: 'Goods', amount: 2180 },
  { id: 'coupon', label: 'Group coupon', amount: -500 },
]

export function Estimate() {
  const [expanded, setExpanded] = useState(true)
  return (
    <VPriceBreakdown
      title="Travel supplies"
      items={items}
      totalCents={1680}
      totalLabel="Estimate"
      collapsible
      expanded={expanded}
      onExpandedChange={setExpanded}
    />
  )
}
```

## Amounts and disclosure

- `items` is a readonly `PriceBreakdownItem[]`. Each row has a unique non-empty `id`, a `label` and an `amount`. Both `amount` and the required `totalCents` are safe integers in cents. Negative and zero amounts are valid. IDs and amounts are checked even when collapsed. The total is independent: an unpaid receipt can show charges and zero paid.
- `title` is optional. `totalLabel` defaults to `合计`. `symbol` and `thousands` apply to [VPrice](/en/components/price) on every row and the total. `id`, `className` and `style` apply to the container.
- Rows always show by default. Enable `collapsible` for local state initialized with `defaultExpanded` (default `true`) or controlled state via `expanded`. A tap calls `onExpandedChange(next)`; parent updates do not. `disabled` prevents toggling. Empty lists have no toggle. Customize labels with `expandText` and `collapseText`.

Open Add items → Travel supplies → Cart → Estimate in the playground. Only checked goods and the selected coupon appear. Toggling details or returning to edit does not change the cart.

## Order receipt Block {#retail-receipt}

To display order and payment states, product lines and the actual amount paid, install the complete Block:

```sh
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-receipt
```

`RetailReceiptBlock` is editable TSX, not an npm root export. At default template depth, place it at page root. This example lives in `src/` and receives [RetailReceipt data and permissions](/en/blocks/retail-tools#retail-receipt) from the caller:

```tsx
import type { RetailReceiptIntent } from './components/blocks/retail-receipt'
import type { RetailReceipt } from './components/blocks/retail-receipt.types'
import { RetailReceiptBlock } from './components/blocks/retail-receipt'

export function ReceiptPage(props: {
  receipt: RetailReceipt | null
  onRequest: (intent: RetailReceiptIntent) => void
}) {
  return <RetailReceiptBlock receipt={props.receipt} onAction={props.onRequest} />
}
```

`loading`, `busy`, `disabled` or an absent `onAction` blocks actions. `error` keeps existing data visible. Each action requires an explicit `true` in `grants`. `onAction({ receiptId, orderId, action })` only requests `refund`, `contact` or `download`. The application must recheck the receipt, order and grants, then handle confirmation, execution and errors.

Travel supplies → Sample historical receipt shares a local record with [sample orders](/en/components/order-card#retail-order-list). Registering a simulated after-sales request moves the order to After-sales without creating an order, changing the paid amount or issuing a refund. Leaving Travel supplies resets the sample.
