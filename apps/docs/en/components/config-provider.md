# ConfigProvider

`VConfigProvider` targets React on WeChat. Load global styles as described in [setup](/en/guide/installation#weapp-react). For editable source run `varo add --target weapp-react config-provider empty pagination`. Import the provider and Hook from `src/components/ui/config-provider` and controls from their local files. Do not mix npm and local contexts.

```tsx
import { VConfigProvider, VEmpty, VPagination } from '@varo-ui/react'

export function Orders() {
  return (
    <VConfigProvider
      locale="en-US"
      size="lg"
      messages={{ empty: 'No orders' }}
      defaults={{ pagination: { mode: 'simple' } }}
    >
      <VEmpty />
      <VPagination pageCount={3} />
    </VConfigProvider>
  )
}
```

## Precedence

- `locale` accepts `zh-CN` (default) or `en-US`. The built-in packs are `zhCN` and `enUS`. `messages` accepts partial `VaroMessages`; `weekdays` requires seven entries starting on Sunday. Nested scopes inherit overrides for the same language. Changing languages starts from that language's built-in pack. Business content and explicit labels are not translated.
- `size` is `sm`, `md` or `lg`. Explicit control props override `defaults`, followed by the global size and the control's original defaults. Set `button.shape`, `button.size`, `button.variant`, `button.loadingText`, `input.size`, `input.clearable`, `empty.size`, `empty.description` or `pagination.mode` under `defaults`. Nested defaults merge per component.
- `reducedMotion` applies to consumers such as [Transition](/en/components/transition). `useVaroConfig()` returns the resolved configuration for this subtree. Other pages and siblings are independent.
- Pass `theme` with optional `variables` as described under [ThemeProvider](/en/guide/theme#weapp-react). Adding or removing a theme preserves the same native `view` and child state. Existing `VThemeProvider` instances accept a `config` object such as `{ locale: 'en-US' }`.

Try 管理 → 窗口与交互 → 组件体验 → 语言与外观. Language and size changes retain the current page.
