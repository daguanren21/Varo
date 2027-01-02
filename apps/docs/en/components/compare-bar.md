# CompareBar

`VCompareBar` displays selected products on WeChat `weapp-react`. It requests removal, clearing and comparison. The application owns the selection; the component never changes membership itself.

## Setup

Load all installed global styles as described in [WeChat React setup](/en/guide/installation#weapp-react). Neither the standalone bar nor the results Block needs a host plugin on its own. For editable source, run `varo add --target weapp-react compare-bar` and import from `src/components/ui/compare-bar`. With npm:

```tsx
import { VCompareBar } from '@varo-ui/react'
import { useState } from 'react'

export function Selection({ compare }: { compare: (ids: string[]) => void }) {
  const [items, setItems] = useState([
    { id: 'pack', label: 'Backpack' },
    { id: 'case', label: 'Suitcase' },
  ])
  return (
    <VCompareBar
      items={items}
      max={3}
      onCompare={compare}
      onRemove={id => setItems(list => list.filter(item => item.id !== id))}
      onClear={() => setItems([])}
    />
  )
}
```

- `items` is a readonly `CompareBarItem[]`. Each item has a unique non-empty `id`, a display `label` and optional `removable`. Setting `removable: false` blocks removal of that item and disables clearing the entire selection. It remains eligible for comparison.
- `min` defaults to 2. `max` is unbounded when omitted. Both must be positive safe integers with `min <= max`. Overflow keeps every item visible and disables comparison, while allowing removal of unlocked items.
- `onRemove(id)` requests a single removal. `onClear(ids)` and `onCompare(ids)` receive independent ID arrays in display order. Omitting `onClear` hides the clear button; other missing handlers disable the corresponding actions. `disabled` and `loading` lock all actions.
- Customize labels with `compareText`, `clearText`, `loadingText`, `overflowText`, `removeText` and `countText(count, max)`. `removeText` prefixes the accessible removal label. `id`, `className` and `style` apply to the container.

## Product comparison Block {#retail-comparison}

Install `blocks/retail-comparison` for field-by-field comparison. To include the bar in the same installation:

```sh
pnpm dlx @varo-ui/cli add --target weapp-react compare-bar blocks/retail-comparison
```

`RetailComparison` is local TSX, not an npm root export. Supply products and fields using the [comparison data contract](/en/blocks/retail-tools#retail-comparison) with product prices in integer cents. This example lives in `src/`. Place the Block at page root when using default template depth:

```tsx
import type { RetailComparisonEntry } from './components/blocks/retail-comparison.types'
import { RetailComparison } from './components/blocks/retail-comparison'

export function Results(props: {
  items: readonly RetailComparisonEntry[]
  onView: (id: string) => void
  onRemove: (id: string) => void
}) {
  return <RetailComparison {...props} fields={[{ id: 'spec', label: 'Specification' }]} />
}
```

Product and field IDs must each be unique and non-empty. Only own properties of `values` are displayed. Empty strings and line breaks are preserved; missing values show `未提供` (not provided). Import `RETAIL_COMPARISON_LIMIT` from `retail-comparison.types.ts` and pass it as `max` to align the bar with the results. Overflow retains every product and its actions while hiding fields until the list is back within the limit.

`onView(id)` and `onRemove(id)` require explicit `true` for `canView` and `canRemove` respectively. List-level `disabled`, `loading` and `busy` lock all actions. Item-level `disabled` and `busy` lock only that product. `error` keeps current data visible.

Open Add items → Travel supplies → Product comparison. Select products, tap a selected name to remove it, or compare specifications, stock and usage notes. Comparison does not change the cart or wishlist.
