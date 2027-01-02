# DateTimePicker

`VDateTimePicker` is only for WeChat Mini Program `weapp-react`. Load [global styles](/en/guide/installation#weapp-react). Source installation includes the calendar, picker and time-field utilities; import from `src/components/ui/date-time-picker`. The example uses npm.

```bash
pnpm dlx @varo-ui/cli add --target weapp-react date-time-picker
```

```tsx
import type { DateTimeRange } from '@varo-ui/react'
import { VDateTimePicker } from '@varo-ui/react'
import { useState } from 'react'

export function Visit() {
  const [times, setTimes] = useState<DateTimeRange>(['2028-02-29 23:45', '2028-03-01 00:15'])
  return (
    <VDateTimePicker
      defaultVisible
      mode="range"
      value={times}
      onChange={setTimes}
      min="2028-02-29 09:00"
      max="2028-03-01 17:30"
    />
  )
}
```

## Values and confirmation

- Default `mode="single"` takes a local string such as `2028-02-29 09:30` in `value` or `defaultValue`. `mode="range"` accepts a `DateTimeRange` (readonly start/end pair) or an empty array. For controlled use, update `value` in `onChange`.
- Values must use `YYYY-MM-DD HH:mm`, years 1000–9999 and a 24-hour clock. These are calendar dates and wall-clock minutes, without timezone conversion or daylight-saving checks. `min` / `max` are inclusive. Malformed or inverted bounds throw `RangeError`. Invalid values are never automatically committed.
- Choose the date, then the hour and minute. When a day or hour change makes the previous time unavailable, the picker uses the first available minute of that hour or the earliest time of that day. In range mode edit Start and End separately. The other endpoint constrains dates and times. Equal endpoints are allowed; the picker never swaps them.
- Set `visible` / `defaultVisible` to show the panel (hidden by default). Confirm calls `onChange` only for a changed, complete valid value and always calls `onConfirm` for a valid selection. Cancel calls `onCancel`. Both request `onVisibleChange(false)`. Cancelling, closing externally or replacing the value drops the draft.
- `disabled` / `readOnly` prevent editing and confirmation, not cancellation. `weekdays` starts on Sunday. `startText`, `endText`, `confirmText` and `cancelText` override the default labels. `id`, `className` and `style` apply to the root. For dates alone use [DatePicker](/en/components/date-picker).
