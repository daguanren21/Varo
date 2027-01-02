# Result

`VResult` is available only for WeChat mini programs (`weapp-react`). Show the outcome of one operation and offer a next step. For a sequence of events, use [Timeline](/en/components/timeline).

## Setup

Enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react). At the page root, the built-in icon and buttons fit the default template depth of 4, including raw text (`#text`). No host plugin is required.

- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react result` and install the dependencies reported by the CLI. Import the component and types by name from `src/components/ui/result`. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. Do not also load the package stylesheet.
- **npm**: run `pnpm add @varo-ui/react` and add `@import '@varo-ui/react/style.css';` to `src/app.css`. Use named imports from `@varo-ui/react`.

Save the example as `src/pages/result/view.tsx` and register `Page(createReactPage(ResultDemo))` as described in [page entry](/en/guide/installation#weapp-react-page). Source projects also need `utils/react-page`.

Tap **Show details**, then **Switch to pickup**. The fee changes to `0` while the details stay open. Each button updates a separate piece of local state.

```tsx
import { VResult } from '@varo-ui/react'
import { useState } from 'react'

export function ResultDemo() {
  const [pickup, setPickup] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const detail = pickup ? 'Free pickup in store.' : 'Delivery for one item costs ¥3.'
  return (
    <VResult
      resultId={pickup ? 'pickup' : 'delivery'}
      status="success"
      title="Estimated shipping (CNY)"
      description={expanded ? detail : 'Local estimate only. No order will be placed.'}
      primary={{ text: expanded ? 'Hide details' : 'Show details', onClick: () => setExpanded(value => !value) }}
      secondary={{ text: pickup ? 'Switch to delivery' : 'Switch to pickup', onClick: () => setPickup(value => !value) }}
    >
      {pickup ? 0 : 3}
    </VResult>
  )
}
```

## Content and actions

- `VResultProps` requires a nonblank `title` string. `status` accepts `ResultStatus`: `'info'` (default), `'success'`, `'warning'` or `'error'`. Unknown statuses, blank titles and blank action labels throw.
- `icon` overrides the default `VIcon`. `children` appear between the title and the optional `description`, including the number `0`. Long text wraps. Both `icon` and `children` accept `ReactNode`. Count hosts in custom content and outer containers toward the [template depth](/en/guide/installation#weapp-react-depth).
- `primary` and `secondary` each take a `ResultAction`: `{ text: string, onClick: () => void, disabled?: boolean }`. Omit either one to hide that button. An action's `disabled` locks only that button. Result-level `disabled` or `busy` locks both. A tap does not trigger the other button or bubble to a parent. The application controls any interactions in custom content.
- Use `resultId?: string` to distinguish different outcomes with identical text and status. Change it when replacing the outcome. Taps from a replaced result or a removed or locked action are not replayed when it becomes available again. Recheck the current result and permissions before acting.
- `id`, `className` and `style` apply to the `.varo-result` root. `resultId` is not a host `id`. The button classes are `.varo-result__primary` and `.varo-result__secondary`.

In the [local example](/en/guide/installation#weapp-react-outcomes), open 管理 → 已保存清单 to see the result of reading the saved checklist, or 核对配送 → 选择收货地址 → 确认本地试算 to see the estimate. The component does not access storage, navigate or make network requests. An estimate does not place an order or take payment.
