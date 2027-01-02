# AddressCard

`VAddressCard` shows one delivery address in a WeChat mini program (`weapp-react`). The application decides whether to allow selection or editing. Use the [address list](/en/components/address-list) to choose between addresses and the [address form](/en/components/address-edit) to add or edit one. To review products, shipping and discounts together, install the [checkout Block](#retail-checkout) directly.

## Setup

Enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react). At the page root, the card uses built-in hosts at the default depth of 4 without a plugin. Choose one installation method:

- **npm**: run `pnpm add @varo-ui/react` and import `@varo-ui/react/style.css` in `src/app.css`.
- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react address-card` and install the dependencies the CLI reports. Import the component from `src/components/ui/address-card`. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. Do not also load the package stylesheet.

This npm example uses a fictional address. Tap **Choose delivery address** to see `****0042`. **Switch locker** changes only the locker. Tapping the card body clears the selection.

```tsx
import { VAddressCard } from '@varo-ui/react'
import { useState } from 'react'

export function AddressCardDemo() {
  const [chosen, setChosen] = useState(false)
  const [locker, setLocker] = useState('A')
  if (!chosen) {
    return <VAddressCard placeholder="Choose delivery address" onSelect={() => setChosen(true)} />
  }
  return (
    <VAddressCard
      name="Demo guest"
      phone="000-000-0042"
      detail={`Demo station, locker ${locker}`}
      isDefault
      selected
      actionText="Clear selection"
      editText="Switch locker"
      onSelect={() => setChosen(false)}
      onEdit={() => setLocker(value => value === 'A' ? 'B' : 'A')}
    />
  )
}
```

## Display and permissions

All `VAddressCardProps` fields are optional. Pass `name`, `phone` and `detail` directly, not an address object. `isDefault` marks the default address, while `selected` marks the current choice. Customize the empty state, selection and edit labels with `placeholder`, `actionText` and `editText`. `id`, `className` and `style` apply to the outer container.

- `maskPhone` defaults to `true`. For more than four digits, host nodes receive only `****` followed by the last four digits. Four or fewer digits display as `****`. Only `maskPhone={false}` shows the original text. **Masking is for presentation only.** It does not change the source data or hide the name or address details. Check authorization before displaying personal information.
- Omit `onSelect()` for a static card body. Supply `onEdit()` separately to offer editing. Neither action triggers the other or bubbles to the parent. The card does not read contacts, request WeChat permissions or change the address itself.
- `disabled` or `busy` locks both actions. Replacing the address, withdrawing permission or locking the card discards earlier taps instead of replaying them later.

## Retail checkout Block {#retail-checkout}

`RetailCheckout` is editable source only, not an export of `@varo-ui/react`. This command includes the address card and retail utilities:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-checkout
```

Install the dependencies the CLI reports and load global styles as described for editable source above. Product images and nested content require the [host plugin](/en/guide/installation#weapp-react-hosts). In `weapp-vite.config.ts`, import `varoReactHosts` from `./src/lib/varo-react-weapp-vite.ts` and register [`varoReactHosts({ maxDepth: 8 })`](/en/guide/installation#weapp-react-depth) once.

Place this example under `src/`. Tap the address card to select a fictional locker, then tap **Check total**. Only the two selected cups count: `1299 × 2 + 500 - 300 = 2798` cents. Tapping the address again switches lockers and clears the previous result.

```tsx
import type { RetailAddressSummary } from './lib/retail'
import { useState } from 'react'
import { RetailCheckout } from './components/blocks/retail-checkout'
import { normalizeRetailProduct } from './lib/retail'

const cup = normalizeRetailProduct({ id: 'cup', name: 'Travel cup', price: 1299, stock: 3 })
const tea = normalizeRetailProduct({ id: 'tea', name: 'Tea bag', price: 500, stock: 1 })
const items = [
  { product: cup, quantity: 2, selected: true },
  { product: tea, quantity: 1, selected: false },
]
const lockerA = { name: 'Demo guest', phone: '000-000-0042', detail: 'Demo station, locker A' }
const lockerB = { ...lockerA, detail: 'Demo station, locker B' }

export function RetailCheckoutDemo() {
  const [address, setAddress] = useState<RetailAddressSummary | null>(null)
  const [estimate, setEstimate] = useState('')
  function chooseAddress() {
    setAddress(current => current === lockerA ? lockerB : lockerA)
    setEstimate('')
  }
  return (
    <RetailCheckout
      items={items}
      address={address}
      onAddress={chooseAddress}
      subtotal={2598}
      shipping={500}
      discount={300}
      buttonText="Check total"
      tip={estimate}
      onSubmit={({ quantity, total }) => setEstimate(`Local estimate: ${quantity} units, ${total} cents`)}
    />
  )
}
```

### Submission and amounts

Import `RetailCheckout`, `RetailCheckoutProps` and `RetailCheckoutRequest` from `src/components/blocks/retail-checkout`. `RetailCartLine` and `RetailAddressSummary` come from `src/lib/retail`.

1. Pass the required `items: readonly RetailCartLine[]` directly from the [cart](/en/components/cart-item#retail-cart). Every `product.id` must be nonblank and unique, or the Block throws. Only `selected` lines appear and count towards checkout.
2. You can omit `address` or pass `null`. To submit, supply `{ name, phone, detail, isDefault? }` with nonblank values for the first three fields. The Block does not assume a phone format. Select at least one line. Each selected `quantity` must be a positive safe integer no greater than `product.stock`, a nonnegative safe integer.
3. All amounts are nonnegative safe integer cents. The product subtotal sums `product.price × quantity` for selected lines. Pass `subtotal` to check the expected amount before shipping and discounts, not to override it. `shipping` and `discount` default to `0`. `total = subtotal + shipping - discount`. A total of `0` is valid.
4. An incomplete address, empty selection, invalid selected quantity or stock, invalid amount, unit or amount overflow, stale subtotal or discount greater than subtotal plus shipping blocks submission without throwing.

### Actions and data boundaries

- All callbacks are optional. Grant `onAddress()`, `onCoupon()`, `onInvoice()` and `onView(productId)` separately. The application handles changes and supplies updated values. `couponCount`, `discountLabel` and `invoice` display the coupon count, discount description and invoice label. Customize the heading, hint and button with `title`, `tip` and `buttonText`.
- `disabled`, `loading` or `submitting` locks all actions. `error` blocks submission but still allows edits when unlocked. A manual retry requires both an error and `onRetry()`. Changes to the address (even with the same last four digits), items, quote, invoice or lock state invalidate earlier submit taps.
- Submission requires `onSubmit(request)`. The `RetailCheckoutRequest` snapshot contains `{ address, items, quantity, subtotal, shipping, discount, total, invoice? }`. `quantity` counts units. `items` includes only selected lines, with copies of the products and their `tags` arrays. **The address copy includes the raw phone number.** Do not log the request or display it directly.
- The application handles authorization and asynchronous requests. Set `submitting` while a request is pending to prevent repeat taps, clear it when the request ends and pass `error` on failure. The server must still prevent duplicate orders, check permissions and inventory, and recalculate the total from current prices, shipping and discount eligibility. Do not trust the client estimate.

The 添加物品 → 出行补给 → 购物车 → 试算 → 核对配送 example uses local data only. The Block does not save addresses, make network requests, place orders or take payment.
