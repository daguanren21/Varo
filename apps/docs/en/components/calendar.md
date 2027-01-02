# Calendar

## Demo

<FormComponentDemo example="calendar" locale="en" />

## Props

| Prop          | Type      | Default       | Description                                                    |
| ------------- | --------- | ------------- | -------------------------------------------------------------- |
| `visible`     | `boolean` | `false`       | Whether the calendar is visible                                |
| `value`       | `string`  | `undefined`   | Selected date, formatted as `YYYY-MM-DD`                       |
| `month`       | `string`  | Current month | Displayed month, formatted as `YYYY-MM`                        |
| `minDate`     | `string`  | `undefined`   | Earliest selectable date, inclusive, formatted as `YYYY-MM-DD` |
| `maxDate`     | `string`  | `undefined`   | Latest selectable date, inclusive, formatted as `YYYY-MM-DD`   |
| `confirmText` | `string`  | `'Confirm'`   | Confirm button text                                            |

Dates outside the bounds cannot be selected. If the supplied `value` is out of range, or updated bounds exclude the current selection, the calendar retains the value without emitting selection or value updates and disables confirmation. Confirmation becomes available after selecting an allowed date, supplying a valid `value`, or changing the bounds to include the current selection. Omitting a bound leaves that direction unrestricted.

## Events

| Event            | Payload               | Description           |
| ---------------- | --------------------- | --------------------- |
| `update:visible` | `boolean`             | Visibility changed    |
| `update:value`   | `string`              | Selected date changed |
| `select`         | `string`              | Select a date         |
| `confirm`        | `string \| undefined` | Click confirm         |

## WeChat Mini Program React

Install `calendar` for `weapp-react`. Import `VCalendarCard` and `VCalendar` from `@varo-ui/react` or the installed `src/components/ui/calendar` and load [global styles](/en/guide/installation#weapp-react).

```tsx
import type { CalendarRange } from '@varo-ui/react'
import { VCalendar } from '@varo-ui/react'
import { useState } from 'react'

export function Schedule() {
  const [dates, setDates] = useState<CalendarRange>(['2028-02-29', '2028-03-02'])
  return <VCalendar defaultVisible mode="range" value={dates} onChange={setDates} />
}
```

- `VCalendarCard` is inline and fires `onChange` immediately. `VCalendar` stages edits with `visible` / `defaultVisible` (hidden by default). Confirm fires `onChange` only for a changed value and always calls `onConfirm` for a valid selection. Cancel fires `onCancel`; both actions request `onVisibleChange(false)`. Cancelling, closing externally or replacing the value discards the draft.
- `mode` determines `value` / `defaultValue` and callback types. Default `single` uses a `YYYY-MM-DD` string. In `range`, tap once to start and again to complete an ordered pair, including reverse, cross-month and same-day selections. A third tap restarts. The card accepts and emits `CalendarRangeDraft` (empty, one date or a pair); the panel accepts an empty array or a pair and commits only a complete `CalendarRange`. In `multiple`, taps toggle individual dates and edits return an ascending array. An empty selection cannot be confirmed. `onSelect` always reports just the tapped date.
- `minDate` / `maxDate` are inclusive. Invalid, out-of-bounds, reversed or duplicate multiple values cannot be confirmed. `month` / `defaultMonth` / `onMonthChange` use `YYYY-MM`, years 1000–9999. Invalid bounds, months or `weekdays` other than seven Sunday-first labels throw `RangeError`.
- `disabled` / `readOnly` prevent navigation, selection and confirmation but not cancellation. `confirmText` and `cancelText` override locale defaults. `id`, `className` and `style` apply to the root.
