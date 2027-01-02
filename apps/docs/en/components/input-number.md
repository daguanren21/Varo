# InputNumber

## Demo

<FormComponentDemo example="input-number" locale="en" />

Default minimum widths are 128px on H5 and 146px in mini programs, where the increment/decrement buttons and numeric input have touch areas at least 44px high. Use `class` or the parent layout to fill the container.

## Decimal

Use `step` for increments and `precision` for decimal formatting.

The Wevu mini-program renderer commits on blur: it preserves text while editing, then normalizes the displayed value using `min`, `max`, and `precision`. It corrects out-of-range text even when the accepted number is unchanged, without repeating `update:value` or `change`.

H5 updates numbers during input and adjusts the text on blur to match the accepted number, so out-of-range text does not misrepresent the filter value.

## React for WeChat mini programs {#weapp-react}

[WeChat React](/en/guide/installation#weapp-react) uses `value` or `defaultValue` and calls `onChange(number)` for valid edits. Erasing the last digit leaves a blank input with the accepted number as a hint. It does not commit zero. Type the replacement, or enter `0` explicitly. A `change`, `blur` or `confirm` event ends a blank edit; the last two events require the [host plugin](/en/guide/installation#weapp-react-hosts). See [order amount filtering](/en/blocks/order-filter#order-filter-react).

```tsx
import { VInputNumber } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

export function Quantity({ stock }: { stock: number }) {
  const [quantity, setQuantity] = useState(0)
  const [error, setError] = useState('')
  return (
    <>
      <VInputNumber
        longPress
        min={0}
        precision={0}
        value={quantity}
        beforeChange={async next => next <= stock}
        onChange={(next) => { setQuantity(next); setError('') }}
        onReject={() => setError(`Only ${stock} in stock`)}
      />
      {error && <Text>{error}</Text>}
    </>
  )
}
```

- Taps, typing and validation work without the plugin. `longPress` requires the host plugin. Hold either button for 500 ms to start stepping. Each accepted step schedules another after 150 ms. Release, movement away, cancellation, rejection or reaching a bound stops repetition without an extra tap. In controlled mode the parent must update `value` for repetition to continue.
- `beforeChange(next, current)` receives the bounded, precision-adjusted proposal and the current value. Return `boolean` or `Promise<boolean>`. Only `true` approves. A `false` result, thrown error or rejected promise keeps the previous value and calls `onReject(next, error?)`. Unchanged values skip validation and `onChange`.
- Repeated taps for the same pending value share one check. A different edit supersedes it. Changes to the external value, controlled mode, bounds, precision or step, as well as `disabled`, `readOnly` and unmounting, discard pending results without calling `onChange` or `onReject`.
- The first repeated step of a hold starts a separate check. Releasing or cancelling the gesture discards its unapproved step, but does not cancel application network requests.

## Props

| Prop                | Type      | Default            | Description                              |
| ------------------- | --------- | ------------------ | ---------------------------------------- |
| `decreaseAriaLabel` | `string`  | `'Decrease value'` | Accessible name for the decrement button |
| `increaseAriaLabel` | `string`  | `'Increase value'` | Accessible name for the increment button |
| `inputAriaLabel`    | `string`  | `'Numeric value'`  | Accessible name for the numeric input    |
| `value`             | `number`  | `0`                | Current value                            |
| `min`               | `number`  | `-Infinity`        | Minimum value                            |
| `max`               | `number`  | `Infinity`         | Maximum value                            |
| `step`              | `number`  | `1`                | Step value                               |
| `precision`         | `number`  | `undefined`        | Decimal precision                        |
| `disabled`          | `boolean` | `false`            | Disable component                        |
| `readonly`          | `boolean` | `false`            | Readonly state                           |

## Events

`focus` and `blur` below are H5-only DOM events. The native SFC exposes numeric value updates, not browser `FocusEvent` objects.

| Event          | Payload      | Description             |
| -------------- | ------------ | ----------------------- |
| `update:value` | `number`     | Value changed           |
| `change`       | `number`     | Value changed           |
| `focus`        | `FocusEvent` | Input focused (H5 only) |
| `blur`         | `FocusEvent` | Input blurred (H5 only) |
