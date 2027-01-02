# Rate

## Demo

<FormComponentDemo example="rate" locale="en" />

## React for WeChat mini programs {#weapp-react}

[WeChat React](/en/guide/installation#weapp-react) `VRate` defaults to whole stars. With `allowHalf`, tap the left half of a star for a half point or the right half for a whole point. Tapping the selected score clears it unless `allowClear={false}`. Taps need no host plugin.

```tsx
import { VRate } from '@varo-ui/react'
import { useState } from 'react'

export function ReviewScore() {
  const [score, setScore] = useState(3.5)
  return <VRate allowHalf swipeable value={score} onChange={setScore} />
}
```

- `swipeable` requires the [host plugin](/en/guide/installation#weapp-react-hosts). A horizontal drag measures the stars with `wx.createSelectorQuery` and previews the score. Releasing calls `onChange(score)` once if the score changed. Dragging back to the same score does not clear it. Vertical scrolling, cancellation and failed measurements do not commit.
- `value` is controlled; `defaultValue` only sets the initial value. Both `disabled` and `readOnly` prevent edits. `<VRate readOnly value={4.25} />` displays the exact fraction without rounding to a whole or half star.
- Use `scoreLabel(score, selected)` to customize the score labels, including half points. See the [product reviews Block](/en/components/review-card#retail-reviews) for a complete editor.

## Readonly

Set `readonly` to display a score without click interaction.

## Props

| Prop         | Type      | Default | Description                                             |
| ------------ | --------- | ------- | ------------------------------------------------------- |
| `value`      | `number`  | `0`     | Current value                                           |
| `count`      | `number`  | `5`     | Icon count                                              |
| `allowClear` | `boolean` | `true`  | Clear the score when its current value is clicked again |
| `disabled`   | `boolean` | `false` | Disable rate                                            |
| `readonly`   | `boolean` | `false` | Readonly state                                          |

## Events

| Event          | Payload  | Description   |
| -------------- | -------- | ------------- |
| `update:value` | `number` | Value changed |
| `change`       | `number` | Value changed |
