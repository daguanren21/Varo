# Build your own library with the Registry

**Start with the CLI when you want to own the design and source.** Copy editable files into your app, as with shadcn. Choose your own names, APIs, tokens and release cycle. `@varo-ui/headless` supplies behavior without a required skin. If you prefer ready-made controls without maintaining a library, choose a [styled package](/en/guide/installation): `@varo-ui/h5` for Vue 3 H5, `@varo-ui/weapp` for Wevu, or `@varo-ui/react` for React on WeChat.

## Start with one branded component {#ui-kit}

```bash
pnpm dlx @varo-ui/cli init my-kit --target weapp-react --style panda
cd my-kit
pnpm install
pnpm build
```

Run `pnpm dev` during development. Select `weapp-react` (WeChat function components and Hooks), `weapp` (default, Wevu) or `h5` (Vue 3) with `--target`. Configure your own AppID for WeChat. The CLI writes source and configuration without installing packages or running generators.

| `--style`          | Layout and palette                                                                                      | Edit                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `hybrid` (default) | Tailwind layout and StyleX colors and states                                                            | `src/components/ui/brand.styles.ts`     |
| `tailwind`         | Tailwind utilities and `@theme` brand variables                                                         | `src/ui-kit.css` and `brand.styles.ts`  |
| `stylex`           | StyleX for both layout and palette                                                                      | `brand.styles.ts`                       |
| `panda`            | Panda CSS atomic classes with [weapp-pandacss](https://panda.weapp.dev/) matching class names to styles | `brand.styles.ts` and `panda.config.ts` |

Omit the directory to initialize the current one. If a `package.json` exists, only editable components, helpers, the style entry, registry configuration and installation record are added. The app entry, build configuration and package manifest stay untouched. Install the reported dependencies, load `src/ui-kit.css` and merge the selected plugins. `init` refuses overwrites and does not accept `--force`. Editing `varo.json` does not migrate installed files or change compiler settings.

**Panda in existing apps:** add `"#styled-system/css": "./src/styled-system/css/index.mjs"` under `imports` in `package.json` to share the generated module across components. Register `weappPanda()` from `weapp-pandacss/panda` in `panda.config.ts`, set `polyfill: false`, `importMap: '#styled-system'`, `outdir: 'src/styled-system'`, `outExtension: 'mjs'`, `forceImportExtension: true`, and scan TS, TSX and Vue files under `src`. Register only `weapp-pandacss/postcss` in PostCSS, use `{ target: 'web' }` on H5 and disable Tailwind compilation on WeChat. Run `pnpm exec panda codegen` before building. New projects include generation in `dev` and `build`. Do not hand-edit `src/styled-system`.

### Variants and slot classes {#variants}

`init` includes `src/lib/variants.ts`. For the standalone helper, run `pnpm dlx @varo-ui/cli add --target weapp-react utils/variants`, substituting `weapp` or `h5` as needed. It uses the target's `cn` without a styled component package. Example `src/components/ui/action.variants.ts`:

```ts
import type { SlotClasses, VariantProps } from '../../lib/variants'
import { createRecipe } from '../../lib/variants'

export const action = createRecipe({
  slots: { root: 'action px-3', label: 'text-sm' },
  variants: {
    size: { sm: 'px-2', lg: { root: 'px-5', label: 'text-lg' } },
    tone: { primary: 'action-brand', quiet: 'action-muted' },
    disabled: { true: 'opacity-50' },
  },
  defaultVariants: { size: 'sm', tone: 'primary', disabled: false },
  compoundVariants: [
    { when: { size: 'lg', tone: ['primary', 'quiet'], disabled: false }, classes: { label: 'font-semibold' } },
  ],
})

export type ActionProps = VariantProps<typeof action>
export type ActionClasses = SlotClasses<typeof action>
const parts = action({ size: 'lg' }, { label: 'text-base' }, 'px-6')
// parts.root: action action-brand px-6
// parts.label: font-semibold text-base
```

- `slots` names styling parts; it does not render children. Bind `parts.root` and `parts.label` to `className` in React or `:class` in Vue/Wevu. A string targets `root`; an object targets individual parts. Wire the disabled state to interaction logic separately.
- Defaults preserve explicit `false` and `0`. All fields in `when` must match; an array accepts any listed value. All matching compounds apply in order, then `classNames`, then the root `className` (`class` on Vue H5). `cn` resolves utility conflicts; ordinary CSS still follows the cascade.
- Edit sizes, `solid` / `outline` and compound conditions in `brand.variants.ts`; define styles in `brand.styles.ts` and `src/ui-kit.css`. The example uses Tailwind. For StyleX and Panda, supply compiled class names instead of constructing utilities dynamically. Override `--brand-radius` and `--brand-space` within a scope. `scheme` controls light and dark modes independently.
- [Button](/en/components/button), [Input](/en/components/input), [Card](/en/components/card), [Badge](/en/components/badge) and [Switch](/en/components/switch) also accept `classNames`. Pass `{ track: 'settings-track', thumb: 'settings-thumb' }` to a switch without reimplementing checked, loading or read-only behavior.

### Share and install your own components {#named-registries}

With a project `style`, `add` leaves byte-identical shared files untouched. Any difference stops the entire batch unless you pass `--force`. Do not modify the project directory concurrently with installation.

`varo.registry.json` points to your local brand component and its dependencies. `varo.json` records the target, style and named sources, including `@local` for this manifest. After editing, export the current files from the project root, not the bundled template:

```bash
pnpm dlx @varo-ui/cli export @local/brand-button > brand-button.json
```

Share this JSON with projects using the same target and styling toolchain. Another project can run `add --registry ./brand-button.json brand-button` or set up named sources in its `varo.json`:

```json
{
  "target": "weapp-react",
  "style": "panda",
  "registries": {
    "@design": "../shared/brand-button.json",
    "@team": "https://ui.example.com/r/registry.json"
  }
}
```

```bash
pnpm dlx @varo-ui/cli add @design/brand-button @team/notice
# The caller sets TEAM_REGISTRY_TOKEN; pass only its name.
pnpm dlx @varo-ui/cli add --registry https://ui.example.com/r/registry.json --token-env TEAM_REGISTRY_TOKEN notice
```

Repeat `--registry @team=source` during `init` to register sources. Relative paths start at the new project root. Use local or HTTP(S) Varo directories, standard catalogs or individual JSON items. Unqualified names use the bundled source. Each source resolves its own dependencies without fallback. Target mismatches, cycles or file collisions stop the entire batch. Only use trusted sources. Private access requires an explicit HTTPS URL, never reads credentials from project configuration, rejects redirects and limits credentials to the selected origin and directory. See [independent registries](/en/blocks/build-your-own#publish-an-independent-registry).

### Compare and update components {#updates}

Commit `varo.lock.json` alongside the installed sources. CLI `init` and `add` record the requested items, target, source fingerprints and file digests after import relocation. The lock contains no file contents, registry URLs or tokens. Bundled updates use the sources shipped with the CLI version you run.

```bash
pnpm dlx @varo-ui/cli diff button input
pnpm dlx @varo-ui/cli update button input --dry-run --json
pnpm dlx @varo-ui/cli update button input

# Compare all tracked items. Applying them requires --all.
pnpm dlx @varo-ui/cli diff
pnpm dlx @varo-ui/cli update --all
```

`diff` and `update --dry-run` are read-only and include transitive dependencies. Patches compare local (`-`) with incoming (`+`) text. Binary, invalid UTF-8 or excessive differences produce summaries. Patches may include private source; review before sharing.

| Status                             | Update behavior                                                                                               |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `unchanged`, `adopt`               | Keep identical bytes; record a baseline for untracked or manually reconciled files.                           |
| `add`, `update`                    | Add new files to a tracked selection or update files that have not been edited locally.                       |
| `local`, `deleted`, `retired`      | Preserve local edits or deletions when upstream is unchanged. Never automatically delete a discontinued file. |
| `conflict`, `untracked`, `foreign` | Stop the entire batch without writing if both sides changed, the baseline is missing or ownership differs.    |

For older projects, preview explicit items with `--target`. Only identical files can be adopted. To reconcile, save your edits, restore the installed or current upstream bytes, run `update`, then reapply the edits. `update` never auto-merges and does not accept `--force`. Write failures trigger rollback of sources and the lock. If recovery is unsafe, preserve the backup paths shown in the error. Use a single writer.

Keep using `@team/notice` for named sources. Repeat `--registry` for direct sources and `--token-env` for private access. Select `--target` in multi-profile projects. `--json` returns `target`, `files`, `blocked`, `applied` and dependency lists. Successful previews exit 0 even if `blocked` is true. Actual conflicts and operational errors exit 1. Application entries, compiler configuration and `package.json` are not updated. Manage npm dependencies separately.

### Manual hybrid setup

To skip initialization, choose one command in an existing project. `templates/ui-kit` defaults to hybrid and follows `style` in an initialized project. For source only, select `templates/ui-kit-tailwind`, `templates/ui-kit-stylex` or `templates/ui-kit-panda` directly. Install the reported dependencies. Include items sharing files in a single `add` command.

```bash
# React on WeChat: functions and Hooks with dynamic templates
pnpm dlx @varo-ui/cli add --target weapp-react templates/ui-kit utils/react-page

# Vue SFC syntax on WeChat: Wevu runtime, no Vue DOM
pnpm dlx @varo-ui/cli add --target weapp templates/ui-kit

# Vue 3 in the browser
pnpm dlx @varo-ui/cli add --target h5 templates/ui-kit
```

- Edit the `day` and `night` palettes in `src/components/ui/brand.styles.ts`. Pair the `primary` and `quiet` fills with `onPrimary` and `onQuiet` text colors. Compile with [weapp-stylex](https://stylex.weapp.dev/styles/). Keep `stylex.create` maps out of page data.
- Use Tailwind for layout, spacing and sizing in `brandRecipe`. The `cn` helper merges `className` last, so `px-6` replaces the default `px-4`. Avoid assigning the same property in both systems.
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

**React:** add `@import './ui-kit.css';` to `src/app.css`. Follow the [page registration guide](/en/guide/installation#weapp-react-page) and use this `src/pages/index/view.tsx`. `brandRecipe` merges compiled atomic classes with utilities.

<<< ../../../../packages/cli/starter/view.tsx

**Wevu:** `weapp.styles` above loads the entry globally. Keep `apply-shared` and use `computed` to update the class list when state changes. Use this `src/pages/index/index.vue`:

<<< ../../../../packages/cli/starter/index.vue

### Vue 3 H5

Browsers do not need mini-program escaping or rpx conversion. Pair `@tailwindcss/vite` with Web output from `weapp-stylex/compiler`. Import `./ui-kit.css` in `src/main.ts`. Vite configuration and `src/App.vue`:

<<< ../../../../scripts/consumer-fixtures/ui-kit/vite.config.mjs

<<< ../../../../packages/cli/starter/App.vue

### Grow the local component into a library

Extend `brand.variants.ts` locally and infer new choices with `VariantProps`. Keep renderer files separate when distributing your sources. To edit an existing Varo skin rather than starting with your own brand, use the following standard Wevu component setup.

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

For upgrades, [compare and update components](#updates). Use `add --force` only when intentionally discarding edits to the selected items and their dependencies:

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
