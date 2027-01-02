# Coupon

`VCoupon` displays a single coupon on WeChat `weapp-react`. Claim and selection are requests. The component never changes ownership, evaluates spending thresholds or deducts money from an order.

## Setup

Follow [WeChat React setup](/en/guide/installation#weapp-react) and load all installed global styles. Neither the standalone coupon nor the list requires `varoReactHosts()` on its own. For editable source, run `varo add --target weapp-react coupon` and import from `src/components/ui/coupon`. With npm:

```tsx
import { VCoupon } from '@varo-ui/react'
import { useState } from 'react'

export function Offer() {
  const [owned, setOwned] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  return (
    <VCoupon
      couponId="walk"
      title="Travel supplies"
      cents={200}
      status={owned ? 'owned' : 'available'}
      selected={selected === 'walk'}
      onClaim={() => setOwned(true)}
      onSelect={setSelected}
    />
  )
}
```

## State and events

- `couponId` is a non-empty business ID and `title` is the coupon name. `cents` must be a non-negative safe integer in hundredths. `symbol` defaults to `¥`. `description`, `validity` and `reason` display terms, validity and explanatory text. A reason alone does not block actions.
- `status="available"` only calls `onClaim(couponId)`; `owned` only calls `onSelect(couponId)`. `selected` only applies to `owned`. Selected, `used` and `expired` coupons show a state instead of an action. Missing callbacks, `disabled` and `loading` block the corresponding action.
- Override `available`, `owned`, `selected`, `used`, `expired` and `loading` text with `labels`. `id`, `className` and `style` apply to the root.
- The example uses local state. In a connected app, set `loading` while waiting, match the response to the current coupon ID, and update `status` or `selected` only after confirmation. The business service decides the final discount and payable amount.

## Coupon list Block {#retail-coupons}

For multiple coupons with eligibility and permission checks, install the Block including `VCoupon` and its dependencies:

```sh
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-coupons
```

`RetailCoupons` is editable project source, not an npm root export. Place this example in `src/`:

```tsx
import { useState } from 'react'
import { RetailCoupons } from './components/blocks/retail-coupons'

export function CouponList() {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  return (
    <RetailCoupons
      selectedId={selectedId}
      onSelect={setSelectedId}
      items={[
        { id: 'walk', title: 'Travel supplies', amount: 200, description: 'Spend ¥10 or more', validity: 'Current estimate', status: 'owned', eligible: true, canClaim: false, canSelect: true },
      ]}
    />
  )
}
```

`items` follows the [RetailCoupon contract](/en/blocks/retail-tools#retail-coupons), with `amount` in integer cents and unique IDs. Both `eligible` and the relevant `canClaim` or `canSelect` grant are required. `onClaim(id)` and `onSelect(id)` request distinct actions. Control selection with `selectedId`; pass `null` to clear. List-level `loading`, `busy` or `disabled` and item-level `busy` or `disabled` block actions. `error` displays a message without clearing items.

Open Add items → Travel supplies → Cart in the playground. The checked subtotal determines eligibility. Claiming does not apply a coupon. Select, switch or clear it explicitly. Dropping below the threshold removes the discount. The estimate never places an order or charges money.
