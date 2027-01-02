# DatePicker

## Demo

<FormComponentDemo example="date-picker" locale="en" />

## Props

| Prop          | Type      | Default                    | Description                   |
| ------------- | --------- | -------------------------- | ----------------------------- |
| `visible`     | `boolean` | `false`                    | Whether the picker is visible |
| `value`       | `string`  | `undefined`                | Selected date                 |
| `month`       | `string`  | Derived from current value | Displayed month               |
| `confirmText` | `string`  | `'Confirm'`                | Confirm button text           |

## Events

| Event            | Payload               | Description        |
| ---------------- | --------------------- | ------------------ |
| `update:value`   | `string`              | Date changed       |
| `update:visible` | `boolean`             | Visibility changed |
| `change`         | `string`              | Select a date      |
| `confirm`        | `string \| undefined` | Click confirm      |

## WeChat Mini Program React

Install `date-picker` for `weapp-react` and load [global styles](/en/guide/installation#weapp-react). Import `VDatePicker` from `@varo-ui/react` or the installed `src/components/ui/date-picker`.

```tsx
import { VDatePicker } from '@varo-ui/react'

export function Workdays() {
  return <VDatePicker defaultVisible mode="multiple" defaultValue={['2028-02-29', '2028-03-01']} />
}
```

- Default `mode="single"` keeps immediate `onChange(date)`. Closing does not undo that choice. Confirm submits only the current valid value, which is the value supplied by the parent when controlled.
- `mode="range"` or `"multiple"` stages edits until confirmation. Cancel preserves the committed value. See [React Calendar](/en/components/calendar#wechat-mini-program-react) for types, cross-month ordering, inclusive `minDate` / `maxDate`, month navigation and disabled rules.
- `visible` / `defaultVisible` default to hidden. Close calls `onCancel`; valid confirmation calls `onConfirm(value)`. Both then request `onVisibleChange(false)` and call `onClose`. Override the labels with `closeText` (before `cancelText`) and `confirmText`. `id`, `className` and `style` apply to the root. For hours and minutes, use [DateTimePicker](/en/components/date-time-picker).
