# Checkbox

## Demo

<FormComponentDemo example="checkbox" locale="en" />

## React on WeChat {#weapp-react}

Load the global styles as described in [React on WeChat](/en/guide/installation#weapp-react). `varo add --target weapp-react checkbox` installs both components in `src/components/ui/checkbox.tsx` without requiring a host extension. With npm:

```tsx
import type { CheckboxGroupInstance } from '@varo-ui/react'
import { VCheckboxGroup } from '@varo-ui/react'
import { Button } from '@weapp-vite/react'
import { useRef, useState } from 'react'

const options = [
  { value: 'ticket', label: 'Ticket' },
  { value: 'charger', label: 'Charger' },
  { value: 'keys', label: 'Keys', disabled: true }
]

export function Packing() {
  const [packed, setPacked] = useState<string[]>(['keys'])
  const group = useRef<CheckboxGroupInstance>(null)
  return (
    <>
      <VCheckboxGroup<string>
        ref={group}
        options={options}
        value={packed}
        onChange={setPacked}
        selectAllLabel="Select current items"
      />
      <Button onTap={() => group.current?.reverse()}>Invert selection</Button>
    </>
  )
}
```

- `value` is a controlled array. `defaultValue` initializes uncontrolled selection. `onChange(next)` receives a new array; the controlled parent commits changes. Standalone `VCheckbox` continues to use `checked` / `defaultChecked`.
- A standalone `VCheckbox` accepts a `CheckboxInstance` ref with `toggle(checked?)`. Taps and ref calls share the [change check](/en/components/switch#change-guard): `beforeChange(next, current)` returns `boolean` or `Promise<boolean>`; refusal or failure calls `onReject(next, error?)`. `disabled` and `readOnly` lock both paths.
- `VCheckboxGroup` owns selection. Passing `beforeChange`, `onReject` or `ref` to a child throws. Control commits with the group's `value` and `onChange`, and use the group ref for bulk changes.
- Use either `options` or direct children such as `<VCheckbox value="ticket">Ticket</VCheckbox>`. Values must be unique strings, finite numbers, or booleans. `0`, `'0'`, `false`, and `''` remain distinct. `options` supports narrow value inference; JSX children produce `CheckboxValue[]`, so narrow each value before using type-specific operations.
- `selectAllLabel` adds a select-all checkbox with a mixed state. The React ref exposes `toggle(true)`, `toggle(false)`, and `reverse()`. Bulk operations affect only editable items in the current group. Disabled, read-only, and off-page selections survive.
- `min` and `max` count the entire selection, including locked and off-page values. Out-of-bounds bulk changes are rejected in full, not partially applied. Both items and groups accept `disabled` and `readOnly`. `direction` defaults to `vertical` and also supports `horizontal`.
- Inside `VFormItem`, pass the field's `value`, `onChange`, `disabled`, and `invalid` to the group. Validate empty initial values with a field rule; `min` does not preselect items.

## H5 and Wevu checkbox groups {#checkbox-group}

Use `VCheckboxGroup` to manage selected values, max count, and layout direction.

## Props

| Prop            | Type                          | Default     | Description                        |
| --------------- | ----------------------------- | ----------- | ---------------------------------- |
| `checked`       | `boolean`                     | `undefined` | Checked state for standalone usage |
| `value`         | `string \| number \| boolean` | `true`      | Checkbox value                     |
| `label`         | `string`                      | `undefined` | Label text                         |
| `disabled`      | `boolean`                     | `false`     | Disable checkbox                   |
| `indeterminate` | `boolean`                     | `false`     | Mixed checked state                |
| `invalid`       | `boolean`                     | `false`     | Invalid state                      |
| `readonly`      | `boolean`                     | `false`     | Readonly but still focusable       |
| `required`      | `boolean`                     | `false`     | Required semantics                 |

## CheckboxGroup Props

| Prop        | Type                                 | Default      | Description            |
| ----------- | ------------------------------------ | ------------ | ---------------------- |
| `value`     | `Array<string \| number \| boolean>` | `[]`         | Selected values        |
| `max`       | `number`                             | `undefined`  | Maximum selected count |
| `direction` | `'horizontal' \| 'vertical'`         | `'vertical'` | Layout direction       |
| `disabled`  | `boolean`                            | `false`      | Disable the group      |

## Events

| Event            | Payload                                         | Description           |
| ---------------- | ----------------------------------------------- | --------------------- |
| `update:checked` | `boolean`                                       | Checked state changed |
| `update:value`   | `Array<string \| number \| boolean>`            | Group value changed   |
| `change`         | `boolean \| Array<string \| number \| boolean>` | Value changed         |
