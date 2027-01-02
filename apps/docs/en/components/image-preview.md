# ImagePreview

`VImagePreview` is a full-screen gallery inside a WeChat `weapp-react` page. It combines native `swiper` and `image` hosts with pinch zoom, captions, navigation buttons and per-image retry. It does not open the `wx.previewImage` system viewer or provide its menu.

## Setup

Follow [React setup](/en/guide/installation#weapp-react), register [varoReactHosts()](/en/guide/installation#weapp-react-hosts) and load all installed global styles. To install editable source:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react image-preview
```

For local source, import from `src/components/ui/image-preview` and `src/components/ui/image`. This npm example uses two images in the app. Keep the preview at page root alongside the thumbnails to avoid clipping and excessive template depth.

```tsx
import { VImage, VImagePreview } from '@varo-ui/react'
import { useState } from 'react'

const images = [
  { id: 'lake', src: '/assets/lake.jpg', alt: 'Lake', caption: 'West Lake at dawn' },
  { id: 'bridge', src: '/assets/bridge.jpg', alt: 'Stone bridge' },
]

export function Album() {
  const [index, setIndex] = useState<number | null>(null)
  return (
    <>
      {images.map(({ id, src, alt }, i) => (
        <VImage key={id} src={src} alt={alt} width={96} height={96} fit="cover" onClick={() => setIndex(i)} />
      ))}
      <VImagePreview
        zoomable
        images={images}
        visible={index !== null}
        current={index ?? 0}
        onChange={setIndex}
        onClose={() => setIndex(null)}
        closeText="Close"
        prevText="Previous"
        nextText="Next"
      />
    </>
  )
}
```

## Image zoom

Set `zoomable` to enable pinch, double tap and zoom buttons with a percentage readout. It defaults to off. Zoom is centered and bounded between 1 and `maxZoom` (default 4, a finite number of at least 1). Double tap toggles between original size and 2×, subject to the limit. When `closeOnClickImage` is set, immediate single-tap dismissal takes precedence over double tap. Customize the buttons with `zoomInText` and `zoomOutText`.

The gallery declines swipe navigation during a pinch and while enlarged. Navigation buttons still work. At 100%, start a new one-finger swipe to turn the page. `onZoomChange(zoom, index)` reports user changes only. Closing, changing images, replacing the current source or changing the zoom limit silently resets zoom. Check two-finger gestures alongside the native swiper on a phone. Image panning is not provided.

## State and events

- `images` accepts a read-only array of non-empty paths or `{ src, id?, alt?, caption? }` items. `caption` falls back to `alt`. Use stable unique IDs when reordering or replacing items, and replace the array on updates. Without IDs, position identifies each item.
- Control `visible` or set `defaultVisible` for initial visibility. A hidden or empty gallery mounts no hosts. A close request calls `onVisibleChange(false)` then `onClose(index)`; the parent decides whether to close a controlled gallery.
- `current` is the controlled, zero-based index. Otherwise each opening starts at `defaultCurrent` (default 0). Integers outside the range are clamped. Shrinking the list does not emit `onChange`. Swipes and buttons request changes via `onChange(index, source)`, using `touch` and `api` respectively.
- `loop` defaults to off. A single image has no navigation buttons. `duration` controls the native transition in ms; use `0` for immediate changes. `showIndex={false}` hides the counter. `closeOnClickImage` defaults to `false`; enable it to close by tapping the current image.
- Only the current and adjacent images mount. `onLoad(index, event)` and `onError(index, event)` receive the corresponding index and WeChat event. Retry reloads only the failed image. Items mount again when they re-enter the preload range.
- Customize `ariaLabel`, `closeText`, `prevText`, `nextText`, `loadingText` and `retryText`. `id`, `className`, `style` and `zIndex` apply to the full-screen layer.

In “杭州漫步”, tap the illustration or “查看大图”. Browsing leaves the route selection untouched. The example removes native map and textarea hosts while viewing images and restores them on close. Check swipe behavior, touch isolation and native component stacking on a phone.
