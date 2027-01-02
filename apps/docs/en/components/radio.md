# Radio

## Demo

<FormComponentDemo example="radio" locale="en" />

## React on WeChat {#weapp-react}

Load styles as described in [React on WeChat](/en/guide/installation#weapp-react). No host plugin is required. For editable source, run `varo add --target weapp-react radio` and import from `src/components/ui/radio`. With npm:

```tsx
import { VRadioGroup } from '@varo-ui/react'
import { useState } from 'react'

const modes = ['Train', 'Flight', 'Drive'] as const

export function TravelMode() {
  const [mode, setMode] = useState<typeof modes[number]>()
  return (
    <VRadioGroup
      direction="horizontal"
      shape="button"
      options={modes}
      value={mode}
      onChange={setMode}
    />
  )
}
```

- `options` accepts primitive values or objects with `value` and `label`. Values must be unique. Objects may include `disabled`, `readOnly`, and `className`. Supply `VRadio` children instead of options, not alongside them. Arrays infer the type passed to `onChange(value)`. Arbitrary JSX children may supply strings, numbers or booleans.
- `value` controls the selected item. Explicit `value={undefined}` clears the controlled selection. Omit `value` to initialize local state with `defaultValue`. Without either, the group starts unselected. For a compact control that selects the first available option, use [VSegmented](/en/components/segmented).
- `shape="button"` shows selection on the button instead of a dot. The default is `shape="round"`. An individual `VRadio` may override the group shape and accepts a `label` or children, with children taking precedence. Standalone radios use `checked` or `defaultChecked`.
- `disabled` or `readOnly` blocks selection on the group or item. Reselecting the current value does not emit a change.

## Selection feedback

Radio keeps its inner dot mounted. When selected, the dot appears in Varo's primary color with a 180ms scale and fade animation, avoiding layout reconstruction between states. Pressing briefly scales the control; with reduced motion enabled, the state changes immediately.

## Props

| Prop       | Type                          | Default     | Description                        |
| ---------- | ----------------------------- | ----------- | ---------------------------------- |
| `checked`  | `boolean`                     | `undefined` | Checked state for standalone usage |
| `value`    | `string \| number \| boolean` | Required    | Radio value                        |
| `label`    | `string`                      | `undefined` | Label text                         |
| `disabled` | `boolean`                     | `false`     | Disable radio                      |

## RadioGroup Props

| Prop        | Type                          | Default      | Description       |
| ----------- | ----------------------------- | ------------ | ----------------- |
| `value`     | `string \| number \| boolean` | `undefined`  | Selected value    |
| `direction` | `'horizontal' \| 'vertical'`  | `'vertical'` | Layout direction  |
| `disabled`  | `boolean`                     | `false`      | Disable the group |

## Events

| Event            | Payload                       | Description           |
| ---------------- | ----------------------------- | --------------------- |
| `update:checked` | `boolean`                     | Checked state changed |
| `update:value`   | `string \| number \| boolean` | Group value changed   |
| `change`         | `string \| number \| boolean` | Value changed         |
