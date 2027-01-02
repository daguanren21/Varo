# AddressEdit

Use `VAddressEdit` to add or edit a delivery address in a WeChat mini program (`weapp-react`). Your application owns the draft and decides when to update the [address list](/en/components/address-list). **The form shows the full phone number, even when read-only.** Restrict it to authorized users. For a masked summary, use an [address card](/en/components/address-card).

## Setup

Set `weapp.react.renderMode` to `'dynamic'` as described in [React on WeChat](/en/guide/installation#weapp-react). At the page root, the form uses at most [host depth](/en/guide/installation#weapp-react-depth) 5, counting from 0 and including `#text`. Register the [host plugin](/en/guide/installation#weapp-react-hosts) once in `weapp-vite.config.ts` as `varoReactHosts({ maxDepth: 8 })`. When using `VDrawer`, keep the drawer near the page root. Choose one installation method:

- **npm**: run `pnpm add @varo-ui/react` and import `@varo-ui/react/style.css` in `src/app.css`. Import the plugin from `@varo-ui/react/weapp-vite`.
- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react address-edit` and install the dependencies the CLI reports. Import the component and types from `src/components/ui/address-edit` and the plugin from `./src/lib/varo-react-weapp-vite.ts`. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. Do not also load the package stylesheet.

This npm example keeps a fictional address in memory. Change the locker and tap **Save**. Edit it again, then tap 取消 (Cancel) to restore the last saved value.

```tsx
import type { AddressEditValue } from '@varo-ui/react'
import { VAddressEdit } from '@varo-ui/react'
import { useState } from 'react'

const initial: AddressEditValue = {
  name: 'Demo guest',
  phone: '000-000-0042',
  detail: 'Demo station, locker A',
}

export function AddressEditDemo() {
  const [saved, setSaved] = useState(initial)
  const [draft, setDraft] = useState(saved)
  return (
    <VAddressEdit
      addressId="station"
      value={draft}
      onChange={setDraft}
      saveText="Save"
      onSave={(next) => {
        setSaved(next)
        setDraft(next)
      }}
      onCancel={() => setDraft(saved)}
    />
  )
}
```

## Draft and save

- `VAddressEditProps` requires only `value: AddressEditValue`. `name`, `phone` and `detail` are strings. `isDefault` is an optional boolean. For a new address, start with three empty strings. For an existing address, identify the record with `addressId` and replace the draft when switching records.
- `onChange(next)` supplies the full `AddressEditValue`, including changes to the default address option. Pass the accepted value back as `value`. Input retains surrounding whitespace and is not truncated to a length limit. Omitting `onChange` makes the fields read-only, but `onSave` can still accept a valid value.
- An empty or whitespace-only name, phone or address displays a required-field message and blocks saving. Only tapping Save calls `onSave(next)` with an `AddressEditValue` trimmed at both ends of all three strings. The form does not validate phone formats. When making an address the default, clear the previous default in your application.

## Permissions and states

- Supply only the permitted handlers: `onSave`, `onCancel()` and `onDelete()`. Buttons without handlers are hidden. Your application decides whether to discard the draft on cancel and handles confirmation and removal on delete. The form does not automatically save, delete or persist addresses. Do not log callback data containing a full phone number.
- `busy` or `disabled` locks every field and action. `error` displays a message and keeps the draft without retrying. `saveText` and `deleteText` customize the save and delete labels. `id`, `className` and `style` apply to the outer container.
