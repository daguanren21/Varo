# TimeSelect

`VTimeSelect` is available only on the experimental `weapp-react` profile for WeChat mini programs. The application supplies dates, slots and availability. The selection is a pair of IDs. Use [VTimeField (`time-field`)](/en/guide/installation#weapp-react-pickers) to pick an `HH:mm` value at a minute interval, or the [Appointment Booking Block](/en/blocks/application-blocks#appointment-booking-react) for submit and cancel actions.

## Setup

Install the host dependencies and enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react). At the page root the deepest host level is at most 3, including raw text (`#text`). The default [template depth of 4](/en/guide/installation#weapp-react-depth) works without a host plugin.

- **npm**: run `pnpm add @varo-ui/react` and add `@import '@varo-ui/react/style.css';` to `src/app.css`. Import `VTimeSelect`, `VTimeSelectProps` and the data types below by name from `@varo-ui/react`.
- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react time-select utils/react-page` and install the dependencies reported by the CLI. Import the component and types by name from `src/components/ui/time-select.tsx` instead. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. Do not also load the package stylesheet.

Save the example as `src/pages/time-select/view.tsx`. Register `Page(createReactPage(TimeSelectDemo))` in the adjacent `index.ts` using the [page entry guide](/en/guide/installation#weapp-react-page). Choose Saturday at 09:00, then switch to Sunday. Both dates have an `am` slot, but Sunday at 09:00 still requires a new selection.

```tsx
import type { TimeSelectDate, TimeSelectSlot, TimeSelectValue } from '@varo-ui/react'
import { VTimeSelect } from '@varo-ui/react'
import { useState } from 'react'

const dates: readonly TimeSelectDate[] = [
  { id: 'sat', label: 'Saturday' },
  { id: 'sun', label: 'Sunday' },
]
const slots: readonly TimeSelectSlot[] = [
  { id: 'am', dateId: 'sat', label: '09:00', available: true },
  { id: 'pm', dateId: 'sat', label: '14:00', detail: 'Fully booked', available: false },
  { id: 'am', dateId: 'sun', label: '09:00', available: true },
]

export function TimeSelectDemo() {
  const [value, setValue] = useState<TimeSelectValue>({ dateId: '', slotId: '' })
  return <VTimeSelect dates={dates} slots={slots} value={value} onChange={setValue} />
}
```

## Data and selection

- `dates: readonly TimeSelectDate[]` and `slots: readonly TimeSelectSlot[]` are required. A date is `{ id: string, label: string, disabled?: boolean }`. A slot is `{ id: string, dateId: string, label: string, detail?: string, available: boolean, busy?: boolean }`. All IDs, each slot's `dateId` and all button labels must be nonblank. Date IDs must be unique. Slot IDs must be unique within each date.
- `TimeSelectValue` is `{ dateId: string, slotId: string }`. An empty string means that part is unselected. Nothing is selected by default. Omit `value` for uncontrolled use with an optional `defaultValue`. Explicit `value={undefined}` means controlled and empty. In controlled mode only values accepted by the parent appear selected.
- `onChange?: (value: TimeSelectValue) => void` requests `{ dateId, slotId: '' }` on a date change and the complete ID pair on an eligible slot tap. Both lists preserve input order. Only slots for the current, known date appear. No slot buttons appear if the date is unselected, missing or has no matching slots.
- `disabled`, `readOnly` or `loading` locks all choices. A controlled selector without `onChange` is display-only. A disabled date locks its slots. Slots with `available: false` or `busy: true` cannot be selected. `available` must be a boolean; passing a string throws. If a controlled selection is still listed but becomes unavailable, it stays marked 已选 (selected) and shows its unavailable status. Refreshing data neither selects a replacement nor fires a callback.
- Repeated selections, taps on removed or replaced targets and stale slot taps after switching dates do not trigger changes. Native `Button` taps do not bubble to the parent. `id`, `className` and `style` apply to the root. Date and slot buttons use `.varo-time-select__date` and `.varo-time-select__slot` respectively. Selected buttons show 已选 as well as `.varo-active-true`.

Selection does not reserve a slot. Recheck availability by both date and slot ID before confirming. See the [local pickup walkthrough](/en/guide/installation#weapp-react-appointments).
