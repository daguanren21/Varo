# Table

`VTable` supports sortable columns, custom cells, cross-page selection and horizontal scrolling on WeChat (`weapp-react`). The application owns paging and requests.

Load global styles as described in [React on WeChat](/en/guide/installation#weapp-react). For editable source, run `varo add --target weapp-react table` and import from `src/components/ui/table`. Basic tables need no compiler extension. With npm:

```tsx
import type { VTableColumn } from '@varo-ui/react'
import { VTable } from '@varo-ui/react'
import { useState } from 'react'

const gear = [
  { id: 'coat', name: 'Jacket', grams: 320, packed: false },
  { id: 'lamp', name: 'Headlamp', grams: 90, packed: false },
  { id: 'hat', name: 'Sun hat', grams: 55, packed: true },
]
const columns: VTableColumn<typeof gear[number]>[] = [
  { key: 'name', title: 'Item' },
  { key: 'grams', title: 'Weight', align: 'right', sorter: true, render: row => `${row.grams} g` },
]

export function PackingTable() {
  const [keys, setKeys] = useState<string[]>([])
  return (
    <VTable
      data={gear}
      columns={columns}
      rowKey={row => row.id}
      striped
      selectable
      selectedKeys={keys}
      onSelectionChange={setKeys}
      isRowDisabled={row => row.packed}
      summary={`${keys.length} selected`}
    />
  )
}
```

## Rows and columns

- `rowKey(row)` returns a stable, unique nonempty string or finite number. Numeric `1` and string `'1'` identify different rows. Do not use the position on the current page. Replace arrays when updating data or columns.
- Provide at least one column. Each `key` names a unique string field in the row. `title` supplies the heading. `align` accepts `left`, `center` and `right`. `width` is a positive preferred width in px; columns adapt to the space available.
- `render(row, index)` receives the original record and its zero-based position after sorting. The default cell displays text and leaves nullish values blank. The application controls interactions inside custom cells.

## Sorting and selection

- `sorter: true` sorts numbers numerically and text lexically. Nullish values and `NaN` stay last. Equal rows retain their input order. Supply `(left, right) => number` for a custom ascending comparator.
- Tapping a sortable heading cycles through ascending, descending and unsorted. `onSortChange` receives `{ key, order: 'asc' | 'desc' }` or `null`. Pass `sort` for controlled sorting, including `null` for an explicitly unsorted table. Otherwise use `defaultSort`. Local sorting only orders the given `data`. Use `sorter: 'remote'` to keep the supplied order and fetch new `data` in response to the event.
- `selectable` shows checkboxes. Use `selectedKeys` with `onSelectionChange` for controlled selection, or initialize with `defaultSelectedKeys`. Select-all affects eligible rows in the current data only. It preserves keys from other pages and rows locked by `isRowDisabled`.

## Display and scrolling

`bordered` adds cell borders and `striped` alternates row backgrounds. `showHeader={false}` hides the header and select-all control. Set `emptyText` and `summary` to customize the empty state and footer. `disabled` blocks built-in sorting and selection. `loading` also replaces rows and the footer with `loadingText`. `className`, `style`, and `id` apply to the root.

For wide tables, `scrollX={420}` sets a minimum header and row width in px. Configure the [native host plugin](/en/guide/installation#weapp-react-hosts) to scroll them together in one WeChat `scroll-view`. [Increase the template depth](/en/guide/installation#weapp-react-depth) only when custom cells exceed the default limit. Try 添加物品 → 选套装 → 批量添加 in the example.
