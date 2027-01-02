# AddressList

`VAddressList` displays multiple [address cards](/en/components/address-card) in a WeChat mini program (`weapp-react`). Your application controls the selection and grants permission to select, edit or add addresses. Omit the action handlers for a static list.

## Setup

Set `weapp.react.renderMode` to `'dynamic'` as described in [React on WeChat](/en/guide/installation#weapp-react). At the page root, the list can reach [host depth](/en/guide/installation#weapp-react-depth) 5, counting from 0 and including `#text`. Register the [host plugin](/en/guide/installation#weapp-react-hosts) once in `weapp-vite.config.ts` as `varoReactHosts({ maxDepth: 8 })`. Choose one installation method:

- **npm**: run `pnpm add @varo-ui/react` and import `@varo-ui/react/style.css` in `src/app.css`. Import the plugin from `@varo-ui/react/weapp-vite`.
- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react address-list` and install the dependencies the CLI reports. Import the component and types from `src/components/ui/address-list` and the plugin from `./src/lib/varo-react-weapp-vite.ts`. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. Do not also load the package stylesheet.

This npm example uses fictional local data. The pickup point starts selected. Tap the station to change the selection. The default label stays on the station.

```tsx
import type { AddressListItem } from '@varo-ui/react'
import { VAddressList } from '@varo-ui/react'
import { useState } from 'react'

const addresses: readonly AddressListItem[] = [
  { id: 'station', name: 'Demo guest', phone: '000-000-0042', detail: 'Demo station, locker A', isDefault: true },
  { id: 'pickup', name: 'Demo guest', phone: '000-000-0016', detail: 'Demo pickup point' },
]

export function AddressListDemo() {
  const [selectedId, setSelectedId] = useState('pickup')
  return <VAddressList items={addresses} selectedId={selectedId} onSelect={setSelectedId} />
}
```

## Data and selection

- `VAddressListProps` requires only `items: readonly AddressListItem[]`. Each `id`, `name`, `phone` and `detail` must be a nonblank string. IDs must be unique. At most one item may have `isDefault: true`. These checks include disabled items. Invalid data throws.
- `selectedId` controls the selection. A missing or unknown ID selects nothing, not even the default or first item. `onSelect(id)` can report another tap on the current item. `onEdit(id)` does not select it. Both callbacks receive only the string ID, not the address object. The list does not write item IDs to host nodes.
- `maskPhone` defaults to `true`. Numbers with more than four digits display as `****` followed by the last four digits. Shorter numbers and four-digit numbers display as `****`. `maskPhone={false}` shows the original text. Masking does not change source data or hide names or address details. Check viewing permissions first.

## Actions and states

- Grant selection and editing separately. An item's `selectDisabled` or `editDisabled` removes the corresponding action. An item's `disabled` or a matching `busyId` locks both actions on that row. Supply `onAdd()` to allow additions. Your application can open the [address form](/en/components/address-edit) for either adding or editing.
- `error` keeps existing addresses visible but blocks selection, editing and adding. Retry requires both an error and `onRetry()`. List-level `loading` or `disabled` locks all actions, including retry. Changes to addresses, selection, permissions or locks invalidate earlier taps, even if a replacement phone number has the same last four digits.
- An item's `actionText` sets its selection label. List-level `editText`, `addText` and `emptyText` customize the edit, add and empty-list messages. `id`, `className` and `style` apply to the outer container.
