# ContactCard

`VContactCard` is available only on the experimental `weapp-react` profile for WeChat mini programs. It displays a summary supplied by the application without reading the address book or looking up accounts. For filtering, paging or role changes, use the [People Manager Block](/en/blocks/application-blocks#people-manager-react).

## Setup

Install the host dependencies and enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react). At the page root the card reaches at most host depth 3, including raw text (`#text`). The default [template depth of 4](/en/guide/installation#weapp-react-depth) works without a host plugin.

- **npm**: run `pnpm add @varo-ui/react` and add `@import '@varo-ui/react/style.css';` to `src/app.css`. Import `VContactCard` and the `VContactCardProps` type by name from `@varo-ui/react`, and `createReactPage` from `@varo-ui/react/page`.
- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react contact-card utils/react-page` and install the dependencies reported by the CLI. In the example, import the card and its type from `../../components/ui/contact-card`, `VButton` from `../../components/ui/button` and `createReactPage` from `../../lib/varo-react-page`. In `src/app.css`, import `./styles/varo.css` first, then every installed `./styles/varo-*.css` file. Do not also load the package stylesheet.

## Controlled details

Save this npm example as `src/pages/contact-card/view.tsx`. Register `Page(createReactPage(ContactCardDemo))` in the adjacent `index.ts` using the [page entry guide](/en/guide/installation#weapp-react-page). Tap **Details** to show a local note, then **Collapse** to hide it.

```tsx
import type { VContactCardProps } from '@varo-ui/react'
import { VButton, VContactCard } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

const contact: VContactCardProps = {
  contactId: 'lin',
  name: 'Lin',
  description: 'View only',
  statusLabel: 'Active',
}

export function ContactCardDemo() {
  const [detailId, setDetailId] = useState('')
  const selected = detailId === contact.contactId
  return (
    <>
      <VContactCard {...contact} selected={selected} detailText="Details" onDetail={setDetailId} />
      {selected && (
        <>
          <Text>Lin cannot organize the folder.</Text>
          <VButton onClick={() => setDetailId('')}>Collapse</VButton>
        </>
      )}
    </>
  )
}
```

## Fields and permissions

- `contactId` and `name` must be nonblank strings. `contactId` identifies the record but does not appear in host attributes or display text. Optional `id`, `className` and `style` apply to the root.
- `avatar` is an image URL. Omit it to show the first character of the name. `description`, `statusLabel` and `error` are display strings. Pass only data the viewer may see, including avatar URLs and error messages. The card does not redact data.
- Omitting `onDetail` hides the button. `detailText` defaults to 详情 (Details). Tapping the button only calls `onDetail(contactId)`; it never changes selection or opens details itself. Taps inside the card do not bubble to its parent.
- `selected` displays 已展开 (Expanded). `selected`, `busy` and `disabled` each block detail requests. `error` only displays feedback. Check the record and permission on receipt and again after asynchronous reads before showing details. See the [folder collaborators walkthrough](/en/guide/installation#weapp-react-people).
