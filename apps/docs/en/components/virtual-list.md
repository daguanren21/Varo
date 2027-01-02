# VirtualList

`VVirtualList` is available only on WeChat `weapp-react`. Enable [dynamic rendering and global styles](/en/guide/installation#weapp-react) and register the [host plugin](/en/guide/installation#weapp-react-hosts) `varoReactHosts()` once. It uses its own `scroll-view`, not the page reach-bottom event.

```bash
pnpm dlx @varo-ui/cli add --target weapp-react virtual-list
```

The example uses the npm entry. For editable source, import the list from `src/components/ui/virtual-list` and the build plugin from `src/lib/varo-react-weapp-vite.ts`. Register `Inventory` using the [page entry guide](/en/guide/installation#weapp-react-page). Account for [template depth](/en/guide/installation#weapp-react-depth) when nesting complex rows.

## Jumping and variable heights

```tsx
import { VVirtualList } from '@varo-ui/react'
import { Button, Text } from '@weapp-vite/react'
import { useState } from 'react'

const items = Array.from({ length: 10000 }, (_, id) => ({ id }))
const itemHeight = ({ id }: { id: number }) => id % 4 === 0 ? 68 : 44
function renderItem({ id }: { id: number }) {
  return (
    <Text>
      Bin
      {id + 1}
    </Text>
  )
}

export function Inventory() {
  const [index, setIndex] = useState(0)
  return (
    <>
      <Button onTap={() => setIndex(8000)}>Go to row 8001</Button>
      <Text>
        First row:
        {index + 1}
      </Text>
      <VVirtualList
        items={items}
        height={240}
        itemHeight={itemHeight}
        scrollToIndex={index}
        onIndexChange={setIndex}
        renderItem={renderItem}
      />
    </>
  )
}
```

- Each item needs a stable unique `id` (string or finite number; `0` and `'0'` differ). `renderItem(item, index)` renders visible rows plus `overscan` rows on each side (a non-negative integer, default 2). Rows outside the window unmount. Store edits externally by ID.
- The native `scroll-view` owns the live scroll position. While the first and last visible rows stay the same, the list neither sends `scrollTop` back per pixel nor rerenders rows. `onIndexChange` still reports each first-row change. Keep `renderItem` and unchanged item references stable to reuse overlapping rows.
- `height` sets the viewport height. `itemHeight` accepts a number or `(item, index) => number`. Heights are at least 1px and include row spacing. Taller content is clipped. Fixed rows use direct offsets; variable rows use binary search over cumulative heights.
- Change the `itemHeight` callback when expanding rows. For measured sizes, pass `measuredHeights`, for example `new Map([[0, 92]])`. Measurements override the callback by ID. Remove an entry to restore the estimate. The component does not automatically measure content. Replacing `items`, the height callback or the measurement map rebuilds the index in linear time. Batch changes into immutable replacements and keep references stable during scrolling.
- Use `defaultScrollToIndex` for an uncontrolled starting position. Height changes and inserts preserve the first visible ID and offset within that row. If the row disappears, the list falls back to its old index. To control the zero-based index, set `scrollToIndex` and accept native crossings with `onIndexChange(index)`; otherwise the accepted position is restored. The controlled index takes precedence over ID. Update it when reordering. Jumps respect the scroll bounds, so the final rows may not align with the top.

## Loading more

`onLoad` responds to the native lower edge, reaching the end or tapping the button below the list. The button also works on short lists. All three share a request lock until the row count, `loading`, `errorText` or `finished` changes. The app owns requests, sets `loading`, appends rows and clears the loading state. Pass non-empty `errorText` on failure. Only manual retry is available then, calling `onRetry` or falling back to `onLoad`. `finished` prevents more loads. `disabled` pauses scrolling and loading; disable any interactive row content separately.

Override default messages with `emptyText`, `loadingText`, `loadText`, `retryText` and `finishedText`. Status and controls sit outside the viewport. `id`, `className` and `style` apply to the outer container.
