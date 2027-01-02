# ImagePicker

`VImagePicker` selects temporary images from the album, camera or a WeChat conversation on `weapp-react`. Tap a thumbnail to open the [full-screen preview](/en/components/image-preview). It does not upload, persist or delete files from the device. Use [VUploader](/en/components/uploader) for PDFs and other attachments.

## Setup

Follow [WeChat React setup](/en/guide/installation#weapp-react), register [varoReactHosts()](/en/guide/installation#weapp-react-hosts) and load all installed global styles. Place the picker at page root to avoid clipping the preview or exceeding dynamic template depth. To install editable source:

```sh
pnpm dlx @varo-ui/cli add --target weapp-react image-picker
```

For local source, import from `src/components/ui/image-picker`. With the npm package:

```tsx
import type { ImagePickerItem } from '@varo-ui/react'
import { VImagePicker } from '@varo-ui/react'
import { useState } from 'react'

export function TripPhotos() {
  const [photos, setPhotos] = useState<ImagePickerItem[]>([])
  return <VImagePicker value={photos} onChange={setPhotos} maxCount={3} />
}
```

## Sources and limits

Only tapping Add invokes WeChat. The picker never falls back to another source. The application owns privacy disclosures, permissions and further handling of temporary files.

| `source`          | WeChat API                                     | Per request |
| ----------------- | ---------------------------------------------- | ----------- |
| `media` (default) | `wx.chooseMedia`, album or camera, images only | 9           |
| `album`           | `wx.chooseMedia`, album only                   | 9           |
| `camera`          | `wx.chooseMedia`, camera only                  | 1           |
| `message`         | `wx.chooseMessageFile`, chat images only       | 100         |

`maxCount` is the total limit, default 9. Use a non-negative integer or `Infinity`. The Add button disappears at capacity. Lowering the limit preserves existing items. Each request is capped at the remaining slots. `multiple={false}` adds one image per request without replacing earlier selections.

## List and events

- `ImagePickerItem` is `{ src: string, alt?: string, caption?: string, id?: string, size?: number }`. Sources must be non-empty; explicit IDs must be non-empty and unique. `size` is in bytes. Chat images use the file name as `alt`.
- With `value`, the parent receives the full proposed list through `onChange(items)` and decides whether to update it. Omit `value` for local state initialized by `defaultValue`. Removal first calls `onDelete(item, index)` with a zero-based index. `deletable={false}` hides removal. `readOnly` permits only preview; `disabled` blocks all interaction.
- Replace the native chooser with `chooseImages({ count, source })` returning `Promise<readonly ImagePickerItem[] | null>`. Only the first `count` items are accepted. Cancellation, `null` or an empty array calls `onCancel()`. Permission denial, unavailable APIs and selection failures call `onError(error)`. Existing items stay intact; tap Add to retry.
- Edits are locked while choosing. Replacing the `value` array invalidates a pending selection and closes a preview. Changing source or selection policy, disabling, switching to read-only or unmounting also discards late selections. Keep array and custom chooser references stable while waiting.
- Customize labels with `addText`, `pendingText`, `deleteText` and `errorText`. `id`, `className` and `style` apply to the thumbnail grid.

Open Itinerary → Folder → Photos in the playground. In web preview the WeChat conversation option opens a local browser file input, not a chat history. Verify album, camera, privacy prompts and temporary path lifetimes on a real WeChat device.
