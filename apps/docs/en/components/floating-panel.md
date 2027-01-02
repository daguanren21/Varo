# FloatingPanel

`VFloatingPanel` is for WeChat `weapp-react` only. Complete [React setup](/en/guide/installation#weapp-react), load all installed global styles and register [varoReactHosts()](/en/guide/installation#weapp-react-hosts) once. For editable source run `varo add --target weapp-react floating-panel` and import from `src/components/ui/floating-panel`. npm example:

```tsx
import { VButton, VFloatingPanel } from '@varo-ui/react'
import { useState } from 'react'

export function Locations() {
  const [height, setHeight] = useState(104)
  return (
    <VFloatingPanel detents={[104, 216]} height={height} onHeightChange={setHeight}>
      {['East gate', 'West gate', 'Reception'].map(name => (
        <VButton key={name} block onClick={() => setHeight(104)}>{name}</VButton>
      ))}
    </VFloatingPanel>
  )
}
```

- `detents` defaults to `[96, 240, 420]`. Supply at least two strictly increasing finite heights in px, each at least 44 px. Heights include the 44 px handle but exclude bottom safe-area padding. Pick stops that fit the available screen space; visual height is capped at the viewport.
- Use controlled `height` or uncontrolled `defaultHeight` (lowest stop by default). The nearest stop wins, with ties going to the lower one. Only the top handle previews movement. Releasing at a different stop calls `onHeightChange(height)`. Cancellation, changed detents or disabling discard the preview.
- Tap the handle for the next stop, wrapping from highest to lowest. `handleText` overrides the expand/collapse label. `disabled` locks only the handle. Content remains interactive in its own vertical scroll area.
- `id`, `className` and `style` apply to the panel root. Mount near the page root and preserve `height`. This non-modal panel has no backdrop and leaves the rest of the page interactive. Unmount it to dismiss.
