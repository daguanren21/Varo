# Statistic

`VStatistic` displays one application-supplied value on WeChat mini programs (`weapp-react`) only. Use [Summary Dashboard](/en/blocks/application-blocks#summary-dashboard) to filter a group of metrics or [Metrics Chart](/en/blocks/data-workspace#metrics-chart) to compare magnitudes.

## Setup

Install the host dependencies and enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react). At the page root the component fits the default [template depth of 4](/en/guide/installation#weapp-react-depth), including raw text (`#text`), without a host plugin.

- **npm**: run `pnpm add @varo-ui/react` and add `@import '@varo-ui/react/style.css';` to `src/app.css`. Import `VStatistic` and the `VStatisticProps` type by name from `@varo-ui/react`.
- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react statistic button utils/react-page` and install the dependencies reported by the CLI. Import the component and type by name from `src/components/ui/statistic` and the example button from `src/components/ui/button`. Omit `button` for a display-only statistic. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. Do not also load the package stylesheet.

Save the example as `src/pages/statistic/view.tsx`. Register `Page(createReactPage(StatisticDemo))` in the adjacent `index.ts` using the [page entry guide](/en/guide/installation#weapp-react-page). Toggle loading to hide and restore the amount and currency symbol together.

```tsx
import { VButton, VStatistic } from '@varo-ui/react'
import { useState } from 'react'

export function StatisticDemo() {
  const [loading, setLoading] = useState(false)
  return (
    <>
      <VStatistic title="Order total" prefix="¥" value="1,260.00" description="Sample orders, not payments" loading={loading} />
      <VButton onClick={() => setLoading(!loading)}>{loading ? 'Show amount' : 'Show loading state'}</VButton>
    </>
  )
}
```

## Values and presentation

- `value: number | string` is required. Finite numbers retain their sign, including values below zero, and zero is valid. Preformatted strings appear verbatim as plain text. `NaN`, infinities, empty strings and whitespace-only strings are invalid. The component does not infer currency, amount units or locale formatting. Use [VPrice](/en/components/price) for prices in major units or integer cents.
- `title`, `description`, `prefix` and `suffix` are optional strings. `loading` shows a loading indicator instead of the value and both affixes. `tone` accepts `default`, `primary`, `success`, `warning` or `danger`.
- `id`, `className` and `style` apply to the `.varo-statistic` root. `.varo-statistic__value` contains only the value. The affixes use `.varo-statistic__prefix` and `.varo-statistic__suffix` separately.

In the [local order statistics example](/en/guide/installation#weapp-react-statistics), change the order status to compare the total amount with the item count for each order.
