# GoodsNav

`VGoodsNav` separates shortcuts such as the cart from product actions such as adding an item. It supports WeChat `weapp-react` only. Navigation, stock updates and payment belong to the application.

Load global styles as described in [React on WeChat](/en/guide/installation#weapp-react). For editable source, run `varo add --target weapp-react goods-nav` and import from `src/components/ui/goods-nav`. The bar needs no host plugin on its own. With npm:

```tsx
import { VGoodsNav } from '@varo-ui/react'
import { useState } from 'react'

export function ProductActions({ openCart }: { openCart: () => void }) {
  const [count, setCount] = useState(0)
  return (
    <VGoodsNav
      fill
      options={[{ id: 'cart', text: 'Cart', icon: 'cart', badge: count }]}
      actions={[
        { id: 'add', text: 'Add to cart', disabled: count >= 2, variant: 'outline' },
        { id: 'review', text: 'Review', disabled: !count },
      ]}
      onSelect={openCart}
      onAction={({ item }) => {
        if (item.id === 'add') { setCount(n => Math.min(n + 1, 2)) }
        else { openCart() }
      }}
    />
  )
}
```

## Shortcuts and actions

- `options` call `onSelect` with `{ item, index }`. `icon` takes a [VIcon](/en/components/icon) name. Numeric zero in `badge` is hidden unless `showZero` is set. Use `dot` for a dot instead.
- `actions` call `onAction` with `{ item, index }`. Set `tone` and `variant` for button styling and `loading` and `loadingText` for pending work. `fill` joins adjacent action buttons.
- Each item needs `text` and a stable `id` (string or number). Duplicate IDs within a group throw. Numeric `1` and string `'1'` are distinct. `index` is zero-based within that array. Two empty groups render no bar.
- Set `disabled` on an item or the whole bar. Disabled or pending buttons do not invoke callbacks.

## Layout

The bar is inline by default. `fixed` pins it to the viewport bottom. Reserve room for it and avoid overlapping bottom navigation. `safeAreaInsetBottom` adds safe-area padding. `className`, `style`, and `id` apply to the root.

In the example, open 添加物品 → 出行补给, tap a product image and open the cart from its details. Use the [submit bar](/en/components/submit-bar) to review selected items.
