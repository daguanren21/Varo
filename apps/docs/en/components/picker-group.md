# PickerGroup

`VPickerGroup` is only for WeChat Mini Program `weapp-react`. Load [global styles](/en/guide/installation#weapp-react). Source installation also provides [Picker](/en/components/picker); import the group from `src/components/ui/picker-group`. The example uses npm.

```bash
pnpm dlx @varo-ui/cli add --target weapp-react picker-group
```

```tsx
import type { PickerValue } from '@varo-ui/react'
import { VPickerGroup } from '@varo-ui/react'
import { useState } from 'react'

const items = [
  { title: 'Session', columns: [{ label: 'Morning', value: 'am' }, { label: 'Afternoon', value: 'pm' }] },
  { title: 'Guests', columns: [{ label: 'One', value: 1 }, { label: 'Two', value: 2 }] },
]

export function Booking() {
  const [value, setValue] = useState<readonly PickerValue[]>(['am', 1])
  return <VPickerGroup defaultVisible items={items} value={value} onChange={setValue} />
}
```

## Tabs and shared confirmation

- Each entry in `items` is `{ title, columns }` with one or more columns. `value` / `defaultValue` follows tab order, with one scalar or array of column values per tab. `active` / `defaultActive` is the zero-based tab index (default 0). `onActiveChange(index)` requests a switch.
- Switching tabs preserves drafts. `onDraftChange(index, draft)` reports individual edits. Replacing the committed value, changing tab count or titles, cancelling or closing drops the draft. Updated columns keep enabled selections and show the first available option in any invalid column. An empty group, a column without enabled options or `confirmDisabled` blocks confirmation.
- `visible` / `defaultVisible` default to hidden. Confirm calls `onChange(values)` only if values changed. Every valid confirmation calls `onConfirm(selections)` with `{ value, option }` for each tab in order. Cancel calls `onCancel`. Both request `onVisibleChange(false)`.
- `disabled` prevents switching tabs, editing and confirming but allows cancellation. Set `title`, `confirmText` and `cancelText` to customize the toolbar. `id`, `className` and `style` apply to the root. For a picker without a toolbar use `VPickerView` directly.
