# TreeSelect

`VTreeSelect` switches categories on the left and lets users pick one or more items on the right. All categories share one selection. For a single hierarchical path with a confirmation step, use [VCascader](/en/components/cascader#weapp-react).

Only available for the experimental WeChat `weapp-react` target. Configure dynamic rendering and global styles using the [installation guide](/en/guide/installation#weapp-react). At the page root it fits the default [template depth of 4](/en/guide/installation#weapp-react-depth) without a host plugin.

- npm: import the component and types from `@varo-ui/react`. Import `@varo-ui/react/style.css` in `src/app.css`.
- Editable source: run `pnpm dlx @varo-ui/cli add --target weapp-react tree-select utils/react-page` and install the dependencies reported by the CLI. Import from `src/components/ui/tree-select.tsx`. Load `./styles/varo.css` before the installed `./styles/varo-*.css` files instead of loading the package stylesheet.

## Pick across categories

Save this as the page's `view.tsx` and [register the page](/en/guide/installation#weapp-react-page) with `Page(createReactPage(Interests))`. Pick one item under Culture to reach the shared limit. Switch back to Nature to see or remove Lakes.

```tsx
import { VTreeSelect } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

const options = [
  { value: 0, label: 'Nature', children: [{ value: 'Lakes', label: 'Lakes' }] },
  { value: 1, label: 'Culture', children: [
    { value: 'Old towns', label: 'Old towns' },
    { value: 'Theatres', label: 'Theatres' },
  ] },
]

export function Interests() {
  const [active, setActive] = useState<string | number>(0)
  const [value, setValue] = useState(['Lakes'])
  return (
    <>
      <Text>
        Interests:
        {value.join(', ')}
      </Text>
      <VTreeSelect
        options={options}
        active={active}
        onActiveChange={setActive}
        multiple
        min={1}
        max={2}
        value={value}
        onChange={setValue}
      />
    </>
  )
}
```

## Data and interaction

In `VTreeSelectProps<T>`, `T` is a string, a finite number or a union of those types. Pass `options: readonly TreeSelectGroup<T>[]`. Each group has `value: string | number`, `label: string`, optional `disabled` and `children: readonly TreeSelectOption<T>[]`. Each item has `value: T`, `label: string` and optional `disabled`. Group keys must be unique among groups, and item values must be unique across all groups. Labels cannot be blank. `0`, `'0'` and `''` are distinct.

- Navigation: `active` / `defaultActive` is a group key, not an index. `onActiveChange(key)` requests a group change without changing the selection. Uncontrolled navigation falls back to the first enabled group. A missing or disabled controlled key displays `emptyText` rather than silently changing the active group.
- Single choice: omit `multiple`, use a scalar `value` / `defaultValue` and handle `onChange(value)`. There is no automatic first choice. Tapping the selected item does not clear it.
- Multiple choice: set `multiple` and supply a readonly array. `onChange(values)` receives a new array with the entire selection. `min` and `max` are non-negative integers with `min <= max`. Limits count distinct selected values, including hidden, disabled and removed items. At a limit, changes can only move the count toward the allowed range. Limits never add or discard choices automatically.
- Navigation and selection are independently controlled. Omit the corresponding prop for local state; explicitly passing `undefined` clears controlled state. The parent must supply accepted changes. A controlled field without a handler is display-only. Replace arrays immutably.
- `disabled` or `readOnly` locks the whole control. `emptyText` also covers groups with no children. `id`, `className` and `style` apply to the root.
