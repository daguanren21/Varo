# Range

## Demo

<FormComponentDemo example="range" locale="en" />

## React for WeChat mini programs {#weapp-react}

Configure the [native host plugin](/en/guide/installation#weapp-react-hosts) and load global styles. `varo add --target weapp-react range` installs `src/components/ui/range.tsx`. With npm:

```tsx
import { VRange } from '@varo-ui/react'
import { useState } from 'react'

export function PriceFilter() {
  const [price, setPrice] = useState<[number, number]>([100, 400])
  return <VRange range max={500} step={10} value={price} onChange={setPrice} showValue />
}
```

- The default native slider takes a `number`, starts at `0` and supports `ariaLabel`. Set `range` for two thumbs on one track. `value` and `defaultValue` then take a mutable or readonly `[number, number]`, defaulting to `[min, max]`. Non-finite first and second values fall back to `min` and `max` respectively. Values snap to the nearest step, clamp to the bounds and sort in ascending order.
- `value` is controlled; `defaultValue` only initializes uncontrolled state. `onChanging` previews a drag. On release, `onChange` requests a commit if the value changed. Both interval callbacks receive a fresh `[lower, upper]` tuple. Cancelling or rejecting a proposal restores the accepted value. `showValue` displays the numbers; `disabled` and `readOnly` block changes.
- The interval uses native touch views, not two native sliders. Provide a visible label alongside it. Drag either thumb up to the other one. When they coincide, drag left to lower the minimum or right to raise the maximum. By default `wx.createSelectorQuery` measures travel at the start of each gesture; an unavailable measurement prevents commits. Alternatively, `trackWidth={220}` fixes travel at 220px. Allow another 22px on each side for touch targets.
- Both modes require `min < max` and a positive `step` dividing the span exactly. Up to 15 decimal places are supported, with safe integer scaled endpoints and span and at most 2,147,483,647 steps. Invalid configuration throws `RangeError`.

## Step

Use `step` to control the drag increment.

## Props

| Prop        | Type      | Default     | Description                         |
| ----------- | --------- | ----------- | ----------------------------------- |
| `value`     | `number`  | `0`         | Current value                       |
| `min`       | `number`  | `0`         | Minimum value                       |
| `max`       | `number`  | `100`       | Maximum value                       |
| `step`      | `number`  | `1`         | Step value                          |
| `ariaLabel` | `string`  | `undefined` | Accessible name for the range input |
| `disabled`  | `boolean` | `false`     | Disable range                       |

## Events

| Event          | Payload  | Description   |
| -------------- | -------- | ------------- |
| `update:value` | `number` | Value changed |
| `change`       | `number` | Value changed |
