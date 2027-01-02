# Drag

`VDrag` is for WeChat `weapp-react` only. Enable dynamic rendering, load the global styles and register [varoReactHosts()](/en/guide/installation#weapp-react-hosts) once as described in [React setup](/en/guide/installation#weapp-react). For editable source run `varo add --target weapp-react drag` and import from `src/components/ui/drag`. npm example:

```tsx
import { VDrag } from '@varo-ui/react'
import { View } from '@weapp-vite/react'
import { useState } from 'react'

export function Dock() {
  const [position, move] = useState({ x: 0, y: 16 })
  return (
    <View style={{ position: 'relative', width: '240px', height: '120px' }}>
      <VDrag
        bounds={{ left: 0, top: 0, right: 180, bottom: 76 }}
        style={{ width: '60px', height: '44px' }}
        position={position}
        onPositionChange={move}
        snap="x"
        onClick={() => move({ ...position, x: position.x ? 0 : 180 })}
      >
        Swap
      </VDrag>
    </View>
  )
}
```

- `bounds` limits the **top-left corner** relative to the positioned parent, in px, inclusive. Subtract the 60 × 44 handle from the 240 × 120 container in this example. The component does not measure its content. Coordinates must be finite and bounds ordered.
- Use controlled `position` or uncontrolled `defaultPosition`, both `{ x, y }`. Movement starts at the upper left by default. Out-of-range values display at the boundary. Dragging previews a position. Only a changed release calls `onPositionChange(next)`. The handle returns to the controlled position if the parent declines the change.
- `axis` accepts `both` (default), `x` or `y`. `snap` accepts `false` (default) or the same axes. On release, unlocked axes selected for snapping use the nearest edge, preferring the higher coordinate on a tie.
- The entire content is the handle and intercepts touch scrolling. Moving the first finger by 4 px or more suppresses that gesture's `onClick`. Cancellation, disabling or external position changes discard the preview. `disabled` blocks dragging and taps. Provide a tap alternative with `onClick`, not a nested button.
- `id`, `className` and `style` apply to the handle. Preserve positioning and `transform`. For a viewport action see [FloatingBubble](/en/components/floating-bubble).
