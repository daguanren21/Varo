# SearchSuggestions

`VSearchSuggestions` is available only for WeChat mini programs (`weapp-react`). The application supplies suggestions and history and decides whether a selection fills the [search bar](/en/components/searchbar#weapp-react), submits a search or records a term.

## Setup

Enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react). At the page root the panel fits the default template depth of 4, including text. Neither the panel nor `useSearchHistory` requires a host plugin.

- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react search-suggestions` and install the dependencies the CLI reports. Import the component, Hook and types by name from `src/components/ui/search-suggestions`. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. Do not also load the package stylesheet.
- **npm**: run `pnpm add @varo-ui/react` and add `@import '@varo-ui/react/style.css';` to `src/app.css`. Use named imports from `@varo-ui/react`.

Tap the highlighted **pack** in **Lightweight pack** to select **Pack**, then tap **Travel cup**. Select **Pack** from history to move it back to the top. Removing a history entry leaves the current selection unchanged.

```tsx
import type { SearchSuggestion } from '@varo-ui/react'
import { useSearchHistory, VSearchSuggestions } from '@varo-ui/react'
import { useState } from 'react'

const items: readonly SearchSuggestion[] = [
  { value: 'Pack', label: 'Lightweight pack', description: '12 L with rain cover' },
  { value: 'Travel cup' },
]

export function SearchSuggestionsDemo() {
  const [query, setQuery] = useState('')
  const history = useSearchHistory(3)
  return (
    <VSearchSuggestions
      title={query ? `Selected: ${query}` : 'Suggestions'}
      highlight="Pack"
      historyTitle="Recent searches"
      items={items}
      history={history.items}
      onSelect={(value) => {
        setQuery(value)
        history.record(value)
      }}
      onRemove={history.remove}
      onClear={history.clear}
    />
  )
}
```

## Panel API

All `VSearchSuggestionsProps` are optional:

- `items` accepts `readonly SearchSuggestion[]`. Each item has `{ value: string, label?: string, description?: string, disabled?: boolean }`. Omit `label` to display `value`. `history` accepts `readonly string[]`. Within each list, values must be nonblank and unique after trimming and ignoring case. A term can appear in both lists.
- `highlight?: string` marks one literal keyword in displayed suggestion labels and descriptions using [Highlight](/en/components/highlight)'s default case-insensitive matching. History stays unmarked. Tapping a match in a selectable item calls `onSelect` once with the original `value`. The CLI installs `highlight` with `search-suggestions`.
- `onSelect(value, source)` receives the original string, including surrounding whitespace, not its label. `SearchSuggestionSource` is `'suggestion'` or `'history'`. Without `onSelect`, both lists display static text. An item's `disabled` flag prevents selection of that item only.
- With history present, `onRemove(term)` receives the original history term and `onClear()` requests clearing history. `onClose()` requests closing the panel. Actions without callbacks are hidden. Taps on actions do not bubble.
- `loading` takes precedence, hiding errors and retry. Otherwise `error` shows a message with a retry action only if `onRetry()` is supplied. Both states hide suggestions but leave history usable. With neither state active, an empty suggestion list shows `emptyText`. Panel-level `disabled` blocks all actions.
- `title` and `historyTitle` set the headings for suggestions and history. `id`, `className` and `style` apply to the `.varo-search-suggestions` root.

## useSearchHistory

`useSearchHistory(limit = 5)` returns `SearchHistory`. The limit must be a positive safe integer. Lowering it drops older entries. Increasing it later does not restore them.

- `items` is a `readonly string[]`, most recent first.
- `record(term)` trims the ends, ignores blank terms and deduplicates case-insensitively, preserving the latest spelling and internal whitespace. `remove(term)` uses the same matching rules. `clear()` removes all entries.

Only explicit calls to `record` add terms. History lives in memory for one Hook instance and is lost on unmount. Neither the panel nor the Hook makes network requests or accesses local storage. To keep terms across sessions, opt in by implementing storage in your application. For product search, see [Retail Home](/en/components/product-card#retail-home).
