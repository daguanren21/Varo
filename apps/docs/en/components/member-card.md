# MemberCard

`VMemberCard` displays a member and custom metrics in a WeChat mini program (`weapp-react`). The application supplies the identity and values and handles taps on settings and metrics. For order, address, coupon and support shortcuts, install the [retail profile Block](#retail-profile) directly.

## Setup

Enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react). At the page root, both the card and the profile Block fit the default template depth of 4 without a host plugin. Choose one installation method:

- **npm**: run `pnpm add @varo-ui/react` and import `@varo-ui/react/style.css` in `src/app.css`.
- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react member-card` and install the dependencies the CLI reports. Import the card from `src/components/ui/member-card`. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. Do not also load the package stylesheet.

In this npm example, tap **Settings** or **Coupons** with a count of `0`. The card description shows the selected shortcut using only local state.

```tsx
import type { MemberCardMetric } from '@varo-ui/react'
import { VMemberCard } from '@varo-ui/react'
import { useState } from 'react'

const metrics: readonly MemberCardMetric[] = [
  { id: 'points', label: 'Points', value: 120 },
  { id: 'coupons', label: 'Coupons', value: 0 },
]

export function MemberCardDemo() {
  const [note, setNote] = useState('Choose a shortcut')
  return (
    <VMemberCard
      memberId="demo"
      name="Lin"
      level="Silver"
      description={note}
      metrics={metrics}
      settingsText="Settings"
      onSettings={() => setNote('Local preview: settings')}
      onMetric={id => setNote(`Local preview: ${id}`)}
    />
  )
}
```

## Fields and actions

- `VMemberCardProps` requires nonblank strings for `memberId` and `name`. `level`, `avatar` and `description` set the membership tier, avatar URL and supporting text. Without an avatar the card shows the first character of the name. `id`, `className` and `style` apply to the outer container.
- `metrics` accepts a readonly `MemberCardMetric[]`. IDs and labels must each be unique and nonblank. `value` takes a display string or a nonnegative safe integer, including `0`. Invalid identity or metric data throws.
- `onSettings()` handles the settings button. `settingsText` defaults to 设置. Without the handler the button is hidden. `onMetric(id)` receives the metric ID. Omit it to display static values and labels.
- `settingsDisabled` locks only settings. A metric's `disabled` locks only that metric. The card's `busy` or `disabled` locks all actions. Changes to the member, a metric, permissions or lock state invalidate earlier taps on the affected controls.

## Retail profile Block {#retail-profile}

`RetailProfile` is editable source only, not an export of `@varo-ui/react`. This command includes the member card and retail utilities. Install the dependencies the CLI reports and load global styles as described for editable source above.

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-profile
```

Place this example under `src/`. 全部订单 (all orders) shows `3`. Tap 已完成 (completed) to display `completed`. Coupons remain accessible at `0`, while 售后与帮助 (support) is not permitted.

```tsx
import type { RetailProfileAction } from './components/blocks/retail-profile'
import { useState } from 'react'
import { RetailProfile } from './components/blocks/retail-profile'

const orderCounts = { 'pending-receipt': 1, 'completed': 2 }

export function RetailProfileDemo() {
  const [action, setAction] = useState<RetailProfileAction>()
  return (
    <RetailProfile
      memberId="demo"
      name="Lin"
      level="Silver"
      points={120}
      addressCount={1}
      couponCount={0}
      orderCounts={orderCounts}
      description={action ? `Local preview: ${action}` : 'Choose a shortcut'}
      canOpen={next => next !== 'service'}
      onAction={setAction}
    />
  )
}
```

Import `RetailProfile`, `RetailProfileProps` and `RetailProfileAction` from `src/components/blocks/retail-profile`. The member fields `memberId`, `name`, `level`, `avatar` and `description` follow the card's contract.

| Shortcut                                                    | `RetailProfileAction`                                                               | Value source                            |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------- |
| Settings                                                    | `settings`                                                                          | None                                    |
| Points, addresses, coupons                                  | `points`, `addresses`, `coupons`                                                    | `points`, `addressCount`, `couponCount` |
| All orders                                                  | `orders`                                                                            | Sum of the five status counts           |
| Awaiting payment, dispatch, receipt, completed, after-sales | `pending-payment`, `pending-delivery`, `pending-receipt`, `completed`, `after-sale` | Matching keys in `orderCounts`          |
| Support                                                     | `service`                                                                           | None                                    |

- `orderCounts` takes `Readonly<Partial<Record<RetailOrderSummary['status'], number>>>`. Import `RetailOrderSummary` from `src/lib/retail`. Omitted points and counts default to `0`. Points, individual counts and the order total must be nonnegative safe integers. Invalid values, an overflowing total or unknown status keys throw.
- `onAction(action)` reports the selected shortcut without navigating. A handler is required to open any shortcut. If supplied, `canOpen(action)` must also return `true`. Counts do not grant or revoke access.
- `busyAction` locks only the specified shortcut. `error` preserves permitted shortcuts. Supply `onRetry()` to allow manual retry only on error. `loading` or `disabled` locks all actions, including retry.

Open 添加物品 → 出行补给 → 会员中心 and tap 设置 (Settings) for the [profile card](/en/blocks/profile-edit#profile-card-react), then 编辑资料 (Edit profile) for the [editor](/en/blocks/profile-edit#profile-edit-react). These two Blocks require [separate installation](/en/guide/installation#weapp-react-profile). Canceling or saving returns to the profile card. Only saving updates the sample profile.

The member center also lets you review points and coupons or open [sample orders](/en/components/order-card#retail-order-list) by status. Under 收货地址, choose a preferred address in the [address list](/en/components/address-list) or use the [form](/en/components/address-edit) to add or edit delivery addresses. Sample delivery costs ¥3. The pickup point is fixed. Only newly added addresses can be deleted, and deletion requires confirmation.

The preference survives closing the drawer and is preselected at [delivery review](/en/components/address-card#retail-checkout). A one-time change there does not replace it. The example keeps data in memory and resets when you leave Travel supplies. Your application supplies the current member's data, handles navigation and checks access permissions.
