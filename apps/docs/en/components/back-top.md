# BackTop

`VBackTop` is available only on WeChat `weapp-react`. Load global styles as described in [React setup](/en/guide/installation#weapp-react). No extended host plugin is required. For editable source, `varo add --target weapp-react back-top` also installs the page adapter, icon and styles. Import from `src/components/ui/back-top` and `src/lib/varo-react-page`; do not mix the local component with the npm page adapter.

## Page scrolling

This npm example places the button next to a long list. Enable the [page subscription](/en/guide/installation#weapp-react-page) with `pageScroll: true` and leave `onPageScroll` to the adapter.

```tsx
import { VBackTop } from '@varo-ui/react'
import { createReactPage } from '@varo-ui/react/page'
import { View } from '@weapp-vite/react'

function Checklist() {
  return (
    <>
      {Array.from({ length: 36 }, (_, index) => (
        <View key={index} style={{ padding: '16px' }}>
          Item
          {index + 1}
        </View>
      ))}
      <VBackTop bottom={72}>Back to top</VBackTop>
    </>
  )
}

Page(createReactPage(Checklist, { pageScroll: true }))
```

- The button appears at or above `threshold` (default 200 px), but never at the top. Set it to `0` to show the button as soon as the page moves. Supply a finite non-negative threshold.
- Tapping calls `wx.pageScrollTo`. `duration` defaults to 300 ms; use `0` for an immediate jump. `disabled` blocks the action. `onClick(event)` reports the tap, not completion. `onError(error)` receives page scroll failures.
- `right` and `bottom` default to 16 px plus the corresponding safe-area inset. Use a number or CSS length. `zIndex` defaults to 30. `id`, `className` and `style` apply to the button. Pass `children` to replace the icon and default Chinese label.
- For a custom floating control, call `usePageScrollThreshold(200)` inside the page. Scrolling only triggers a render when the boolean changes. It returns `false` while hidden and restores the page instance's previous position on return. Page mode and this hook throw without `pageScroll` enabled.

## Independent scroll container

Scrolling a container does not trigger `onPageScroll`. Pass both its current `scrollTop` and an `onScrollToTop(duration)` callback that scrolls the container. This mode needs no page adapter and never scrolls the page. Continue supplying the actual offset as it changes; the button will not assume the scroll succeeded.

```tsx
import { VBackTop } from '@varo-ui/react'

export function ListBackTop({ top, reset }: { top: number, reset: (ms: number) => void }) {
  return <VBackTop scrollTop={top} onScrollToTop={reset} duration={0}>Back to first item</VBackTop>
}
```
