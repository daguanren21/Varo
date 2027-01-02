# Theme

Varo manages themes in `@varo-ui/theme`; wrapper components use visual tokens.

Registry styles live in `registry/themes/**/*`, with dependencies declared in component manifests. `themes/base` contains only tokens and foundation rules; component CSS installs with dependencies, and Agent units also require optional `themes/agent`. H5 source imports CSS automatically. Native projects must load all `src/styles/*.css` globally in `app.vue`, with `varo.css` first, never in component-local WXSS. See [Wevu Registry](/en/guide/shadcn-mode). Native npm projects globally load the complete `@varo-ui/weapp/style.css`.

## H5

Install `vue` in the H5 app when using the package root. Vue is an optional peer; mini programs using `@varo-ui/theme/weapp` do not need it.

```ts
import { createTheme, VaroConfigProvider } from '@varo-ui/theme'
import { createApp, shallowRef } from 'vue'

const activeTheme = shallowRef(createTheme({
  primary: '#07c160',
  success: '#13b248',
  warning: '#fa9200',
  error: '#eb3437',
  neutral: '#303133'
}))

createApp(App).use(VaroConfigProvider, { theme: activeTheme }).mount('#app')
```

Replacing `activeTheme.value` updates the application-level CSS variables. The provider restores the variables it owns when the app unmounts. Use `VaroThemeProvider` when multiple theme scopes share one document:

```vue
<script setup lang="ts">
import { VaroThemeProvider } from '@varo-ui/theme'
</script>

<template>
  <VaroThemeProvider :theme="activeTheme">
    <RouterView />
  </VaroThemeProvider>
</template>
```

Theme seeds use `#RGB` or `#RRGGBB` so Varo can derive contrast-safe foregrounds. When `VButton color` uses a CSS variable, named color, or `rgb()`, also provide `foreground-color`.

Solid buttons use separate fill and foreground pairs for rest and interaction states. When overriding a fill directly in a stylesheet, override its foreground too, such as `--varo-ui-primary` and `--varo-ui-primary-foreground`.

## Weapp build-time theme

For a fixed app-wide brand theme, the Vite integration appends all `page { --varo-ui-* }` variables to the configured app stylesheet.

```ts
import { resolve } from 'node:path'
import { createVaroWeappThemePlugin } from '@varo-ui/theme/weapp-vite'
import { defineConfig } from 'weapp-vite/config'
import { theme } from './src/theme'

export default defineConfig({
  plugins: [
    createVaroWeappThemePlugin({
      appStyle: resolve(import.meta.dirname, 'src/app.scss'),
      theme
    })
  ]
})
```

## Weapp runtime switching

Install the editable target component:

```bash
pnpm dlx @varo-ui/cli add --target weapp components/theme-provider
```

A mini program App has no rendered DOM root. Bind runtime variables at each page root, normally through a shared page shell:

```vue
<script setup lang="ts">
import { createTheme } from '@varo-ui/theme/weapp'
import { shallowRef } from 'wevu'
import VThemeProvider from '@/components/ui/v-theme-provider.vue'

const activeTheme = shallowRef(createTheme({
  primary: '#07c160',
  success: '#13b248',
  warning: '#fa9200',
  error: '#eb3437',
  neutral: '#303133',
  info: '#73767a'
}))
</script>

<template>
  <VThemeProvider :theme="activeTheme">
    <view>Page content</view>
  </VThemeProvider>
</template>
```

Replacing `activeTheme.value` recalculates inline CSS variables; Varo components in the provider's subtree inherit the update.

## React on WeChat {#weapp-react}

An existing `VThemeProvider` accepts a `config` object such as `{ locale: 'en-US', size: 'lg' }`. For messages, size or reduced motion only, use [VConfigProvider](/en/components/config-provider) without a theme.

Load global styles as described in [React on WeChat](/en/guide/installation#weapp-react). For editable source, run `varo add --target weapp-react theme-provider` and import from `src/components/ui/theme-provider`. With npm:

```tsx
import { createTheme, VButton, VThemeProvider } from '@varo-ui/react'
import { useState } from 'react'

const day = createTheme({
  primary: '#07c160',
  success: '#13b248',
  warning: '#fa9200',
  error: '#eb3437',
  neutral: '#303133'
})
const night = createTheme({ ...day.seed, mode: 'dark' })

export function ReadingPanel() {
  const [dark, setDark] = useState(false)
  return (
    <VThemeProvider theme={dark ? night : day} variables={{ '--varo-ui-button-radius': '20rpx' }}>
      <VButton onClick={() => setDark(!dark)}>{dark ? 'Day mode' : 'Night mode'}</VButton>
    </VThemeProvider>
  )
}
```

`VThemeProvider` uses one native `view` and scopes tokens to its descendants. Replace `theme` or `variables` to update them. Removing an override restores the theme value. `variables` takes CSS custom property names and single CSS values, not declaration lists or URLs. Explicit `style` applies last. No host extension is required.

### Follow the WeChat color scheme {#weapp-react-scheme}

Set `"darkmode": true` in `app.json` and call `useColorScheme()` inside a `createReactPage` tree. Import from `@varo-ui/react/page` or the local `src/lib/varo-react-page` installed by `utils/react-page`. Reuse `day` and `night` from the example above:

```tsx
import type { ColorSchemePreference } from '@varo-ui/react/page'
import { VConfigProvider } from '@varo-ui/react'
import { useColorScheme } from '@varo-ui/react/page'
import { Text } from '@weapp-vite/react'

export function ThemeSample({ preference }: { preference: ColorSchemePreference }) {
  const mode = useColorScheme(preference)
  return (
    <VConfigProvider theme={mode === 'dark' ? night : day}>
      <Text>{mode ?? 'No system theme yet'}</Text>
    </VConfigProvider>
  )
}
```

`system` is the default. A visible page reads `wx.getAppBaseInfo().theme` and shares one removable `wx.onThemeChange` listener. It unsubscribes on hide, unload or last subscriber removal, then reads again on show. The hook returns `null` while hidden or without a valid report; this example chooses light as its fallback. `light` and `dark` return the fixed preference without accessing the device. The app owns persistence. For custom components that only need colors, use [StyleX media queries](/en/guide/shadcn-mode#brand-scheme) directly.

## Dark mode

`mode: 'dark'` generates the dark text, border, fill, and background scales while preserving WeChat Green and semantic colors:

```ts
const darkTheme = createTheme({
  primary: '#07c160',
  success: '#13b248',
  warning: '#fa9200',
  error: '#eb3437',
  neutral: '#303133',
  info: '#73767a',
  mode: 'dark'
})
```

## Principles

- Maintain separate layers for palette, semantic, and component tokens
- Use tokens in wrappers instead of hard-coding brand styles
- Share the same variables between H5 and Weapp, with separate integration for each target
