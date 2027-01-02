# ShareSheet

For `weapp-react` on WeChat. Run `varo add --target weapp-react share-sheet button utils/react-page` for editable source and import the sheet from `src/components/ui/share-sheet`. Load styles as described in [setup](/en/guide/installation#weapp-react). Register [varoReactHosts()](/en/guide/installation#weapp-react-hosts) once for options with `openType: 'share'`. The default depth is sufficient at the page root.

```tsx
import { VButton, VShareSheet } from '@varo-ui/react'
import { useState } from 'react'

export function TravelGuide() {
  const [visible, setVisible] = useState(false)
  const [preview, setPreview] = useState(false)
  return (
    <>
      <VButton onClick={() => setVisible(true)}>Share</VButton>
      {preview && 'Sharing: Travel guide'}
      <VShareSheet
        visible={visible}
        onVisibleChange={setVisible}
        options={[{ id: 'preview', label: 'Preview' }, { id: 'friend', label: 'Send to a friend', openType: 'share' }]}
        onSelect={id => setPreview(id === 'preview')}
      />
    </>
  )
}
```

Provide a public title and path at the page entry:

```ts
import { createReactPage } from '@varo-ui/react/page'
import { TravelGuide } from './view'

Page({
  ...createReactPage(TravelGuide),
  onShareAppMessage() { return { title: 'Travel guide', path: '/pages/index/index' } },
})
```

- Each item in required `options` takes a unique nonblank `id` and a nonblank `label`. Optional properties: `icon`, `disabled`, `openType: 'share'`. Only enabled native share options carry `open-type="share"`. Ordinary items call `onSelect(id)` and are disabled without a callback. `disabled` locks all choices but leaves cancellation available.
- Control `visible` or initialize `defaultVisible`. Set `title`, `description` and `cancelText` as needed. Selection and the overlay request dismissal by default. Configure `closeOnSelect` and `closeOnClickOverlay` separately. `onClose(reason)` reports `select`, `cancel` or `overlay`.
- `onSelect` reports a tap, not successful delivery. Never embed private lists, credentials or local paths in share data. Confirm actual delivery in the WeChat client.
