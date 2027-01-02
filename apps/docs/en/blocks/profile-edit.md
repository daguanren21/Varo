# Profile Edit Block

`Profile Edit` provides name, phone, searchable city, biography, loading, cancel and submit states. H5 and Wevu use the SFC below. For React on WeChat, combine the [profile card](#profile-card-react) and [editor](#profile-edit-react).

## Registry

- Targets: `h5`, `weapp`
- Dependencies: `components/button`, `components/input`, `components/select`, `utils/cn`
- File: `src/components/blocks/profile-edit.vue`

```bash
pnpm dlx @varo-ui/cli add --target weapp blocks/profile-edit
pnpm dlx @varo-ui/cli add --target h5 blocks/profile-edit
```

## Boundary

The Block composes a local form and emits typed events. The application supplies `initialProfile` and `cities`, handles `submit` / `cancel`, and provides APIs, authentication, remote city dictionaries and persistence policy.

## React for WeChat mini programs

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/profile-card blocks/profile-edit utils/react-page
```

Follow the [profile page setup](/en/guide/installation#weapp-react-profile) to enable dynamic rendering, install dependencies and load global styles. Both Blocks are editable source, not exports of `@varo-ui/react`. The example switches between the card and editor at the page root. Both fit the default [template depth of 4](/en/guide/installation#weapp-react-depth), including raw text (`#text`).

### Profile card {#profile-card-react}

Import `ProfileCard`, `ProfileCardProps`, `ProfileCardUser` and `ProfileStat` by name from `src/components/blocks/profile-card.tsx`. The card alone uses only built-in hosts.

- `user` requires `name`. Optional fields are `avatar`, `fallback`, `subtitle`, `status` and `statusTone` (`default`, `primary`, `success`, `warning`, `danger`). Pass only fields approved for display. Do not spread the draft into the card. Use the user ID as the React `key` when switching users so taps cannot cross between two identical-looking cards.
- `stats` accepts a readonly `ProfileStat[]`. Each item has a `label` and a string or numeric `value`. `onSelectStat({ index, stat })` receives the position and the selected item.
- Use `editable` and `onEdit()` to offer editing. `disabled` locks card actions. Customize the appearance with `className` and append content with `children`. Count any extra host levels when nesting.

### Profile editor {#profile-edit-react}

Import `ProfileEdit`, `ProfileEditProps`, `ProfileDraft` and `ProfileCityOption` by name from `src/components/blocks/profile-edit.tsx`. Input `maxLength` and the biography `textarea` require the [host plugin](/en/guide/installation#weapp-react-hosts) `varoReactHosts()`.

- `initialProfile` takes a `Partial<ProfileDraft>` and initializes the local draft only on mount. Change the `key` to remount when switching users. Customize the heading and appearance with `title` and `className`.
- `name`, `phone` and `bio` are strings. The name allows up to 16 characters, the phone keeps up to 11 digits only, and the biography allows up to 120 characters. Name and biography are trimmed. Name and phone must be nonempty. The editor does not require exactly 11 digits or verify the number.
- `cities` takes a readonly `ProfileCityOption[]`. Each option has a `label`, a string or numeric `value` and an optional `disabled` flag. The optional `city` is searchable and clearable. `0` is valid. If a selected option is removed or disabled, choose another or clear it before submitting.
- Only a changed, valid draft triggers `onSubmit(draft)`. `onCancel()` notifies the application. `loading` or `disabled` locks the entire editor, including cancel. Use `error` to explain a failed save and leave the editor open for corrections.

The form and submit callback contain the full phone number. The application owns authorization, business validation, persistence and disclosure. This example uses a fictional number, keeps changes in page memory and does not read a WeChat profile. Change the name and city, cancel, then edit again and save. Both actions return to the card. Reopen the editor to compare the city selection.

Save this as `src/pages/profile/view.tsx`:

```tsx
import type { ProfileDraft } from '../../components/blocks/profile-edit'
import { useState } from 'react'
import { ProfileCard } from '../../components/blocks/profile-card'
import { ProfileEdit } from '../../components/blocks/profile-edit'

const cities = [
  { label: 'Hangzhou', value: 0 },
  { label: 'Suzhou', value: 1 },
]
const stats = [{ label: 'Trips', value: 0 }]

export function ProfileDemo() {
  const [profile, setProfile] = useState<ProfileDraft>({
    name: 'Lin',
    phone: '00000000000',
    city: 0,
    bio: '',
  })
  const [editing, setEditing] = useState(false)

  if (editing) {
    return (
      <ProfileEdit
        title="Edit profile"
        initialProfile={profile}
        cities={cities}
        onCancel={() => setEditing(false)}
        onSubmit={(draft) => {
          setProfile(draft)
          setEditing(false)
        }}
      />
    )
  }

  return (
    <ProfileCard
      user={{ name: profile.name }}
      stats={stats}
      editable
      onEdit={() => setEditing(true)}
    />
  )
}
```

Follow the [page entry guide](/en/guide/installation#weapp-react-page) to register the view in `src/pages/profile/index.ts`. Keep `index.json` beside it (`{}` is sufficient) and add `pages/profile/index` to the application's `pages` list.

```ts
import { createReactPage } from '../../lib/varo-react-page'
import { ProfileDemo } from './view'

Page(createReactPage(ProfileDemo))
```

## Related

- [Build Your Own Block](/en/blocks/build-your-own)
