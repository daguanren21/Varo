# CartItem

`VCartItem` is a controlled cart row for WeChat mini programs (`weapp-react`). The parent owns selection and quantity. The row displays the unit price, line amount and stock status. For bulk selection and checkout, install the [cart Block](#retail-cart) directly.

## Setup

Enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react). For a row with an image at the page root, register the [host plugin](/en/guide/installation#weapp-react-hosts) once with `varoReactHosts()` in `weapp-vite.config.ts`. The default depth of 4 is sufficient. Choose one installation method:

- **npm**: run `pnpm add @varo-ui/react` and import `@varo-ui/react/style.css` in `src/app.css`. Import the plugin from `@varo-ui/react/weapp-vite`.
- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react cart-item` and install the dependencies the CLI reports. Import the component from `src/components/ui/cart-item` and the plugin from `./src/lib/varo-react-weapp-vite.ts`. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. Do not also load the package stylesheet.

In this npm example, the page controls both the checkbox and the quantity. At 1299 cents per unit, changing the quantity from 2 to 3 changes the line amount from ¥25.98 to ¥38.97.

```tsx
import { VCartItem } from '@varo-ui/react'
import { useState } from 'react'

export function CartItemDemo() {
  const [selected, setSelected] = useState(true)
  const [quantity, setQuantity] = useState(2)
  return (
    <VCartItem
      productId="cup"
      title="Travel cup"
      cents={1299}
      stock={3}
      selected={selected}
      onSelect={setSelected}
      quantity={quantity}
      onQuantityChange={setQuantity}
    />
  )
}
```

## Row controls and stock

`VCartItemProps` requires `productId`, `title`, `cents`, `stock`, `quantity` and `selected`. Use `src` and `description` for an image and supporting text. `id`, `className` and `style` apply to the outer container.

- `productId` must be nonblank. The unit price `cents` and `stock` must be nonnegative safe integers. `quantity` must be a positive safe integer. Violating these constraints or overflowing the safe integer range with `cents × quantity` throws.
- A row is eligible when `quantity <= stock`. [VInputNumber](/en/components/input-number) clamps input to 1 through `stock` and rounds to whole units. The safe integer limit for the line amount may lower this maximum. `onSelect(selected)` and `onQuantityChange(quantity)` request changes. Only the values passed back by the parent take effect. Omitting either callback disables its control.
- Zero stock shows 已售罄 (sold out). Positive stock below the requested quantity shows 库存不足 (insufficient stock). Both cases keep the row and its quantity visible, hide the quantity input and allow deselection but not new selection. For insufficient stock, tapping 改为 N 件 requests `onQuantityChange(stock)` instead of silently reducing the quantity.
- `onView()` handles taps on the product image or title area. Omit it for a static summary. Omit `onRemove()` to hide removal. Row actions do not trigger one another or bubble to the parent. `disabled` or `busy` locks every action. Unlocking or replacing `productId` does not replay earlier taps or edits.

## Retail cart Block {#retail-cart}

`RetailCart` is editable source only, not an export of `@varo-ui/react`. This command includes the row and the retail utilities:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-cart
```

Install the dependencies the CLI reports and load global styles as described for editable source above. Configure the plugin from `./src/lib/varo-react-weapp-vite.ts` with [`varoReactHosts({ maxDepth: 8 })`](/en/guide/installation#weapp-react-depth) instead of registering it twice.

Place this example under `src/`. Two tea bags are selected but only one remains. Deselect the tea and tap **Estimate** for 1299 cents. Alternatively, correct the quantity to 1 and estimate both products for 1799 cents.

```tsx
import { useState } from 'react'
import { RetailCart } from './components/blocks/retail-cart'
import { normalizeRetailProduct } from './lib/retail'

const cup = normalizeRetailProduct({ id: 'cup', name: 'Travel cup', price: 1299, stock: 3 })
const tea = normalizeRetailProduct({ id: 'tea', name: 'Tea bag', price: 500, stock: 1 })
const initialItems = [
  { product: cup, quantity: 1, selected: true },
  { product: tea, quantity: 2, selected: true },
]

export function RetailCartDemo() {
  const [items, setItems] = useState(initialItems)
  const [estimate, setEstimate] = useState('')
  function select(ids: string[], selected: boolean) {
    setItems(lines => lines.map(line =>
      ids.includes(line.product.id) ? { ...line, selected } : line))
  }
  return (
    <RetailCart
      items={items}
      onSelect={({ productId, selected }) => select([productId], selected)}
      onSelectAll={({ productIds, selected }) => select(productIds, selected)}
      onQuantityChange={({ productId, quantity }) => setItems(lines => lines.map(line =>
        line.product.id === productId ? { ...line, quantity } : line))}
      buttonText="Estimate"
      tip={estimate}
      onCheckout={({ quantity, total }) => setEstimate(`Last estimate: ${quantity} units, ${total} cents`)}
    />
  )
}
```

### Controlled list and events

- Import `RetailCart`, `RetailCartProps` and `RetailCartCheckout` from `src/components/blocks/retail-cart`. The required `items` prop takes `readonly RetailCartLine[]`. `RetailCartLine` from `src/lib/retail` is `{ product: RetailProduct, quantity: number, selected: boolean }`. Use `normalizeRetailProduct` to fill missing product fields. Each `product.id` must be unique and nonblank. `product.price` is in integer cents. Duplicate IDs or violations of the row's numeric constraints throw.
- All callbacks are optional. `onSelect({ productId, selected })` and `onQuantityChange({ productId, quantity })` request a change to one row. `onSelectAll({ productIds, selected })` supplies **every eligible ID** in display order, not just the rows that would change. Selecting or clearing all leaves sold-out and short-stock rows untouched.
- `onView(productId)` and `onRemove(productId)` request viewing and removal. Use `onContinue()` to continue shopping from an empty cart. The master checkbox, total and checkout button remain visible even when empty. `buttonText`, `tip` and `children` supply the button label, hint and custom content.
- `disabled`, `loading` or `busy` locks built-in actions, including viewing and continuing. `error` displays a message and blocks only checkout. Rows remain editable. The application controls actions in `children`.

### Amounts and checkout

1. Count only **selected, eligible rows**. `quantity` counts units, not lines. `subtotal` sums `product.price × quantity` for those rows. A selected ineligible row contributes nothing but blocks checkout until corrected, deselected or removed.
2. Pass `discount` (default `0`), not a total. All amounts are nonnegative safe integer cents. An invalid discount, overflowing selected subtotal or overflowing cart unit count throws. The Block limits edits and selections that would overflow, without blocking checkout of a safe subset. `discount > subtotal` shows a warning and disables checkout. Equal values give a `total` of `0`, which is valid.
3. Checkout requires `onCheckout`, at least one selected eligible row, no selected ineligible rows, a valid discount and no lock or error. The callback receives a `RetailCartCheckout` snapshot `{ items, quantity, subtotal, discount, total }`, where `total = subtotal - discount`. `items` contains only selected lines, with copies of their products and `tags` arrays.

The 添加物品 → 出行补给 → 购物车 example uses local data only. The Block does not mutate the input list, make network requests, place orders or take payment. The application must recheck stock, prices and discount eligibility before placing an order.
