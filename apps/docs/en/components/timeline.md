# Timeline

`VTimeline` is available only for WeChat mini programs (`weapp-react`). It displays records in the order supplied. Use [Result](/en/components/result) for a single outcome or the [Status Timeline Block](/en/blocks/application-blocks#status-timeline) for per-entry detail and retry permissions.

## Setup

Enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react). At the page root the timeline fits the default template depth of 4, including raw text (`#text`), without a host plugin.

- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react timeline button` and install the dependencies reported by the CLI. Import the timeline and types by name from `src/components/ui/timeline`. The example uses `VButton` from `src/components/ui/button`; omit `button` for a display-only timeline. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. Do not also load the package stylesheet.
- **npm**: run `pnpm add @varo-ui/react` and add `@import '@varo-ui/react/style.css';` to `src/app.css`. Use named imports from `@varo-ui/react`.

Save the example as `src/pages/timeline/view.tsx` and register `Page(createReactPage(TimelineDemo))` as described in [page entry](/en/guide/installation#weapp-react-page). Source projects also need `utils/react-page`.

Tap the first row's summary to show its ID in the heading. Then tap **Show calculation** in the same row. Only the calculation appears in the heading; the button does not select the summary.

```tsx
import type { TimelineItem } from '@varo-ui/react'
import { VButton, VTimeline } from '@varo-ui/react'
import { useState } from 'react'

type Step = TimelineItem & { formula: string }
const items: readonly Step[] = [
  { id: 'items', title: 'Subtotal', status: 'complete', statusLabel: 'Checked', detail: 'Travel cup\nFolding umbrella', formula: '12 + 8 = 20' },
  { id: 'total', title: 'Add shipping', status: 'active', statusLabel: 'For review', formula: '20 + 3 = 23' },
]

export function TimelineDemo() {
  const [title, setTitle] = useState('Estimate (CNY)')
  return (
    <VTimeline
      items={items}
      title={title}
      onSelect={id => setTitle(`Selected: ${id}`)}
      renderAction={item => (
        <VButton disabled={item.busy || item.disabled} onClick={() => setTitle(item.formula)}>
          Show calculation
        </VButton>
      )}
    />
  )
}
```

## Records and interactions

- `VTimelineProps<T extends TimelineItem = TimelineItem>` requires `items: readonly T[]`. Each `TimelineItem` needs a stable, unique string `id` and a string `title`. Blank or duplicate IDs, blank titles and unknown statuses throw.
- `status` accepts `TimelineStatus`: `'pending'` (default), `'active'`, `'complete'` or `'error'`. A status is visible as text even without `statusLabel`. `timeLabel` and `detail` are optional strings. Text wraps and preserves line breaks. The component does not sort, generate dates or infer progress.
- `title` sets the timeline heading and `emptyText` sets the empty-list message. `error` keeps existing records and available actions; it is not a lock. `id`, `className` and `style` apply to the `.varo-timeline` root. Item IDs are not host IDs.
- A row summary is selectable only with `onSelect(id)`, which receives the record ID, not the index. Summary taps do not bubble. `loading` or global `disabled` blocks all summary selections. An item's `busy` or `disabled` blocks only that item. Old taps are not replayed after replacement, withdrawal of selection permission or a lock, even if selection becomes available again.
- `renderAction(item, index)` receives the original `T` and its zero-based index. Its `ReactNode` renders beside the summary. The application owns permissions, disabling and stale tap checks for custom actions, including while loading or globally disabled. Return a text-only `VButton` directly to fit the default depth. Use a fragment for sibling buttons. Outer containers and extra hosts in the slot count toward the [template depth](/en/guide/installation#weapp-react-depth).

In the [local example](/en/guide/installation#weapp-react-outcomes), confirm a local estimate and tap 查看试算过程. The timeline does not fetch or retry automatically. The example does not place an order or take payment.
