# Favorite

`VFavorite` toggles a favorite on WeChat `weapp-react`. It does not add items to a cart, navigate or write to local storage.

## Setup

Load all installed global styles as described in [WeChat React setup](/en/guide/installation#weapp-react). The standalone button needs no compiler extension. For editable source, run `varo add --target weapp-react favorite` and import from `src/components/ui/favorite`. With npm:

```tsx
import { VFavorite } from '@varo-ui/react'
import { useState } from 'react'

export function SaveProduct() {
  const [saved, setSaved] = useState(false)
  return <VFavorite checked={saved} onChange={setSaved} />
}
```

- `checked` is controlled, including explicit `false`. Tapping calls `onChange(next)` and waits for the parent to update. Omit `checked` to initialize local state with `defaultChecked`, initially off. Use a stable product ID as the React `key` in lists.
- The `FavoriteInstance` ref exposes `toggle(checked?)`. Omit the argument to request the opposite state. Taps and ref calls share the [change check](/en/components/switch#change-guard): `beforeChange(next, current)` returns `boolean` or `Promise<boolean>`; refusal or failure calls `onReject(next, error?)`.
- `disabled`, `readOnly` and `loading` block changes and invalidate pending checks. To lock the button while saving, set `loading` in `onChange`, not inside `beforeChange`. Icon and label taps do not open the enclosing product.
- Set `text`, `checkedText` and `loadingText` for the inactive, saved and pending labels. `id`, `className` and `style` apply to the button.

## Wishlist Block {#retail-wishlist}

Install the complete list including [ProductList rows](/en/components/product-card#product-list), images, prices and the favorite button:

```sh
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-wishlist
```

Register [varoReactHosts({ maxDepth: 8 })](/en/guide/installation#weapp-react-depth) in `weapp-vite` using the local `src/lib/varo-react-weapp-vite.ts`. `RetailWishlist` is editable source, not an npm root export. Place this example under `src/`:

```tsx
import type { RetailWishlistEntry } from './components/blocks/retail-wishlist.types'
import { useState } from 'react'
import { RetailWishlist } from './components/blocks/retail-wishlist'

export function SavedProducts(props: {
  initial: readonly RetailWishlistEntry[]
  openProduct: (id: string) => void
  addToCart: (id: string) => void
}) {
  const [items, setItems] = useState(props.initial)
  return (
    <RetailWishlist
      items={items}
      onView={props.openProduct}
      onAddToCart={props.addToCart}
      onRemove={id => setItems(list => list.filter(entry => entry.product.id !== id))}
    />
  )
}
```

- `items` is the only membership source. Use [RetailWishlistEntry](/en/blocks/retail-tools#retail-wishlist) with unique, non-empty product IDs and `price` in integer cents. Customize `title` or pass `null` to hide it. Use `emptyAction` for an empty-state action.
- Viewing, removing and adding to cart require explicit `true` for `canView`, `canRemove` and `canAddToCart` respectively, plus their corresponding handlers. Each request carries only the product ID. Adding also requires `stock > 0`. Disabling cart actions does not change displayed stock. Use `reason` to explain purchase restrictions.
- `loading`, `busy` and `disabled` lock list actions. Item-level `busy` and `disabled` affect only that product. `error` keeps the list visible. Recheck permissions, cart quantities and inventory in the application before accepting changes.

Open Add items → Travel supplies to save a product from the list or detail view. Open the wishlist to view, remove or add to cart. Removing a favorite does not remove a cart line. Switching library tabs retains favorites; leaving Add items clears them.
