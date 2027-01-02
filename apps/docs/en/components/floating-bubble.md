# FloatingBubble

`VFloatingBubble` is for WeChat `weapp-react` only. Complete [React setup](/en/guide/installation#weapp-react), load all installed global styles and register [varoReactHosts()](/en/guide/installation#weapp-react-hosts) once. For editable source run `varo add --target weapp-react floating-bubble` and import from `src/components/ui/floating-bubble`.

## Tap and drag

This npm example uses the window reported by [`createReactPage`](/en/guide/installation#weapp-react-page). Mount near the page root, outside transformed ancestors.

```tsx
import { VFloatingBubble } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

export function Help() {
  const [open, setOpen] = useState(false)
  return (
    <>
      {open && <Text>Drag the help action and release to dock.</Text>}
      <VFloatingBubble onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Help'}</VFloatingBubble>
    </>
  )
}
```

- The 52 px bubble starts at the bottom right. Automatic bounds leave 12 px on the sides and top and 72 px below. They take effect once the visible page reports window metrics. For custom toolbars or safe areas set `bounds` to `{ left, top, right, bottom }` in viewport px for the bubble's top-left corner. Explicit bounds require no page window subscription.
- Defaults are `axis="both"` and `snap="x"` for left/right docking on release. Set `snap={false}` for free placement. `position`, `defaultPosition`, `onPositionChange`, `disabled`, `onClick`, `id`, `className` and `style` follow [Drag](/en/components/drag). Dragging does not trigger a tap.
- Use a short label or icon for `children`. The default is the configured “more” label. The page owns actions and overlays.
