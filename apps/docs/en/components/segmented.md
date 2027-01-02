# Segmented

`VSegmented` switches a single setting, such as locker size or trip range, on WeChat (`weapp-react`) only. Use [Tabs](/en/components/tabs) for content panels, or [RadioGroup](/en/components/radio#weapp-react) for a form field without a default selection.

Load global styles as described in [React on WeChat](/en/guide/installation#weapp-react). No host plugin is required. For editable source, run `varo add --target weapp-react segmented` and import from `src/components/ui/segmented`. With npm:

```tsx
import { VSegmented } from '@varo-ui/react'
import { useState } from 'react'

const sizes = [
  { value: 0, label: 'Small' },
  { value: 1, label: 'Large' },
  { value: 2, label: 'Extra large', disabled: true },
]

export function SizePicker() {
  const [size, setSize] = useState(0)
  return <VSegmented block options={sizes} value={size} onChange={setSize} />
}
```

## Selection

- `options` accepts strings, finite numbers, booleans or `{ value, label, disabled?, readOnly?, className? }`. `label` accepts React nodes. Values must be unique; `0`, `'0'`, `false`, and `''` are distinct. Provide explicit labels for values that do not read well as text.
- Pass `value` to control the selection. `onChange(value, index)` reports the requested value and its current array index. The highlight changes only when the parent accepts the new value. An explicit `value={undefined}` or an unmatched controlled value highlights nothing.
- For uncontrolled use, set `defaultValue`. If no initial value is given or the selected value disappears, the first enabled, writable option becomes active without emitting a change. An empty array temporarily hides the control but preserves its previous value if it returns. Replace the array when updating options. Reordering keeps the current selection by value.
- `disabled` and `readOnly` block interaction on a group or individual option. Tapping the active item again does not trigger a callback.

## Appearance

The default `type="button"` uses a filled selection. `type="text"` underlines the active label. `block` shares the full container width equally. `activeColor` sets the fill or underlined text color. `inactiveColor` sets the unselected text color. `className`, `style`, and `id` apply to the root.

Try 寄存演练 → 费用试算 in the example. Switching locker size updates the amount without resetting the duration.
