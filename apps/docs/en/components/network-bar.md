# NetworkBar

`VNetworkBar` is available only on WeChat `weapp-react`. Register the page with [`createReactPage`](/en/guide/installation#weapp-react-page) and load the [global styles](/en/guide/installation#weapp-react). No extended host plugin is required.

```bash
pnpm dlx @varo-ui/cli add --target weapp-react network-bar
```

Source installation includes `notice-bar` and `utils/react-page`. Import the component from `src/components/ui/network-bar` and the adapter from `src/lib/varo-react-page`. Do not mix a local component with the npm page adapter.

## Offline and recovery notices

```tsx
// view.tsx
import { VNetworkBar } from '@varo-ui/react'
import { useNetworkStatus } from '@varo-ui/react/page'
import { Text } from '@weapp-vite/react'

export function Checklist() {
  const network = useNetworkStatus()
  return (
    <>
      <VNetworkBar offlineText="Offline. You can still save locally." recoveryText="Back online" />
      <Text>{network?.networkType ?? 'Not reported'}</Text>
    </>
  )
}
```

```ts
// index.ts
import { createReactPage } from '@varo-ui/react/page'
import { Checklist } from './view'

Page(createReactPage(Checklist))
```

- `offlineText` (default `当前网络已断开`) only appears when the device reports no connection. `action` accepts a node, such as a `VButton`, that the app can use to open details.
- `recoveryText` (default `网络连接已恢复`) appears after a confirmed offline-to-online transition during the same visible visit. `recoveryDuration` defaults to 2000 ms; use `0` to disable it. Initial connectivity, switching between online transports and returning to the page do not trigger a recovery message.
- Going offline cancels the previous recovery timer. `id`, `className` and `style` apply to the notice. The bar reserves no space while hidden.

## useNetworkStatus

The hook returns a read-only `ReactNetworkStatus` or `null`. The bar and custom views on the same page share one query and listener.

`lastRecovery` is `null` until the first recovery. Each offline-to-online transition produces a new object. `lastRecovery.count` counts recoveries during a continuous subscription, including transitions between renders. Online transport changes keep the same object. Hiding the page or removing the last subscriber resets it.

- `networkType` is `wifi`, `2g`, `3g`, `4g`, `5g`, `none` or `unknown`. `isConnected` respects an explicit boolean in a WeChat change event. In the initial query, `none` means offline, `unknown` leaves connectivity `null`, and other known types mean connected.
- Before the first result, while hidden or when no status is available, the hook returns `null`. Without paired listen and remove APIs, it only queries. Showing the page again starts a fresh reading. A late query cannot overwrite a newer event.
- Device connectivity does not prove that a service is reachable. The component does not probe servers, retry requests or save data. Browser preview uses browser connectivity hints without guessing Wi-Fi or cellular transport.

Open “管理 → 窗口与交互” in the example to inspect the reported transport. Check that you can still edit and save the checklist offline and that the recovery message disappears automatically when back online.
