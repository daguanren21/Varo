# Highlight

`VHighlight` is available only for WeChat mini programs (`weapp-react`). It marks keywords in plain text, preserving the original spelling, case, whitespace and punctuation. It never interprets HTML.

## Setup

Enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react). Choose one installation method:

- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react highlight` and install the dependencies the CLI reports. Import the component and types by name from `src/components/ui/highlight`. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. Do not also load the package stylesheet.
- **npm**: run `pnpm add @varo-ui/react` and add `@import '@varo-ui/react/style.css';` to `src/app.css`. Use named imports from `@varo-ui/react`.

The component uses only the built-in `Text` host and needs no host plugin. Its deepest path is `Text` (0) → `Text` (1) → `#text` (2), counting from its root. The default [template depth](/en/guide/installation#weapp-react-depth) of 4 leaves room for two enclosing host nodes.

## Literal matching and case

```tsx
import { VHighlight } from '@varo-ui/react'
import { View } from '@weapp-vite/react'

const text = 'C++ / c++ / C+'
const keywords = ['C+', 'C++'] as const

export function HighlightDemo() {
  return (
    <>
      <View><VHighlight text={text} keywords={keywords} /></View>
      <View><VHighlight text={text} keywords={keywords} caseSensitive /></View>
    </>
  )
}
```

Each `+` matches a literal plus sign. The first row highlights `C++`, `c++` and `C+`. The case-sensitive second row skips `c++`. Both rows mark the entire first `C++` even though `C+` comes first in the keyword list.

## API

Only `text` is required in `VHighlightProps`:

- `text: string` supplies the original text. `keywords` accepts a `string` or `readonly string[]`. If you omit it or nothing matches, the text appears unchanged.
- `caseSensitive?: boolean` defaults to `false`, using JavaScript's Unicode simple case folding. Set it to `true` to match case exactly.
- `id` (`string`), `className` (`ClassValue`) and `style` (`MiniProgramHostProps['style']`) apply to the `.varo-highlight` root.
- `highlightClassName` (`ClassValue`) and `highlightStyle` (`MiniProgramHostProps['style']`) apply to each match's nested `Text` node, `.varo-highlight__mark`.

Keywords are literal strings, not regular expressions. Empty and whitespace-only keywords are ignored. Other keywords retain leading and trailing whitespace. The earliest match wins; at the same starting position, the longest match wins. Matching resumes at the end of each match to mark all non-overlapping occurrences. Keyword order and duplicates make no difference.

For [search suggestions](/en/components/search-suggestions), pass `highlight` to mark candidate labels and descriptions without changing the submitted value.
