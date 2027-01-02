# Price

`VPrice` displays prices, original prices, and subtotals on WeChat (`weapp-react`) only. It formats amounts without calculating totals, applying discounts, or taking payments.

## Setup

Load global styles as described in [React on WeChat](/en/guide/installation#weapp-react). No `varoReactHosts()` extension is needed. For editable source, run `varo add --target weapp-react price` and import from `src/components/ui/price`. With npm:

```tsx
import { VPrice } from '@varo-ui/react'

export function Quote() {
  return (
    <>
      <VPrice cents={1299} size="lg" />
      <VPrice price="19.90" line size="sm" />
    </>
  )
}
```

## Units

Supply exactly one of `price` and `cents`. Pass Varo retail amounts in integer cents to `cents`: `cents={1299}` displays `¥12.99`, whereas `price={1299}` displays `¥1299.00`.

- `price` accepts a decimal string or a finite number with magnitude at most `Number.MAX_SAFE_INTEGER`, in major currency units. `cents` accepts a safe integer or integer string. It always represents hundredths regardless of the number of displayed digits.
- Use plain decimal strings for large amounts or exact decimal input. Do not include currency symbols, grouping separators, or scientific notation. Precision lost before rendering cannot be restored.
- `digits` is an integer from 0 through 20, default `2`. Extra decimal places are rounded to the nearest value, with ties away from zero. `price="1.005"` displays `¥1.01`. Invalid amounts and digit counts throw instead of silently displaying zero.

## Appearance

`thousands` enables three-digit grouping. `symbol` defaults to `¥`; pass an empty string to hide it. `position` accepts `before` or `after`. Use `line` for a struck-through price. `size` accepts `sm`, `md` (default), and `lg`. `id`, `className`, and `style` apply to the root.

In the WeChat React playground, open the locker exercise and select the fee calculator. Change the locker size and hours to see prices respond to the [countdown](/en/components/countdown).
