# SubmitBar

`VSubmitBar` displays a supplied total on WeChat (`weapp-react`) and calls `onSubmit` when the button is tapped. It does not calculate discounts, place orders or initiate payments.

Load global styles as described in [React on WeChat](/en/guide/installation#weapp-react). The bar needs no host plugin on its own. For editable source, run `varo add --target weapp-react submit-bar checkbox` and import from `src/components/ui/submit-bar` and `src/components/ui/checkbox`. With npm:

```tsx
import { VCheckbox, VSubmitBar } from '@varo-ui/react'
import { useState } from 'react'

export function CartTotal({ review }: { review: () => void }) {
  const [checked, setChecked] = useState(true)
  return (
    <VSubmitBar
      cents={checked ? 1299 : 0}
      disabled={!checked}
      buttonText="Review"
      tip="Excludes shipping"
      label="Total"
      onSubmit={review}
    >
      <VCheckbox checked={checked} onChange={setChecked}>Select all</VCheckbox>
    </VSubmitBar>
  )
}
```

## Amount and submission

- Supply exactly one of `price` in major units or `cents` in integer hundredths. `symbol`, `digits`, and `thousands` follow [VPrice](/en/components/price). Free items can still be submitted. Set `disabled` based on selection rather than a zero total.
- `label` defaults to 合计; pass `null` to hide it. `buttonText` defaults to 提交订单. `tip` appears above the bar and children appear before the amount.
- `disabled` and `loading` block the submit button. Use `loadingText` to customize its pending label. Children remain independent so a customer can still select items when submission is disabled. `onSubmit` receives a mini-program host event. The app owns async state, duplicate request protection and server validation.

## Layout

The bar is inline by default. `fixed` pins it to the bottom; reserve space in the page. `safeAreaInsetBottom` adds safe-area padding. Leave it off inside a drawer that already handles the safe area. `id`, `className`, and `style` apply to the root.

In the example, 添加物品 → 出行补给 links [goods navigation](/en/components/goods-nav) to a cart where you can adjust quantities, select items and review the [price breakdown](/en/components/price-breakdown).
