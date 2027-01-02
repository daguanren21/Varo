# Selector

`VSelector` displays single or multiple choices and their descriptions directly on the page. It is available only on the experimental `weapp-react` profile for WeChat mini programs. Use [VSelect](/en/guide/installation#weapp-react-pickers) for a searchable dropdown, [VSegmented](/en/components/segmented) to select the first available option automatically, or [VCheckboxGroup](/en/components/checkbox#weapp-react) to select all or invert the selection.

## Setup

Install the host dependencies and enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react). At the page root the deepest host level is at most 3, including raw text (`#text`). The default [template depth of 4](/en/guide/installation#weapp-react-depth) works without a host plugin.

- **npm**: run `pnpm add @varo-ui/react` and add `@import '@varo-ui/react/style.css';` to `src/app.css`. Import `VSelector`, `VSelectorProps` and `VSelectorOption` by name from `@varo-ui/react`.
- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react selector utils/react-page` and install the dependencies reported by the CLI. Import the component and types by name from `src/components/ui/selector.tsx` instead. In `src/app.css`, import `./styles/varo.css` first, then every installed `./styles/varo-*.css` file. Do not also load the package stylesheet.

## Controlled single and multiple selections

Save this as `src/pages/selector/view.tsx`. Register `Page(createReactPage(SelectorDemo))` in the adjacent `index.ts` using the [page entry guide](/en/guide/installation#weapp-react-page). Switch the list to **All**, then select **Packing progress**. With two summary items selected, deselect one before choosing **Unpacked count**.

```tsx
import type { VSelectorOption, VSelectorProps } from '@varo-ui/react'
import { VSelector } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

const listOptions: VSelectorProps<boolean>['options'] = [
  { value: false, label: 'First 4 items', description: 'Expand to see the rest' },
  { value: true, label: 'All' },
]
type Part = 'days' | 'remaining' | 'progress'
const parts: readonly VSelectorOption<Part>[] = [
  { value: 'days', label: 'Trip length' },
  { value: 'remaining', label: 'Unpacked count' },
  { value: 'progress', label: 'Packing progress' },
]

export function SelectorDemo() {
  const [expanded, setExpanded] = useState(false)
  const [summary, setSummary] = useState<Part[]>(['days'])
  return (
    <>
      <Text>Item list</Text>
      <VSelector<boolean> options={listOptions} value={expanded} onChange={setExpanded} />
      <Text>Top summary (choose 1 or 2)</Text>
      <VSelector<Part>
        multiple
        columns={3}
        options={parts}
        min={1}
        max={2}
        value={summary}
        onChange={setSummary}
      />
    </>
  )
}
```

## Data and selection rules

In `VSelectorProps<T>`, `T` extends `string | number | boolean`. Pass `options: readonly VSelectorOption<T>[]`. Each option is `{ value: T, label: string, description?: string, disabled?: boolean, readOnly?: boolean, className?: ClassValue }`. Values must be unique, numbers finite and labels nonblank. `0`, `'0'`, `false` and `''` are distinct. An empty array renders nothing.

| Mode                            | `value` / `defaultValue` | `onChange`              | Tap behavior                                                                                                     |
| ------------------------------- | ------------------------ | ----------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Omit `multiple` or pass `false` | `T`                      | `(value: T) => void`    | Single choice. No automatic first selection. Tapping the selected option neither clears it nor fires a callback. |
| `multiple={true}`               | `readonly T[]`           | `(values: T[]) => void` | Toggle one option and receive a new array with the full selection.                                               |

- Omit `value` for uncontrolled use with an optional `defaultValue`. In both modes, explicit `value={undefined}` means controlled and empty. Only values accepted by the parent appear selected in controlled mode. Without `onChange`, a controlled selector is display-only.
- Only multiple selection supports `min` and `max`. Both limits count all selected values, including disabled, read-only and filtered-out values absent from `options`. Toggling another option preserves those values. At the maximum you cannot add an item; at the minimum you cannot remove one. `min` does not fill the selection automatically.
- Set `disabled` or `readOnly` on the group or an individual option. Replace option and selection arrays rather than mutating them. Changing the selection, replacing options, adjusting limits or locking the control invalidates stale taps, even if the original state returns. Native `Button` taps do not bubble to a parent.
- `columns` accepts only `1`, `2`, `3` or `4` and defaults to `2`. Narrow layouts fit fewer columns. Long labels and descriptions wrap. `id`, `className` and `style` apply to the root. An option's `className` applies to its `.varo-selector__option` button. Selected buttons show 已选 (selected) and carry `.varo-active-true`.

[Settings Panel](/en/blocks/application-blocks#settings-panel-react) uses single selection for `choice` rows. See the [local checklist walkthrough](/en/guide/installation#weapp-react-preferences) to edit a multi-select summary alongside the panel and apply the draft together.
