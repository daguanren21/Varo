# ProductCard

`VProductCard` displays one product on WeChat (`weapp-react`) only. The application owns the list, inventory, and cart. Use [Card](/en/components/card) for general content.

## Setup

Load global styles as described in [React on WeChat](/en/guide/installation#weapp-react). Images require the [native host plugin](/en/guide/installation#weapp-react-hosts). For editable source, run `varo add --target weapp-react product-card` and import from `src/components/ui/product-card`. With npm:

```tsx
import { VButton, VPrice, VProductCard } from '@varo-ui/react'

export function DayPack({ view, add }: { view: () => void, add: () => void }) {
  return (
    <VProductCard
      title="Lightweight day pack"
      description="12 L with rain cover"
      price="129.90"
      priceTag={<VPrice price="159.00" size="sm" line />}
      onClick={view}
      extra={<VButton size="sm" onClick={add}>Add</VButton>}
    />
  )
}
```

- `title` is required. Omit `src` to leave out the thumbnail. Tapping the image, title, `tag`, or `description` calls `onClick`. The price and `extra` actions do not trigger it.
- Supply `price` in major units or `cents` in integer hundredths. Omit both to hide the amount. Zero is displayed. `symbol`, `digits`, and `thousands` follow [VPrice](/en/components/price).
- `tag`, `description`, `priceTag`, and `extra` accept React nodes. `id`, `className`, and `style` apply to the root.

## Product list Block {#product-list}

For reusable rows, stock, cart actions, and an empty state, install the Block directly. It includes the card and its dependencies:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/product-list
```

Use the local `src/lib/varo-react-weapp-vite.ts` entry, configure the existing plugin as [`varoReactHosts({ maxDepth: 8 })`](/en/guide/installation#weapp-react-depth), and load all installed CSS. The list is local source, not an npm export of `@varo-ui/react`. This example lives under `src/`:

```tsx
import { useState } from 'react'
import { ProductList } from './components/blocks/product-list'

export function Supplies() {
  const [stock, setStock] = useState(2)
  return (
    <ProductList
      items={[{ id: 'pack', name: 'Lightweight day pack', price: 12990, inventory: stock }]}
      onAddToCart={() => setStock(n => Math.max(0, n - 1))}
    />
  )
}
```

- `items` follows `ProductListItemData` from `product-list.types.ts`. Each `id` must be nonempty and unique. Row `price` is **always integer cents**. `currency` defaults to `¥`. Omit `inventory` for unrestricted additions. At zero or below, a product can still be viewed but not added.
- `onSelect` and `onAddToCart` receive `{ item, index }`, where `index` is the current array position. Omit `onAddToCart` to hide the button. Set `loadingId` to the pending product ID to lock both actions on that row. Validate stock, prices, and purchase eligibility in the application backend.
- Customize the header with `title`, `description`, and `action`, and the empty state with `emptyText` and `emptyAction`. When using `ProductListItem` from `product-list-item.tsx` separately, callbacks receive the item directly. Use `viewDisabled` and `cartDisabled` independently or `loading` to lock both.
- Return `true` from `cartDisabled({ item, index })` to disable only the cart action without changing `inventory`. For example, keep showing actual stock after the cart reaches the purchase limit.
- `renderAction({ item, index })` renders a separate action before the cart button, such as a [favorite toggle](/en/components/favorite). Pass `extra` when using `ProductListItem` directly. The caller controls availability of this action independently, even when an item is sold out.

## Retail category Block {#retail-category}

Install `RetailCategory` for multi-select categories and product rows. For search and a cart shortcut, install [Retail Home](#retail-home) instead. It includes both the category and product list Blocks.

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-category
```

Both Blocks are editable source only, not exports of `@varo-ui/react`. Install the dependencies the CLI reports. Follow [React on WeChat](/en/guide/installation#weapp-react) to enable dynamic rendering and load all installed global styles. In `weapp-vite.config.ts`, import `varoReactHosts` from `./src/lib/varo-react-weapp-vite.ts` and register [`varoReactHosts({ maxDepth: 8 })`](/en/guide/installation#weapp-react-depth) once.

Put this example in `src/retail-category-demo.tsx`. Select **Hats** for zero results, then also select **Bags** for one. Clear the selection to see both products. Tap the sold-out travel cup to see its ID.

```tsx
import type { RetailCategoryOption } from './components/blocks/retail-category'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { RetailCategory } from './components/blocks/retail-category'
import { normalizeRetailProduct } from './lib/retail'

const categories: readonly RetailCategoryOption[] = [
  { id: 'bags', label: 'Bags' },
  { id: 'cups', label: 'Cups' },
  { id: 'hats', label: 'Hats' },
]
const products = [
  normalizeRetailProduct({ id: 'pack', category: 'bags', name: 'Lightweight pack', price: 12990, stock: 3 }),
  normalizeRetailProduct({ id: 'cup', category: 'cups', name: 'Travel cup', price: 1299, stock: 0 }),
]

export function RetailCategoryDemo() {
  const [activeIds, setActiveIds] = useState<string[]>([])
  const [title, setTitle] = useState('Travel supplies')
  return (
    <RetailCategory
      title={title}
      products={products}
      categories={categories}
      activeIds={activeIds}
      onActiveIdsChange={setActiveIds}
      renderToolbar={count => <Text>{`Results: ${count}`}</Text>}
      emptyText="No products in these categories"
      onView={id => setTitle(`Product ID: ${id}`)}
    />
  )
}
```

Import `RetailCategory`, `RetailCategoryProps` and `RetailCategoryOption` from `src/components/blocks/retail-category`. These rules also apply to Retail Home:

- `products` requires a `readonly RetailProduct[]` from `src/lib/retail`. Product IDs must be unique. Neither `id` nor `name` can be blank. `price` (integer cents) and `stock` must be nonnegative safe integers. Invalid data throws.
- Each `categories` option has `{ id, label, disabled? }`. Category IDs must be unique. IDs and labels cannot be blank. `activeIds` is a controlled array of category IDs. Omit it or pass `[]` for all products. Duplicate or unknown selected IDs throw. A product matches if its `category` equals any selected ID. Zero matches show `emptyText` and `emptyAction`, never the full list.
- Toggling a category requests `onActiveIdsChange(next)`. The results change only when the application passes back the new selection. Disabled options cannot be toggled. With a selection and a callback, the clear button requests `[]`. `renderToolbar(visibleCount)` receives the filtered product count. Use `renderAction(id)` for an independent, application-controlled action such as a [favorite toggle](/en/components/favorite).
- Viewing and adding require `onView(id)` and `onAddToCart(id)` respectively. If supplied, `canView(id)` and `canAddToCart(id)` must return `true` for the corresponding action. Zero stock blocks adding, not viewing. `busyId` locks both actions for that product only.
- `error` blocks additions but still allows viewing. Supply `onRetry()` to enable manual retry on error. `disabled` or `loading` locks all built-in actions, including retry. The application verifies permissions, stock and prices and updates the cart.

## Retail home Block {#retail-home}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-home
```

Use the [Retail Category](#retail-category) source setup for global styles and `varoReactHosts({ maxDepth: 8 })`. Import `RetailHome` and `RetailHomeProps` from `src/components/blocks/retail-home`. No separate category or product list installation is needed.

In `src/retail-home-demo.tsx`, search for **pack**, then select **Cups** for zero results. Clearing the input removes only the search. **Reset filters** clears both the search and categories. Add each item at most once and tap the cart to see the product names.

```tsx
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { RetailHome } from './components/blocks/retail-home'
import { VButton } from './components/ui/button'
import { normalizeRetailProduct } from './lib/retail'

const categories = [{ id: 'bags', label: 'Bags' }, { id: 'cups', label: 'Cups' }]
const products = [
  normalizeRetailProduct({ id: 'pack', category: 'bags', name: 'Lightweight pack', price: 12990, stock: 3 }),
  normalizeRetailProduct({ id: 'cup', category: 'cups', name: 'Travel cup', price: 1299, stock: 2 }),
]

export function RetailHomeDemo() {
  const [keyword, setKeyword] = useState('')
  const [query, setQuery] = useState('')
  const [activeIds, setActiveIds] = useState<string[]>([])
  const [cart, setCart] = useState<string[]>([])
  const [showCart, setShowCart] = useState(false)

  function edit(next: string) {
    setKeyword(next)
    if (next === '') { setQuery('') }
  }
  function reset() {
    edit('')
    setActiveIds([])
  }

  return (
    <>
      <RetailHome
        title="Travel supplies"
        placeholder="Search product names"
        keyword={keyword}
        onKeywordChange={edit}
        onSearch={setQuery}
        products={query ? products.filter(item => item.name.includes(query)) : products}
        categories={categories}
        activeIds={activeIds}
        onActiveIdsChange={setActiveIds}
        renderToolbar={count => <Text>{`Results: ${count}`}</Text>}
        emptyAction={<VButton onClick={reset}>Reset filters</VButton>}
        cartCount={cart.length}
        onCart={() => setShowCart(open => !open)}
        canAddToCart={id => !cart.includes(id)}
        onAddToCart={id => setCart(ids => ids.includes(id) ? ids : [...ids, id])}
      />
      {showCart && (
        <Text>{products.filter(item => cart.includes(item.id)).map(item => item.name).join(', ') || 'Empty cart'}</Text>
      )}
    </>
  )
}
```

- Supply `onSearch(query)` to show [VSearchbar](/en/components/searchbar#weapp-react). On a search button tap or keyboard confirmation, the bar calls `onSearch` with the accepted value trimmed of surrounding whitespace. For controlled input, pass `keyword` and `onKeywordChange` together. The latter receives the draft verbatim, including `''` on clear. Omit `keyword` to let the search bar own the draft.
- Use `onSearchFocus()` to open a panel on focus. Pass a React node such as the separately installed [VSearchSuggestions](/en/components/search-suggestions) to `searchPanel`. The panel renders only with `onSearch` and while neither `loading` nor `disabled` is set. In the application, update `keyword` and submit in `onSelect`, and hide the panel in `onClose`.
- The application decides how to match products and when to clear the applied query. The Block filters the supplied `products` by category only. It neither searches nor limits the number of products. Use `title` for the heading and `banner` and `bannerAlt` for the banner image and alternative text.
- `onCart()` handles the cart shortcut. `cartCount` defaults to `0` and must be a nonnegative safe integer or it throws. Counts above 99 display as `99+`.

Under 添加物品 → 出行补给, focus the field or type to preview matches by name, tag or description. Suggestions use the original catalog with the current [filters](/en/blocks/retail-tools#retail-filters), not just the previous search results. The list stays unchanged until you submit or pick a term. Closing the panel does not submit. Clearing the input removes the applied query.

An empty field shows up to three recently submitted terms. Picking a suggestion or history entry fills the field and submits it. Removing one entry or clearing history leaves categories and the cart intact. Leaving the tab discards history. The home page and filter drawer share the applied categories. Product details, favorites and the cart use local data.
