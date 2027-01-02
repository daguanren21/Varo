# TextEllipsis

`VTextEllipsis` is available only on WeChat `weapp-react`. Follow the [setup guide](/en/guide/installation#weapp-react) to enable dynamic rendering and load global styles. No extended host plugin is required.

```bash
pnpm dlx @varo-ui/cli add --target weapp-react text-ellipsis
```

For source installation, import from `src/components/ui/text-ellipsis`. The example uses the npm package.

## Controlled expansion

```tsx
import { VTextEllipsis } from '@varo-ui/react'
import { useState } from 'react'

export function Route() {
  const [expanded, setExpanded] = useState(false)
  return (
    <VTextEllipsis
      rows={1}
      text="Start at the south gate. Walk east past the reeds and take a break at the bird hide. Follow the boardwalk to the visitor center, then return through the woods."
      expanded={expanded}
      onExpandedChange={setExpanded}
      expandText="Show route"
      collapseText="Collapse route"
    />
  )
}
```

## API

- `text: string` is required. The host always receives the full string, including line breaks. Nothing is sliced by UTF-16 length. When collapsed, `-webkit-line-clamp` limits it to `rows` lines (default `2`, a positive safe integer). WeChat determines wrapping and ellipsis rendering. A renderer without clamp support may show the full text.
- `expanded` controls the state. The button requests a change through `onExpandedChange(next)`. Omit `expanded` for internal state initialized by `defaultExpanded` (default `false`). Parent updates do not emit changes.
- `expandable` defaults to `true`. The component does not measure overflow: every nonblank string gets a separate native button, even for short text. Set `false` to hide it when unnecessary. `disabled` blocks the button, not parent updates.
- `expandText` and `collapseText` give the button visible action names. They default to the configured `messages.expand` and `messages.collapse`. The button sits outside the clamped region and remains available after expansion.
- `id`, `className` and `style` apply to `.varo-text-ellipsis`. Give the text container a bounded width.
