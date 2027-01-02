# Build your own library with the Registry

**Start with the CLI when you want to own the design and source.** Copy editable files into your app, as with shadcn. Choose your own names, APIs, tokens and release cycle. `@varo-ui/headless` supplies behavior without a required skin. If you prefer ready-made controls without maintaining a library, choose a [styled package](/en/guide/installation): `@varo-ui/h5` for Vue 3 H5, `@varo-ui/weapp` for Wevu, or `@varo-ui/react` for React on WeChat.

## Start with one branded component {#ui-kit}

Choose one command in an existing project. `templates/ui-kit` does not depend on a styled package or replace your project configuration. Install the `Dependencies` and `Dev dependencies` reported by the CLI. Include items sharing files in a single `add` command.

```bash
# React on WeChat: functions and Hooks with dynamic templates
pnpm dlx @varo-ui/cli add --target weapp-react templates/ui-kit utils/react-page

# Vue SFC syntax on WeChat: Wevu runtime, no Vue DOM
pnpm dlx @varo-ui/cli add --target weapp templates/ui-kit

# Vue 3 in the browser
pnpm dlx @varo-ui/cli add --target h5 templates/ui-kit
```

- Edit the `day` and `night` palettes in `src/components/ui/brand.styles.ts`. Pair the `primary` and `quiet` fills with `onPrimary` and `onQuiet` text colors. Compile with [weapp-stylex](https://stylex.weapp.dev/styles/). Keep `stylex.create` maps out of page data.
- Use Tailwind for layout, spacing and sizing in `brand-button.tsx` or `v-brand-button.vue`. The `cn` helper merges `className` last, so `px-6` replaces the default `px-4`. Avoid assigning the same property in both systems.
- `src/ui-kit.css` is the global utilities entry. If you already use Tailwind, merge it into the existing entry, preserving source scanning, rather than generating utilities twice. There is no full Varo stylesheet to import. `--force` replaces local changes rather than merging them.

### Brand colors and dark mode {#brand-scheme}

Set `scheme` per button. Omit it to keep the original light appearance. `light` and `dark` pin a palette; `system` uses `prefers-color-scheme` in CSS or WXSS without a listener per button. `tone` independently selects the primary or quiet action. In the examples, tap 收藏路线 to save the route and then 外观 to cycle modes. The saved state survives, and the appearance button itself stays light.

Enable `"darkmode": true` in the WeChat application configuration (`app.json` for React or the JSON block of Wevu's `app.vue`). This affects native controls throughout the app. Configure navigation and tab bar variables separately as described in the [WeChat guide](https://developers.weixin.qq.com/miniprogram/dev/framework/ability/darkmode.html). To switch a full Varo theme from JavaScript, see [useColorScheme](/en/guide/theme#weapp-react-scheme).

### WeChat: React and Wevu

Both use [weapp-tailwindcss](https://github.com/weapp-vite/weapp-vite/blob/main/website/integration/tailwindcss.md) for utilities and [weapp-stylex](https://stylex.weapp.dev/wevu/) for atomic WXSS. Merge the following into your `weapp-vite` config, choosing `react` for your target. Append to existing plugin arrays. Both StyleX registrations must share one instance.

```ts
import { resolve } from 'node:path'
import { createStylex } from 'weapp-stylex/weapp-vite'
import { defineConfig } from 'weapp-vite/config'

const react = true // Set to false for Wevu
const sx = createStylex()
export default defineConfig({
  plugins: sx.vitePlugins,
  weapp: {
    srcRoot: 'src',
    platform: 'weapp',
    ...(react
      ? { react: { renderMode: 'dynamic' as const, compiler: false as const } }
      : { vue: { enable: true }, styles: [{ source: 'ui-kit.css', include: 'app.vue' }] }),
    compilerPlugins: [sx.compilerPlugin],
    tailwindcss: {
      appType: 'weapp-vite',
      cssEntries: [resolve(import.meta.dirname, 'src/ui-kit.css')],
      cssOptions: { cssPreflight: false, rem2rpx: true, cssRemoveActivePseudoClass: true },
      ignoreCallExpressionIdentifiers: ['cn'],
    },
  },
})
```

**React:** add `@import './ui-kit.css';` to `src/app.css`. Follow the [page registration guide](/en/guide/installation#weapp-react-page) and use this `src/pages/index/view.tsx`. The button merges the `className` from `stylex.props()` with utilities and also binds `style`.

<<< ../../../../scripts/consumer-fixtures/ui-kit/view.tsx

**Wevu:** `weapp.styles` above loads the entry globally. Keep `apply-shared`, recalculate `stylex.attrs()` with `computed`, and bind both `class` and `style`. Use this `src/pages/index/index.vue`:

<<< ../../../../scripts/consumer-fixtures/ui-kit/index.vue

### Vue 3 H5

Browsers do not need mini-program escaping or rpx conversion. Pair `@tailwindcss/vite` with Web output from `weapp-stylex/compiler`. Import `./ui-kit.css` in `src/main.ts`. Vite configuration and `src/App.vue`:

<<< ../../../../scripts/consumer-fixtures/ui-kit/vite.config.mjs

<<< ../../../../scripts/consumer-fixtures/ui-kit/App.vue

### Grow the local component into a library

Extend `brand.styles.ts` and the button's `tone` union together. Reuse the same rules in other controls and keep renderer files separate when distributing your sources. To edit an existing Varo skin rather than starting with your own brand, use the following standard Wevu component setup.

## One-Time Wevu Project Setup

Configure global styles and Tailwind once per project.

### Install Build And Style Dependencies

```bash
pnpm add wevu clsx @weapp-tailwindcss/merge
pnpm add -D weapp-vite weapp-tailwindcss tailwindcss
```

The CLI recursively copies Registry files and lists npm `Dependencies:` and `Dev dependencies:` without modifying `package.json` or running a package manager. After each `add`, use `pnpm add` / `pnpm add -D` to install reported packages that are missing, including component dependencies such as `@varo-ui/headless` and `@varo-ui/theme`. Native Registry source needs no Vue renderer; `@varo-ui/weapp` is another way to obtain native source.

### Create The Tailwind Stylesheet Entry

Use the same Tailwind v4 entry as the Varo mini-program playground in `src/styles.css`:

```css
@layer theme, utilities;
@import 'tailwindcss/theme.css' layer(theme);
@import 'tailwindcss/utilities.css';

@layer base {
  button {
    line-height: inherit;
  }

  button::after {
    border: 0;
  }
}
```

### Register Managed Global Styles

Install at least one component and its dependencies to create `src/styles/`. In `vite.config.ts`, collect all CSS, put `varo.css` first, register it globally, and configure Tailwind:

```ts
import { readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'weapp-vite/config'

const root = import.meta.dirname
const registryStyles = readdirSync(resolve(root, 'src/styles'))
  .filter(name => name.endsWith('.css'))
  .sort((left, right) => left === 'varo.css' ? -1 : right === 'varo.css' ? 1 : left.localeCompare(right))

export default defineConfig({
  weapp: {
    srcRoot: 'src',
    platform: 'weapp',
    styles: [
      ...registryStyles.map(name => ({ source: `styles/${name}`, include: 'app.vue' })),
      { source: 'styles.css', include: 'app.vue' },
    ],
    tailwindcss: {
      appType: 'weapp-vite',
      cssEntries: [resolve(root, 'src/styles.css')],
      cssOptions: {
        cssPreflight: false,
        rem2rpx: true,
        cssRemoveActivePseudoClass: true,
      },
      ignoreCallExpressionIdentifiers: ['cn'],
      logLevel: 'warn',
    },
  },
})
```

Each `styles.source` is relative to `srcRoot`. `themes/base` installs `src/styles/varo.css` with tokens and foundation rules only. Component manifests determine which CSS is installed. Items that depend on `themes/agent` install `src/styles/varo-agent.css`. Restart the build after adding components to collect all installed styles, with `varo.css` first. See `apps/platform-smoke/vite.config.mjs`.

Load all these files globally through `weapp.styles` with `include: 'app.vue'`. Retain `styleIsolation: apply-shared` in native SFCs. Do not import global theme or component CSS into component-local `<style>` / WXSS: application-level selectors cannot appear in component WXSS. H5 Registry source automatically imports its full CSS dependency closure and does not use this native global registration.

### Supplemental Native Component Styles

Prefer Tailwind utilities. Use ordinary `<style>` blocks with component-specific classes for keyframes, complex grids, and other supplemental styles, while retaining `styleIsolation: apply-shared` in component JSON.

Do not use Vue `<style scoped>` in native components: the current build pipeline emits `[data-v-*]` attribute selectors, which component WXSS does not allow. Component styles must also avoid tag, ID, and attribute selectors. Express selected, disabled, and similar visual states with classes precomputed in script instead of selectors such as `[data-selected]`.

The repository's mini-program build recursively checks component WXSS and its stylesheet imports, failing on unsupported selectors. This component-only restriction does not require removing the `button` rules in the global application entry above.

## Install Components

```bash
pnpm dlx @varo-ui/cli add --target weapp button form toast
```

Replace the names at the end with the components you need. To install a Block or minimal Agent conversation:

```bash
pnpm dlx @varo-ui/cli add --target weapp blocks/profile-edit
pnpm dlx @varo-ui/cli add --target weapp blocks/agent-chat
```

`agent-chat` installs conversation components and dependencies only, excluding advanced, RAG, and fine-tune files. Install `components/agent-ui` for the full suite; see [Agent installation](/en/ai/) for individual units.

`--target alipay|tt|xhs|donut-android|donut-ios|donut-ohos` selects one of six experimental profiles, not interchangeable values for `weapp.platform`. Alipay, Douyin, and Xiaohongshu use their own compiler platforms; Donut uses the `weapp` compiler and host metadata. Every item and transitive dependency must explicitly support the selected profile, or installation fails without falling back to WeChat source. A successful build still needs device validation.

Existing files are preserved by default. Use `--force` only after reviewing local changes:

```bash
pnpm dlx @varo-ui/cli add --target weapp --force button
```

## Use

```vue
<script setup lang="ts">
import { shallowRef } from 'wevu'
import VButton from '@/components/ui/v-button.vue'

const loading = shallowRef(false)
</script>

<template>
  <VButton :loading="loading" @click="loading = true">
    Save
  </VButton>
</template>
```

Component source, dependency utilities, and theme files stay in the application and can be edited directly.
