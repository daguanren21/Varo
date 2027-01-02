# Installation

## Recommended package path

- **Build a library:** start with the [shadcn-style Registry template](/en/guide/shadcn-mode#ui-kit). React and Wevu on WeChat combine `weapp-tailwindcss` and `weapp-stylex`; Vue 3 H5 uses the web build.
- **Use ready-made controls:** if you prefer not to maintain a library, choose H5 components, Wevu SFCs or [React for WeChat](#weapp-react).
- `@varo-ui/headless` provides only platform-neutral state, event, and controlled-state contracts; H5 handles DOM behavior, focus, and page scroll locking
- Native projects use `weapp-vite` + `wevu` + Tailwind CSS v4 + `weapp-tailwindcss`, without a Vue renderer to simulate mini programs

Use the Node and pnpm versions declared in the root [`package.json`](https://github.com/daguanren21/Varo/blob/main/package.json) (`engines` and `packageManager`).

## Initialize a project

```bash
pnpm dlx create-weapp-vite@latest varo-app
cd varo-app
pnpm install
```

## Official wrappers

```bash
# H5
pnpm add vue @varo-ui/h5 @varo-ui/theme
# Native Wevu project (choose one path; no extra Vue renderer is needed)
pnpm add wevu @varo-ui/weapp @varo-ui/theme
pnpm add -D weapp-vite
# Only for Markdown, text pacing, and thread-version helpers
pnpm add @varo-ui/ai
```

On H5, import components from the public entry and load styles at application entry:

```ts
import { VButton } from '@varo-ui/h5'
import '@varo-ui/h5/style.css'
```

H5 public entries are the package root, `/primitives`, `/style.css`, and `/source/style.css`; the last is CSS-only, not a TypeScript component entry. For editable components, use the Registry instead of package-internal source paths.

The `@varo-ui/weapp` root exports native Wevu SFCs. You can also import individual files directly:

```ts
import VButton from '@varo-ui/weapp/components/v-button.vue'
```

These SFCs require native compilation and cannot mount in a browser as Vue Parts. For npm usage, create a local stylesheet at `src/package.css`:

```css
@import '@varo-ui/weapp/style.css';
```

Then register that local file in your existing `weapp` configuration, retaining the project's Tailwind options. Do not pass an absolute `node_modules` path as `weapp.styles.source`: the compiler ignores it.

```ts
import { defineConfig } from 'weapp-vite/config'

export default defineConfig({
  weapp: {
    srcRoot: 'src',
    platform: 'weapp',
    vue: {
      enable: true,
      template: { nativeSlotContext: true, scopedSlotsRequireProps: true },
    },
    styles: [
      { source: 'package.css', include: 'app.vue' },
      { source: 'styles.css', include: 'app.vue' },
    ],
  },
})
```

See [Wevu Registry setup](/en/guide/shadcn-mode) for the `src/styles.css` Tailwind entry. Do not import package styles into component-local WXSS. `VaroResolver` from `@varo-ui/weapp/resolver` resolves Registry SFCs already installed in your project; it does not install components or replace global style setup.

On WeChat, use an unpatched `weapp-vite` and `wevu` pair at 7.11.1 or newer within the declared peer range. This is the verified baseline for slot ownership through app shells and scriptless layouts. Enable both `weapp.vue.template.nativeSlotContext` and `scopedSlotsRequireProps` with default attached setup for native slot context. See the [native-slot configuration](https://vite.weapp.dev/config/vue#weapp-vue-template) and [runtime evidence limits](#deterministic-e2e-and-evidence-boundaries).

### pnpm compatibility with weapp-vite 7.12.2 {#weapp-vite-pnpm-compatibility}

Only if your project still pins `weapp-vite` 7.12.2, merge these entries into the root `pnpm-workspace.yaml` before the first install. Its declaration plugin supports Vue language tooling 3.3, but upstream ranges also resolve to 3.4. For [A2UI](../ai/agent-a2ui), install the matching compiler and runtime reported by the CLI without these overrides.

```yaml
overrides:
  weapp-vite@7.12.2>@vue/language-core: ~3.3.14
  weapp-vite@7.12.2>vue-tsc: ~3.3.14
  '@weapp-vite/volar@2.2.7>@vue/language-core': ~3.3.14
```

Keep strict peer checks enabled. Recheck whether these overrides are needed when upgrading the compiler and Wevu.

## React for WeChat mini programs {#weapp-react}

Use the [weapp-vite React template](https://vite.weapp.dev/integration/react) and the `@weapp-vite/react` host. Set `weapp.react.renderMode` to `'dynamic'` and `jsx` to `'react-jsx'` in `tsconfig.json`. This experimental profile targets function components and Hooks on WeChat only. It needs no `react-dom`, Wevu, or class compatibility layer.

**Build a library:** start with the [editable React brand button](/en/guide/shadcn-mode#ui-kit) without `@varo-ui/react`. To base your design on existing styled controls, use the source command below.

**Ready-made controls**: install the runtime and component package, then add `@import '@varo-ui/react/style.css';` to `src/app.css` or [import on demand](#weapp-react-on-demand).

```bash
pnpm add react react-reconciler @weapp-vite/react @varo-ui/react
pnpm add -D @types/react miniprogram-api-typings weapp-vite
```

**Editable source**: instead, run the following command and install the dependencies it reports. Import named components from local files such as `src/components/ui/switch.tsx`. In `src/app.css`, import `./styles/varo.css` first, then every installed `./styles/varo-*.css`. Do not also load the package stylesheet.

```bash
pnpm dlx @varo-ui/cli add --target weapp-react utils/react-page button switch form searchbar search-suggestions list tabs navbar tabbar pagination action-sheet dialog drawer toast
```

### On-demand imports {#weapp-react-on-demand}

For a small set of controls, use named imports from `@varo-ui/react/components/<item>`. Import the matching styles globally in `src/app.css` **instead of** the full `style.css`. Each stylesheet includes the base theme and dependency styles. For example, `list` already includes `loading`. JavaScript entries do not load CSS.

```tsx
import { VButton } from '@varo-ui/react/components/button'
import { VList } from '@varo-ui/react/components/list'
```

```css
@import '@varo-ui/react/styles/button.css';
@import '@varo-ui/react/styles/list.css';
```

The package root and subpaths share components and contexts. Registry installs still use local source and styles. Keep `items`, height and `renderItem` functions stable for virtual lists. Keep independent form field renderers stable so unrelated edits can skip them.

### Data and interaction hooks {#weapp-react-hooks}

Import named hooks from `@varo-ui/react/hooks` or a single entry such as `@varo-ui/react/hooks/use-request`. For editable source, select the items below and import from the corresponding `src/hooks/use-*.ts` files. No control CSS is required. Page lifecycle and device events remain under [page](#weapp-react-page).

```bash
pnpm dlx @varo-ui/cli add --target weapp-react hooks/use-request hooks/use-infinite-scroll hooks/use-pagination hooks/use-upload
```

- `useRequest(service)` is manual. `run(...params)` resolves with accepted data, or `undefined` on failure, cancellation or supersession. Read `data`, `loading` and `error`. `refresh()` replays the latest attempt. `cancel()` retains data and parameters; `reset()` clears both.
- `useInfiniteScroll(load, { initialCursor })` expects `load(cursor)` to return a page of `items` and `nextCursor`. `loadMore()` coalesces concurrent loads, `retry()` repeats the failed operation, and `refresh()` replaces the list only on success. A null or unchanged cursor ends pagination; `0` and empty strings are valid cursors. On query changes call `reset()` before loading or remount with a new `key`. `cancel()` retains accepted rows.
- Both services return a Promise or a task with `{ promise, abort }`. Replacement, cancellation and unmount invalidate old responses. Only tasks providing `abort` can stop transport. Failures preserve the last successful data. The app owns authentication, transport and retry policy.
- [usePagination](/en/components/pagination) starts at 1. Its `prev()`, `next()` and `goTo(page)` share bounds and guards with `VPagination`. [useUpload](/en/components/uploader) manages one file with `start()`, `retry()`, `cancel()`, `status` and `progress`. Selecting a file does not start an upload.

```tsx
import type { InfiniteScrollPage } from '@varo-ui/react/hooks'
import { VList } from '@varo-ui/react/components/list'
import { useInfiniteScroll } from '@varo-ui/react/hooks'
import { Text } from '@weapp-vite/react'

export function Results({ load }: { load: (cursor: number) => Promise<InfiniteScrollPage<string, number>> }) {
  const feed = useInfiniteScroll(load, { initialCursor: 0 })
  return (
    <VList
      dataLength={feed.items.length}
      loading={feed.loading}
      finished={feed.finished}
      errorText={feed.error == null ? undefined : 'Retry'}
      onRetry={feed.retry}
      onLoad={feed.loadMore}
    >
      {feed.items.map((item, index) => <Text key={index}>{item}</Text>)}
    </VList>
  )
}
```

### Controlled changes and instance methods {#weapp-react-change-guard}

`VSwitch`, `VFavorite`, standalone `VCheckbox`, `VInputNumber`, `VPagination` and `VPopup` accept `beforeChange(next, current)` returning a boolean or `Promise<boolean>`. Returning `false`, throwing or rejecting calls `onReject(next, error?)` without emitting a change. Identical pending proposals share one check. Replacing the current value, locking or unmounting retires pending results. A controlled owner still needs to update the prop. The popup emits `onVisibleChange`; other controls emit `onChange`.

Ref methods request changes, never bypassing locks or approval. Use `toggle(checked?)` on switches, favorites and standalone checkboxes; `prev()`, `next()` and `goTo(page)` on pagination; and `open()`, `close()` and `toggle()` on [popups](/en/components/popup). `FormInstance` exposes `submit(event?)` and `reset()` with the same validation and submission lock as the `VForm` render function. Await `submit()`.

### Advanced controls {#weapp-react-advanced}

Try 管理 → 窗口与交互 → 组件体验 or `pages/index/index?screen=advanced` in the playground. Use named imports from `@varo-ui/react`, or install the required editable sources in one command to share dependencies:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react utils/react-page config-provider notify text-ellipsis transition virtual-list range date-time-picker picker-group tree-select cascader drag floating-bubble floating-panel fixed-nav share-sheet rate input-number uploader image-preview
```

- [Configuration](/en/components/config-provider) can be nested. Explicit props win. Combine it with [notifications](/en/components/notify), [expandable text](/en/components/text-ellipsis) and [transitions](/en/components/transition). Apps supply business copy.
- [Date and time ranges](/en/components/date-time-picker), [picker groups](/en/components/picker-group), [tree selection](/en/components/tree-select) and [searchable lazy cascading](/en/components/cascader) do not require an extended host. The app owns authorization and transport cancellation for async data.
- [Virtual lists](/en/components/virtual-list), [drag](/en/components/drag), [floating bubbles](/en/components/floating-bubble), [floating panels](/en/components/floating-panel), [native share buttons](/en/components/share-sheet), swipe rating and press-and-hold steppers need the [host plugin](#weapp-react-hosts). The combined example registers `varoReactHosts({ maxDepth: 8 })` once. Automatic viewport bounds require `createReactPage`.
- [File selection](/en/components/uploader) does not upload by default. Supply an `upload` adapter for manual start, progress, cancellation and retry. The app handles networking and credentials. Enable `zoomable` on [image preview](/en/components/image-preview) for double tapping, pinching and zoom controls.

Check gesture conflicts with page scrolling, keyboard and safe areas, file selection and share callbacks in WeChat. Headless tests do not send messages or certify devices.

### React page entry {#weapp-react-page}

Use `Page(createReactPage(Settings))` to register a function component as a WeChat page. The example uses npm. For editable source, import both `createReactPage` and `useReactPage` from `../../lib/varo-react-page` and import the controls from `../../components/ui/button` and `../../components/ui/switch` respectively. The page utility and controls must share one React runtime.

Define the view in `src/pages/settings/view.tsx`:

```tsx
import { VButton, VSwitch } from '@varo-ui/react'
import { useReactPage } from '@varo-ui/react/page'
import { useState } from 'react'

export function Settings() {
  const { query } = useReactPage()
  const [enabled, setEnabled] = useState(query.reminders === 'on')
  return (
    <>
      <VSwitch checked={enabled} onChange={setEnabled} />
      <VButton disabled={!enabled} onClick={() => setEnabled(false)}>Turn off reminders</VButton>
    </>
  )
}
```

Register the page in `src/pages/settings/index.ts`. Keep `index.json` beside it (`{}` is sufficient) and add `pages/settings/index` to the application's `pages` list. The compiler maps `view.tsx` to `index.wxml`.

```ts
import { createReactPage } from '@varo-ui/react/page'
import { Settings } from './view'

Page(createReactPage(Settings))
```

- `useReactPage()` works only inside this page's React tree. It returns read-only `query`, `visible`, and `ready`. `query` snapshots the `onLoad` parameters as strings or `undefined`. It is not automatically written to view data. Treat route inputs as untrusted and validate them before use.
- `visible` becomes true on `onShow` and false on `onHide`. `ready` stays true after the first `onReady`. Hiding preserves component state. Mount native resources such as maps when `visible && ready`.
- Each page instance loads once with an independent root and event tree, released on `onUnload`. After unloading or a failed mount, navigate to a new instance rather than calling `onLoad` on the old one. Do not override the returned lifecycle methods or `__weapp_vite_react_event`, or create a second root with `createReactMiniProgramRoot`. If you manage roots yourself, omit `utils/react-page` and do not use the hook in those roots.
- For [BackTop](/en/components/back-top) or `usePageScrollThreshold(px)`, use `Page(createReactPage(Settings, { pageScroll: true }))`. This opts into `onPageScroll`; do not override that method. Each page tracks its own position without changing the `useReactPage()` snapshot on every scroll.
- The [buildable example](https://github.com/daguanren21/Varo/tree/main/apps/playground-react) accepts `/pages/index/index?screen=library` to open the item library. Unknown `screen` values open the checklist.

### WeChat window and device checks {#weapp-react-window}

Call `usePageWindow()` inside a page registered with `createReactPage`. Import it from `@varo-ui/react/page` for npm or from the same local `../../lib/varo-react-page` as your page adapter for editable source. No `pageScroll` option is required.

```tsx
import { usePageWindow } from '@varo-ui/react/page'
import { Text } from '@weapp-vite/react'

export function WindowSize() {
  const info = usePageWindow()
  if (!info) { return null }
  return <Text>{`${info.windowWidth} × ${info.windowHeight} px`}</Text>
}
```

- `ReactPageWindow` is a read-only snapshot. Lay out content using the available `windowWidth` and `windowHeight`. `screenWidth` and `screenHeight` describe the screen; `pixelRatio` is the device pixel ratio. `safeArea` contains `left`, `top`, `right`, `bottom` coordinates in px relative to the top left of the portrait screen, not edge padding. It is `null` when not reported.
- The hook returns `null` before the first reading, while hidden, or when `wx.getWindowInfo` is missing or fails. It reads again on show. Consumers on one page share a listener that detaches on hide, unload or last unsubscribe. Without both `onWindowResize` and `offWindowResize`, the adapter only reads on initial subscription and on show.

Build the local debugging project **from the Varo repository root**. Supply an authorized `WEAPP_APP_ID`. When unset, the build reads `appid` from the ignored `apps/playground-weapp/project.local.json`. Never commit the AppID or debugging directory.

```bash
pnpm --filter @varo-ui/react build
pnpm --filter @varo/playground-react build:devtools
```

Import `apps/playground-react/devtools/build` in WeChat DevTools. Use path `pages/index/index` with query `screen=device`, or select “管理 → 窗口与交互” in the checklist. Connect a phone through real-device debugging and check the following:

1. Compare the window dimensions, pixel ratio and safe-area coordinates. On resizable hosts, cross the 600 px width boundary. The layout should switch between one and two columns without losing input.
2. Confirm text using the keyboard's Done key and the button. Whitespace alone must not submit. Background and restore the app to check the text and dimensions. Return to the checklist and check that the original destination is unchanged.
3. Save a destination and more than six items. Edit the destination without saving, then select “管理 → 已保存清单”. Verify that [bottom loading and pull-down refresh](/en/components/list#weapp-react) read only the saved data. Go back to check that unsaved changes remain intact.
4. Go offline, check the [NetworkBar](/en/components/network-bar) notice and save locally. Reconnect and check that the message disappears. `useNetworkStatus()` indicates device connectivity, not service availability.

For the standard build, run `pnpm --filter @varo/playground-react build` followed by `pnpm --filter @varo/playground-react test:contracts`. No AppID is required. `build:devtools` targets ES2018 in a separate directory. It shortens local variable names but keeps function names and line breaks. Use the standard `dist/` build to inspect the original variable names. Run `pnpm --filter @varo/playground-react verify:devtools` to recheck an existing debugging project.

Both paths check package size, run `wv doctor` static checks and exercise headless interactions. Mini-program runtime API warnings fail verification. These commands do not upload code or connect to a phone. Only actions actually observed on a phone count as device verification.

### WeChat keyboard height {#weapp-react-keyboard}

Inside a page registered with `createReactPage`, import `useKeyboardHeight()` from `@varo-ui/react/page` or the local `../../lib/varo-react-page`. The hook itself does not require a host plugin.

```tsx
import { useKeyboardHeight } from '@varo-ui/react/page'
import { Text } from '@weapp-vite/react'

export function KeyboardStatus() {
  const height = useKeyboardHeight()
  return <Text>{height == null ? 'Not reported' : `Keyboard height: ${height} px`}</Text>
}
```

- Only `wx.onKeyboardHeightChange` supplies the height. `0` means closed. The hook returns `null` before the first event, while hidden, or when the host cannot both subscribe and unsubscribe. Consumers on a visible page share a listener. Repeated heights skip updates. Showing the page again starts a fresh subscription.
- [VInput](/en/components/input#weapp-react), [VTextarea](/en/components/textarea#weapp-react) and [VSearchbar](/en/components/searchbar#weapp-react) also expose field-level `onKeyboardHeightChange`. For manual positioning, set `adjustPosition={false}` to avoid compensating for automatic movement twice.
- In “管理 → 窗口与交互”, toggle automatic positioning, focus the input and dismiss the keyboard. Compare the page reading with the last input report. Browser preview does not emulate a system keyboard; focus, control size and viewport resizing do not supply keyboard height.

### React controls and events {#weapp-react-controls}

Do not use `static-bindings` from a static bridge example. The upstream dynamic template provides `View`, `Text`, `Button`, and `Input`; additional native tags need the [host plugin](#weapp-react-hosts). The default host depths are 0–4 including text. Use fragments to limit nesting or [increase the template depth](#weapp-react-depth) when needed.

- `VInput`, `VInputNumber`, and `VRadioGroup` (with `VRadio`) use `value` or `defaultValue`; `VCheckbox` and `VSwitch` use `checked` or `defaultChecked`. `onChange` receives the next value. Controlled values require a parent update, including `false`, `0`, and the empty string.
- `varo add --target weapp-react segmented radio` installs [Segmented](/en/components/segmented) and [RadioGroup](/en/components/radio#weapp-react). Both accept typed options without a host plugin. The former defaults to the first available value; the latter can start unselected.
- Installing `checkbox` includes [VCheckboxGroup](/en/components/checkbox#weapp-react). Supply an array via `value` or `defaultValue`. Use `selectAllLabel`, `min`, `max`, and the React `ref` for bulk selection, limits, and inversion. The checklist example preserves hidden selections when filtering.
- Also available: `VButton`, `VCard`, [VCell and VCellGroup](/en/components/cell#weapp-react), `VBadge`, `VTag`, `VLoading`, `VProgress`, `VDivider`, and `VSpace`. Customize with `className` and `style`. Click handlers receive host events, not DOM events.
- [VSearchbar](/en/components/searchbar#weapp-react) calls `onSearch` on a button tap or keyboard confirmation. Keyboard events require the [host plugin](#weapp-react-hosts). Use `confirmType="search"` to request a search key. Both paths submit the accepted value, not a rejected draft. Clearing requests `''` before `onClear`; `onCancel` does not edit the value.
- `search-suggestions` includes [VSearchSuggestions and useSearchHistory](/en/components/search-suggestions) and [VHighlight](/en/components/highlight). Pass `highlight` to mark matches in suggestion labels and descriptions. At the page root the panel fits the default depth of 4 without a host plugin. History stays in memory and only records terms when your application calls `record`. Nothing is persisted automatically.
- [VList](/en/components/list#weapp-react) loads on mount and observes the end of the list by default. Use `autoLoad="page"` for native reach-bottom events with `usePullDownRefresh`. Set both `immediate` and `autoLoad` to `false` for manual loading.
- `VTabs` with `VTab` uses `active` / `defaultActive`; `VTabbar` with `VTabbarItem` uses `value` / `defaultValue`. Identify items by `name`. `VPagination` starts at 1 and uses `pageCount` as the upper bound. `VNavbar` delegates navigation to `onClickLeft` and `onClickRight`.
- Behavior comes from `@varo-ui/headless`. `@varo-ui/react/primitives` exports `useControllableValue`, `useNativeInput`, and `useTextField` for shared single-line and multiline editing.

`VForm` validates before invoking `onSubmit` or `onFailed` with `values`, `errors`, and an optional host `event`. Read `submit`, `reset`, and `submitting` from its render function, without relying on a native `<form>`. Register fields with `VFormItem`. Pending submissions disable edits and await asynchronous callbacks. Use `trigger: 'change'` to validate a rule on edits, or `validateOnChange` to run all rules for the edited field.

```tsx
import { VButton, VForm, VFormItem, VInput } from '@varo-ui/react'

export function AddItem({ add }: { add: (name: string) => Promise<void> }) {
  return (
    <VForm initialValues={{ name: '' }} onSubmit={({ values }) => add(values.name)}>
      {({ submit, submitting }) => (
        <>
          <VFormItem<string> name="name" label="Item name" required>
            {({ value, onChange, disabled, invalid }) => (
              <VInput value={value ?? ''} onChange={onChange} disabled={disabled} invalid={invalid} />
            )}
          </VFormItem>
          <VButton onClick={submit} loading={submitting}>Add to list</VButton>
        </>
      )}
    </VForm>
  )
}
```

### React inline selection and display preferences {#weapp-react-preferences}

Use [VSelector](/en/components/selector) to show single or multiple choices directly on the page. For switches, single choices and read-only rows, use [Settings Panel](/en/blocks/application-blocks#settings-panel-react). The panel is source-only and includes `VSelector` and `VSwitch`.

- **npm**: import `VSelector` by name from `@varo-ui/react` and add `@import '@varo-ui/react/style.css';` to `src/app.css`. Import `createReactPage` from `@varo-ui/react/page`.
- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react selector utils/react-page` for the selector alone. For the panel, use the following command instead:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/settings-panel utils/react-page
```

Both paths require dynamic rendering as described in [React on WeChat](#weapp-react). For editable source, install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then every installed `./styles/varo-*.css` file. Do not also load the package stylesheet. Follow the [page entry guide](#weapp-react-page) to save the example in its page's `view.tsx`. Register `Page(createReactPage(SelectorDemo))` or `Page(createReactPage(SettingsPanelDemo))` in the adjacent `index.ts`. For editable source, import `createReactPage` from `../../lib/varo-react-page`.

As siblings in a fragment at the page root, `VSelector` reaches at most host depth 3 and `SettingsPanel` at most 4, including raw text (`#text`). The default [template depth of 4](#weapp-react-depth) works without a host plugin. Count extra host nodes when nesting inside a card or another container.

Try `/pages/index/index` in the [React example](https://github.com/daguanren21/Varo/tree/main/apps/playground-react):

1. Open 管理 → 显示设置 (Manage → Display settings). Toggle 只看未备齐 (unpacked items only) and change 物品列表 (item list) from 前 4 件 (first four) to 全部 (all).
2. Under 顶部摘要 (top summary), choose from 出行方式 (travel mode), 行程天数 (trip length), 待备齐数 (unpacked count) and 打包进度 (packing progress). At least one must stay selected. Tap 返回 (Back) to discard the draft, then reopen settings to see the last applied values.
3. Make changes again and tap 应用设置 (Apply) to update the summary and item list. The checklist's 只看未备齐 shortcut updates the same preference. With 前 4 件 selected and more than four matching items, tapping 查看其余 (show remaining items) switches the preference to 全部.
4. 恢复默认 (Restore defaults) resets the draft only. Tap 应用设置 to apply it. Preferences affect only the current page instance. They do not change check marks or write to the saved checklist, and reset when the page unloads.

### React wizard and quick setup {#weapp-react-wizard}

Enable dynamic rendering as described in [React on WeChat](#weapp-react). Use [VWizard](/en/components/wizard) for custom step content. For ready-made instructions or data entry, choose [Onboarding Flow](/en/blocks/application-blocks#onboarding-flow-react) or [Step Form](/en/blocks/application-blocks#step-form-react). Both Blocks are source-only and include `VWizard`.

- **npm**: import `VWizard` by name from `@varo-ui/react` and `createReactPage` from `@varo-ui/react/page`. Add `@import '@varo-ui/react/style.css';` to `src/app.css`.
- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react wizard utils/react-page` for the wizard alone and import it from `../../components/ui/wizard`. For both Blocks, use the following command instead to install shared dependencies once:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/onboarding-flow blocks/step-form utils/react-page
```

For editable source, install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then every installed `./styles/varo-*.css` file. Do not also load the package stylesheet. Import `createReactPage` from `../../lib/varo-react-page`, `OnboardingFlow` from `../../components/blocks/onboarding-flow` and `StepForm` from `../../components/blocks/step-form`.

Each example is a separate page. Follow the [page entry guide](#weapp-react-page) to place each `view.tsx` next to its `index.ts` and register `Page(createReactPage(WizardDemo))`, `Page(createReactPage(OnboardingFlowDemo))` or `Page(createReactPage(StepFormDemo))`. At the page root the examples fit the default [template depth of 4](#weapp-react-depth), including raw text (`#text`), without a host plugin. Plain text fields omit `maxLength`. To set a length limit, register the [host plugin](#weapp-react-hosts) `varoReactHosts()` once in the build configuration.

Try `/pages/index/index` in the [React example](https://github.com/daguanren21/Varo/tree/main/apps/playground-react):

1. Open 我的清单 → 管理 → 快速设置 (My checklist → Manage → Quick setup). Enter a destination and a whole number of days from 1 to 30. Try `31`, then change it to `3` and tap 下一步 (Next).
2. Choose 高铁 (high-speed train), 飞机 (plane) or 自驾 (car) and toggle 只看未备齐 (unpacked items only). Open 使用说明 (Instructions) from the navigation bar. Use 上一步 (Back) and 下一步 (Next) to browse. Closing or finishing the instructions returns to the same draft without recording reading progress.
3. Review the changes, then tap 返回 (Return) to discard them. Reopen setup to compare. Fill in the form again and tap 应用到清单 (Apply to checklist) to see the trip and filtered items on the checklist.
4. Applying changes does not overwrite a saved checklist. Tap 保存清单 (Save checklist) separately to keep the trip. The unpacked-only filter is a page preference and is never saved with the checklist.

### React profile card and editor {#weapp-react-profile}

The [profile card](/en/blocks/profile-edit#profile-card-react) and [editor](/en/blocks/profile-edit#profile-edit-react) are editable source only, not exports of `@varo-ui/react`. Enable dynamic rendering as described in [React on WeChat](#weapp-react). In a new project, install both Blocks and the page utility together:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/profile-card blocks/profile-edit utils/react-page
```

Install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then every installed `./styles/varo-*.css` file. Do not also load the package stylesheet.

- `ProfileCard` alone needs only built-in hosts. `ProfileEdit` requires the [host plugin](#weapp-react-hosts) for `maxLength` and `textarea`. In `weapp-vite.config.ts`, use `import { varoReactHosts } from './src/lib/varo-react-weapp-vite.ts'` to load the plugin installed with the source. Register `varoReactHosts()` once in `weapp.compilerPlugins`. At the page root both Blocks fit the default [depth of 4](#weapp-react-depth).
- Place [ProfileDemo](/en/blocks/profile-edit#profile-edit-react) in `src/pages/profile/view.tsx`. Follow the [page entry guide](#weapp-react-page) to import `createReactPage` from `../../lib/varo-react-page` and register `Page(createReactPage(ProfileDemo))` in the adjacent `index.ts`.

In the [React example](https://github.com/daguanren21/Varo/tree/main/apps/playground-react), open 添加物品 → 出行补给 → 会员中心 → 设置 → 编辑资料 (Add items → Travel supplies → Member center → Settings → Edit profile). Keep the fictional number `00000000000`, change the name and city, and try canceling and saving separately. Both return to the profile card. Only saving updates the profile. Changes reset when you leave Travel supplies. No real phone number or WeChat profile access is needed.

### React login demo {#weapp-react-login}

[Login Form](/en/blocks/build-your-own#login-form-react) is editable source only, not an export of `@varo-ui/react`. Enable dynamic rendering as described in [React on WeChat](#weapp-react). In a new project, install the form and page utility together:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/login-form utils/react-page
```

1. Install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then every installed `./styles/varo-*.css` file. Do not also load the package stylesheet.
2. Native password masking and keyboard confirmation require the [host plugin](#weapp-react-hosts). In `weapp-vite.config.ts`, use `import { varoReactHosts } from './src/lib/varo-react-weapp-vite.ts'` and register `varoReactHosts()` once in `weapp.compilerPlugins`. At the page root, the form fits the default [depth of 4](#weapp-react-depth), including raw text (`#text`).
3. Place [LoginDemo](/en/blocks/build-your-own#login-form-react) in `src/pages/login/view.tsx` and import `LoginForm` by name from `../../components/blocks/login-form`. Follow the [page entry guide](#weapp-react-page) to import `createReactPage` from `../../lib/varo-react-page` and register `Page(createReactPage(LoginDemo))` in the adjacent `index.ts`.

In the [React example](https://github.com/daguanren21/Varo/tree/main/apps/playground-react), open 添加物品 → 出行补给 → 会员中心 → 登录演练 (Add items → Travel supplies → Member center → Login demo). Use only the fictional number `00000000000` and the sample text `demo`. Do not enter real information. The page never verifies a password, signs you in or saves input.

- 记住我 (Remember me) starts off. Enter `demo` and tap 忘记密码？ (Forgot password?) for help. The password field clears. Enter the sample again, turn on the switch and confirm from the keyboard. The completion message reflects only the preference at submission.
- Delete one `0` from the prefilled number, enter `demo` and tap submit. The page rejects other numbers. Restore the missing `0` and re-enter `demo` to retry.

### React prices, countdowns and shopping {#weapp-react-commerce}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react price countdown
```

Both components use built-in `@weapp-vite/react` hosts without a compiler extension. Give [VPrice](/en/components/price) either `price` in major units or `cents` in integer hundredths. [VCountDown](/en/components/countdown) takes `time` in milliseconds. Use `useCountDown` for custom displays. Try the fee calculator in the locker exercise; your application remains responsible for promotion eligibility.

[Product cards](/en/components/product-card) take `price` in major units or `cents` in integer hundredths. [Product list](/en/components/product-card#product-list) data **always uses integer cents for `item.price`**. For ¥12.99, use `<VProductCard title="Cup" price="12.99" />` on a card or `price: 1299` in a list item.

For multi-select categories, install [blocks/retail-category](/en/components/product-card#retail-category), which includes the product list. For search and a cart shortcut, run `varo add --target weapp-react blocks/retail-home` for [Retail Home](/en/components/product-card#retail-home) instead. It includes the category Block. Both are source-only and use `varoReactHosts({ maxDepth: 8 })`. Under 添加物品 → 出行补给, search for a product and select categories. The checkboxes and the 筛选 drawer share the applied selection.

Run `varo add --target weapp-react product-gallery` for the [product gallery](/en/components/product-gallery). At the page root, register the [host plugin](#weapp-react-hosts) with `varoReactHosts()`. For quantity and cart actions, install [blocks/retail-product-detail](/en/components/product-gallery#retail-product-detail) instead. This source-only Block includes the gallery. Change the same plugin registration to `varoReactHosts({ maxDepth: 8 })`.

Run `varo add --target weapp-react cart-item` for a [cart row](/en/components/cart-item). At the page root, a row with an image fits the default depth of 4 with `varoReactHosts()`. For bulk selection, stock corrections and checkout estimates, install [blocks/retail-cart](/en/components/cart-item#retail-cart) instead. This source-only Block includes the row and uses `varoReactHosts({ maxDepth: 8 })`.

Run `varo add --target weapp-react address-card` for a [shipping address card](/en/components/address-card). It masks phone numbers by default and needs no host plugin on its own. To review delivery, shipping and discounts, install [blocks/retail-checkout](/en/components/address-card#retail-checkout) instead. This source-only Block includes the card and uses `varoReactHosts({ maxDepth: 8 })`. The submit callback receives the original address, not the masked text.

To choose and edit addresses, import [VAddressList](/en/components/address-list) and [VAddressEdit](/en/components/address-edit) from `@varo-ui/react` or run `varo add --target weapp-react address-list address-edit` for editable source. Both require dynamic rendering. Register the [host plugin](#weapp-react-hosts) once in `weapp-vite.config.ts` as `varoReactHosts({ maxDepth: 8 })`. The list masks phone numbers by default. The form shows the full number, so restrict access to authorized users.

Run `varo add --target weapp-react order-card` for an [order card](/en/components/order-card). At the page root, register `varoReactHosts()` for thumbnails. For status filters and per-order permissions, install [blocks/retail-order-list](/en/components/order-card#retail-order-list) instead. This source-only Block includes the card and uses `varoReactHosts({ maxDepth: 8 })`. Open 添加物品 → 出行补给 → 示例订单 to explore local sample records.

Run `varo add --target weapp-react member-card` for a [member card](/en/components/member-card). For shortcuts with separate permissions for order statuses, addresses and coupons, install [blocks/retail-profile](/en/components/member-card#retail-profile) instead. This source-only Block includes the card. At the page root, both fit the default depth of 4 without a host plugin. Open 添加物品 → 出行补给 → 会员中心 for the local example.

Run `varo add --target weapp-react goods-nav submit-bar` for [goods navigation](/en/components/goods-nav) and the [submit bar](/en/components/submit-bar). Neither bar needs a host extension on its own. `VSubmitBar` uses the same amount units as `VPrice`.

Run `varo add --target weapp-react coupon` for a [single coupon](/en/components/coupon), or install [blocks/retail-coupons](/en/components/coupon#retail-coupons) for an editable list. Both use built-in hosts. The application decides eligibility and supplies the discounted amount to the submit bar.

Use [VPriceBreakdown](/en/components/price-breakdown) for signed charges and discounts with a separate application-supplied total. Install [blocks/retail-receipt](/en/components/price-breakdown#retail-receipt) for order and payment records with explicit per-action grants.

Use [VReviewCard](/en/components/review-card) on built-in hosts for a single review. Install [blocks/retail-reviews](/en/components/review-card#retail-reviews) for the list and controlled draft, registering `varoReactHosts()` for its native textarea.

Use [VFavorite](/en/components/favorite) in a product row or detail view without a host extension. The editable [blocks/retail-wishlist](/en/components/favorite#retail-wishlist) reuses product rows and checks separate grants for viewing, removing and adding to cart.

Use [VCompareBar](/en/components/compare-bar) for selected items and [blocks/retail-comparison](/en/components/compare-bar#retail-comparison) for field-by-field results. Both use built-in hosts. Comparison does not change wishlist or cart membership.

Use [blocks/retail-filters](/en/blocks/retail-tools#retail-filters) to edit sort, categories, prices and availability in a Drawer. Update product results only after the application accepts the draft.

Under 添加物品 → 出行补给, tap a product title, adjust the quantity and select 加入并查看. In 购物车, change selections and quantities, then choose 试算 → 核对配送 to review delivery. The example uses local data only. It does not place an order or take payment. If you need all four Blocks, include `blocks/product-list`, `blocks/retail-product-detail`, `blocks/retail-cart` and `blocks/retail-checkout` in one `add` command to avoid rewriting shared dependencies. Register the host plugin once at depth 8.

### React order filters {#weapp-react-order-filter}

[OrderFilter](/en/blocks/order-filter#order-filter-react) is editable source only, not an export of `@varo-ui/react`. Enable dynamic rendering as described in [React on WeChat](#weapp-react). In a new project, install the filter and page utility together:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/order-filter utils/react-page
```

Install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then every installed `./styles/varo-*.css` file. Do not also load the package stylesheet. Save [OrderFilterDemo](/en/blocks/order-filter#order-filter-react) in `src/pages/orders/view.tsx`. Follow the [page entry guide](#weapp-react-page) to import `createReactPage` from `../../lib/varo-react-page` and register `Page(createReactPage(OrderFilterDemo))` in the adjacent `index.ts`.

At the page root the filter fits the default [template depth of 4](#weapp-react-depth), including raw text (`#text`), without a host plugin. If you also need the [order list](/en/components/order-card#retail-order-list), add `blocks/retail-order-list` to the same command and register `varoReactHosts({ maxDepth: 8 })` once for the list. Filter amounts use yuan; order totals use integer cents. Convert each limit with `Math.round(amount * 100)` and include both endpoints.

In the [React example](https://github.com/daguanren21/Varo/tree/main/apps/playground-react), open 添加物品 → 出行补给 → 示例订单 → 筛选订单 (Add items → Travel supplies → Sample orders → Filter orders). Select multiple statuses and adjust the amount range. Cancel keeps the previous list. Only apply commits the draft. Open 订单统计 (Order statistics) to see the same results. Both views hide single-status shortcuts when multiple statuses are selected. Apply zero or one status to restore the shortcuts. Switching status retains the amount range. Leaving the sample orders drawer clears the filters. The example uses only local data, makes no network requests and takes no payments.

### React mobile operations and simulated shipping {#weapp-react-operations}

[MobileOperations](/en/blocks/mobile-operations#mobile-operations-react) is editable source only, not an export of `@varo-ui/react`. Enable dynamic rendering as described in [React on WeChat](#weapp-react). In a new project, install the workspace and page utility together:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/mobile-operations utils/react-page
```

Install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then every installed `./styles/varo-*.css` file. Do not also load the package stylesheet. Save `view.tsx` and `index.ts` from the [local approval example](/en/blocks/mobile-operations#mobile-operations-react) in `src/pages/mobile-operations/` and follow the [page entry guide](#weapp-react-page) to register `pages/mobile-operations/index`. The standalone page uses `VInput` and `VButton` on built-in hosts. At the page root it fits the default [template depth of 4](#weapp-react-depth), including raw text (`#text`), without a host plugin.

To try shipping in the [React example](https://github.com/daguanren21/Varo/tree/main/apps/playground-react), open `/pages/index/index` and follow 添加物品 → 出行补给 → 示例订单 → 发货工作台 (Add items → Travel supplies → Sample orders → Shipping workspace):

1. The workspace inherits the applied statuses and amount range from [order filters](#weapp-react-order-filter) and shows up to two orders per page. Search by order number or product name. Narrow the results by 全部状态 / 待发货 / 待收货 (all statuses / awaiting shipment / awaiting receipt) and 全部件数 / 单件 / 多件 (all quantities / one item / multiple items). If the order is missing, return to Sample orders and clear the restrictions.
2. Starting with the original orders, search for `DEMO-03` or 口袋晴雨伞 (pocket umbrella) and open its details. Tap 模拟发货 (Simulate shipping) first. Read the rejection reason; the order remains 待发货. Tap 核对商品 (Check product), then 模拟发货. The order changes to 待收货.
3. Return to Sample orders and select 待收货 in the list and 订单统计 (Order statistics) to see the result. Close Sample orders and open 会员中心 (Member center). The 待发货 count drops from 1 to 0 and 待收货 rises from 1 to 2.

Nothing is shipped, charged or saved. Leaving 出行补给 resets the demo.

### React results and timelines {#weapp-react-outcomes}

Import [VResult](/en/components/result) for one outcome and [VTimeline](/en/components/timeline) for ordered records from `@varo-ui/react`. For [editable source](#weapp-react), run `varo add --target weapp-react result timeline`. For per-entry detail and retry permissions, use `varo add --target weapp-react result blocks/status-timeline` instead. The [Status Timeline Block](/en/blocks/application-blocks#status-timeline) is source-only and includes the timeline and button.

All three fit the default [template depth of 4](#weapp-react-depth), including raw text (`#text`), directly at the page root without a host plugin. Count extra containers and hosts in custom icons, children and action slots toward the depth limit.

Try these paths in the [React example](https://github.com/daguanren21/Varo/tree/main/apps/playground-react):

- From `/pages/index/index`, open 管理 → 已保存清单 (`/pages/saved/index`). Compare the result before and after saving a checklist. The checklist stays on the device.
- Follow 添加物品 → 出行补给 → 购物车 → 试算 → 核对配送 → 选择收货地址 → 确认本地试算 → 查看试算过程. You can also start in the item library at `/pages/index/index?screen=library`. Add a product and select it in the cart before estimating. Locker pickup is free; the sample hotel adds ¥3 for delivery. This flow makes no network requests, places no order and takes no payment.

### React statistics, dashboard and bar chart {#weapp-react-statistics}

For one value, import [VStatistic](/en/components/statistic) by name from `@varo-ui/react` or run `varo add --target weapp-react statistic` for editable source. [Summary Dashboard](/en/blocks/application-blocks#summary-dashboard-react) and [Metrics Chart](/en/blocks/data-workspace#metrics-chart-react) are source-only. Install both together with the following command, which includes `VStatistic` and `VButton`:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/summary-dashboard blocks/metrics-chart utils/react-page
```

Install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. Do not also load the package stylesheet. Register the view using the [page entry guide](#weapp-react-page). Place both Blocks as siblings in a fragment at the page root to fit the default [template depth of 4](#weapp-react-depth), including raw text (`#text`), without a host plugin.

The [sample order list](/en/components/order-card#retail-order-list) and statistics view share their filters. If you also install `blocks/retail-order-list`, import the `retailOrderFilters` array by name from `src/components/blocks/retail-order-list` and map each `{ value, label }` to `{ id: value, label }` for the dashboard.

In the [React example](https://github.com/daguanren21/Varo/tree/main/apps/playground-react), open 添加物品 → 出行补给 → 示例订单 → 订单统计:

1. Unless multiple statuses are selected, switch between 全部, 待付款, 待发货, 待收货, 已完成 and 售后中. The total adds up sample order amounts matching both the statuses and amount range in [order filters](#weapp-react-order-filter), not payments or refunds.
2. The bars compare item counts per order, not amounts. Tap 查看 to see that order inline. The button changes to 已选.
3. Return to the sample order list. The active filter stays selected. Sample orders and statistics state live only in local memory and reset on reload.

### React data table {#weapp-react-table}

Run `varo add --target weapp-react table` to install [VTable](/en/components/table). Sorting and selection work on stock hosts. For wide tables, `scrollX` requires the host plugin below. It enables horizontal scrolling on that table only; indexed lists and pull-to-refresh keep their vertical axis.

### React native host plugin {#weapp-react-hosts}

Register `varoReactHosts()` in `weapp-vite.config.ts` for the following components and optional [RobotChat](/en/components/robot-chat#weapp-react). Only chat pages require a third-party WeChat plugin. [ThemeProvider](/en/guide/theme#weapp-react) needs no host extension.

Basic [VInput](/en/components/input#weapp-react) editing, clearing, and the Searchbar buttons work without the plugin. Register it for focus, confirm and keyboard height events, native keyboard settings, `focus`, `autoFocus`, `ariaLabel`, `maxLength`, or password masking. Source installs include the plugin files, but the application must register the plugin.

This configuration is for a **WeChat mini-program build** with source in `src/`. The top-level `define` applies to every module in that build. It selects React's error handling and timers without DOM or Node APIs. Do not apply these replacements to H5 or Node builds. `appPrelude` in `usage` mode binds `performance` and `AbortController` on demand. Keep any other Web Runtime `targets` your application needs. If you do not need the template extension, omit only the `varoReactHosts` import and `compilerPlugins`.

```bash
pnpm dlx @varo-ui/cli add --target weapp-react image textarea range swiper swipe-cell pull-refresh elevator signature map
```

```ts
import { varoReactHosts } from '@varo-ui/react/weapp-vite'
import { defineConfig } from 'weapp-vite/config'

export default defineConfig({
  define: { window: 'undefined', process: 'undefined', setImmediate: 'undefined' },
  weapp: {
    srcRoot: 'src',
    platform: 'weapp',
    react: { renderMode: 'dynamic', compiler: false },
    appPrelude: {
      mode: 'usage',
      webRuntime: { targets: ['performance', 'AbortController'] },
    },
    compilerPlugins: [varoReactHosts()],
  },
})
```

For **Registry source**, replace the first import path with `./src/lib/varo-react-weapp-vite.ts`. Keep the `.ts` extension for the native config loader. The source plugin reads build assets in Node. Install `@types/node` as reported by the CLI and enable `noEmit` and `allowImportingTsExtensions` when type-checking the config. If you restrict `compilerOptions.types`, include `node` for the build config. The plugin extends the WeChat dynamic template at build time only. Do not import it into pages or register it twice. Check compiler compatibility for template errors. If `Unsupported host: varo-…` appears, check plugin registration and rebuild.

- `VImage` renders a native `image`, maps `fit` to WeChat `mode` and forwards native `onLoad` / `onError` events. `VTextarea` preserves newlines in `value` / `onChange` and supports `maxLength`, `showWordLimit`, `clearable` and `autoHeight`.
- [VSwiper and VSwiperItem](/en/components/swiper) render the native WeChat carousel with controlled selection, autoplay, looping, and `ref` navigation. Swipe the illustration in the Hangzhou walk example to switch districts.
- `varo add --target weapp-react image-preview` installs [VImagePreview](/en/components/image-preview) with its image, carousel and icon dependencies. Tap the illustration in the Hangzhou walk example to browse full screen without changing the selected stop.
- `varo add --target weapp-react image-picker` installs [VImagePicker](/en/components/image-picker) and its full-screen preview. Open Itinerary → Folder → Photos to select from an album, camera or conversation. Selection returns temporary paths without uploading.
- [VRange](/en/components/range) defaults to a single native `slider`. Set `range` for a two-thumb `[lower, upper]` interval. Require `min < max` and a positive `step` dividing the interval exactly. Decimal values use integer ticks; insufficient precision or an excessive tick count throws `RangeError`. `onChanging` previews; `onChange` commits on release. `VSwipeCell` accepts action widths via `leftWidth` / `rightWidth`; `value={null}` keeps it closed in controlled mode.
- `VPullRefresh` uses the native `scroll-view` refresher. Set `loading` while fetching and reset it when finished. `VElevator` accepts `{ title, items }` groups and synchronizes titles via `activeIndex` / `onChange`. Keep the indexed list and canvas at page level.
- `VSignature` uses Canvas 2D. `onChange` returns normalized strokes, `showHistory` enables undo and redo, and `onError` reports an unavailable canvas. `VMap` requires `mapId`, `latitude` and `longitude`. Location is off by default; applications own map services and permissions.

### Dynamic template depth {#weapp-react-depth}

`Children omitted: maximum template depth` means the next host level cannot render. Count rendered `View`, `Text`, `Button`, input controls, and raw text starting at `0`. Function components and fragments do not add levels themselves.

Remove unnecessary wrappers first. To compose a form inside a card or a button in a grouped row, change the [existing plugin](#weapp-react-hosts) to `varoReactHosts({ maxDepth: 8 })`. Do not register it twice. If you installed only basic source components, run `varo add --target weapp-react utils/react-host` to get the build entry.

`maxDepth` accepts integers from 4 through 12. Omitting it keeps the compiler's original depth, and the option cannot shorten an existing template chain. Additional levels increase WXML size, so use the smallest value that fits. Exceeding the limit still produces a diagnostic. Chat pages honor the same depth without making other pages depend on the WeChat plugin.

### React files, display and quick actions {#weapp-react-files}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react uploader avatar watermark side-navbar fixed-nav popover date-picker
```

`uploader` installs `file-type` and `icon`. By default, `VUploader` calls WeChat's `wx.chooseMessageFile` on tap. It neither reads file contents nor initiates network transfers.

```tsx
import type { UploaderFile } from '@varo-ui/react'
import { VUploader } from '@varo-ui/react'
import { useState } from 'react'

export function Attachments() {
  const [files, setFiles] = useState<UploaderFile[]>([])
  return (
    <VUploader value={files} onChange={setFiles} maxCount={3} multiple extension={['pdf', 'txt']} />
  )
}
```

- `value` / `defaultValue` hold file arrays. Selected files retain `name`, temporary `path`, `size` and `type`, with initial status `ready`. The app owns transfers, persistence, permissions and server-side validation. Pass `status` and `progress` back to the component. `VFileType` and `classifyFileType` use filenames or MIME hints for presentation only.
- `maxCount` limits the total; WeChat accepts up to 100 files per selection. `extension` only applies to `fileType="file"`. Supply an async `chooseFiles({ count, type, extension })` to return files or `null`. Cancellation calls `onCancel`; errors call `onError`. Keep the controlled list and chooser references stable. Replacing either, disabling or unmounting the component discards pending results.
- `VIcon` accepts a built-in SVG `name` or children. `VAvatar` layers an HTTPS background over `fallback` without native image load events. `VAvatarGroup` uses `items`, `max` and `overlap`. `VWatermark` draws visible `content` text, not a security control.
- `VSideNavbar` / `VSideNavbarItem` pair `value` with `name`. Control `VFixedNav` with `navList`, `visible` and `onVisibleChange`. `onSelect(item, index)` neither closes the panel nor navigates automatically.
- Nest `VPopoverTrigger`, `VPopoverContent` and `VPopoverClose` in `VPopoverRoot`. Position content with `side` and `align`; there is no viewport collision detection. In single mode, `VDatePicker` calls `onChange` immediately on selection and closing does not revert it. Multiple and range modes commit on confirmation, as do all `VCalendar` modes. Keep date panels at page level to fit the host depth limit.

### React layout, navigation and dates {#weapp-react-layout}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react grid layout safe-area sticky breadcrumb indicator menu collapse calendar cascader
```

```tsx
import { VCalendar, VGrid, VGridItem } from '@varo-ui/react'
import { useState } from 'react'

export function Departure() {
  const [date, setDate] = useState('')
  const [open, setOpen] = useState(false)
  return (
    <>
      <VGrid columnNum={2} gutter={8}>
        <VGridItem text={date || 'Select date'} onClick={() => setOpen(true)} />
        <VGridItem text="Clear" disabled={!date} onClick={() => setDate('')} />
      </VGrid>
      <VCalendar visible={open} onVisibleChange={setOpen} value={date} onChange={setDate} cancelText="Cancel" confirmText="Confirm" />
    </>
  )
}
```

- `grid` provides `VGrid` / `VGridItem`. `layout` provides a 24-column `VRow` / `VCol` system. Pass a scalar or `[horizontal, vertical]` as `gutter`. `VSafeArea` defaults to the bottom inset; specify `edges` to change it. `VSticky` uses CSS and `offsetTop`, not a scroll listener.
- `VBreadcrumb` calls `onSelect({ index, item })` for enabled ancestors only. The app owns navigation. `VIndicator` uses zero-based `current` and `onChange`.
- `VMenu` accepts `activeName={null}` for a controlled closed state. Omit it for internal state. `VMenuItem` uses `name` for the menu and `value` for its selection. Reselecting an option still calls `onSelect(value, option)` and requests closing without repeating `onChange`.
- `VCollapseItem` has a string `value`. `VCollapse` defaults to multiple selection with a string array. In `accordion` mode use a single string or pass `value={undefined}` explicitly to close a controlled panel. Use `defaultValue` for local state.
- `VCalendarCard` selects immediately; `VCalendar` commits on confirmation. `month` / `onMonthChange` use `YYYY-MM`. Without `month` or `defaultMonth`, changing `value` in the parent reveals the corresponding month. Dates and inclusive `minDate` / `maxDate` bounds use `YYYY-MM-DD`. `weekdays` takes seven labels starting with Sunday.
- `VCascader` accepts a tree of `{ label, value, disabled?, children? }`. `value` is the full path array. `onDraftChange` reports provisional choices; only an enabled leaf can be confirmed. `onConfirm` supplies `{ value, labels, options }`. Cancel preserves the committed path. Control either panel with `visible` / `onVisibleChange`.

### React numeric inputs and feedback {#weapp-react-input}

Choose the items you need. `short-password` includes `number-keyboard`. These two support React on WeChat without implying support for the default Wevu target.

```bash
pnpm dlx @varo-ui/cli add --target weapp-react input-otp short-password rate steps empty skeleton notice-bar
```

```tsx
import { VInputOtp, VShortPassword } from '@varo-ui/react'
import { useState } from 'react'

export function CodeEntry() {
  const [value, setValue] = useState('')
  return (
    <>
      <VInputOtp length={4} value={value} onChange={setValue} />
      <VShortPassword length={4} deleteText="Delete" closeText="Hide" />
    </>
  )
}
```

- Both inputs accept `value` / `defaultValue`, `disabled`, and `readOnly`. A changed entry triggers `onChange`, then `onComplete` when full. String values preserve leading zeros. In controlled mode the parent accepts the new value.
- `VInputOtp` uses one host input for typing and pasting. `pattern` filters each character. `mask` only obscures the display; the native input still holds the value. `VShortPassword` uses an in-page numeric keypad and renders only dots in its cells. `VNumberKeyboard` reports `onInput`, `onDelete`, and `onClose` without managing the application value.
- `VRate` uses `allowClear` to control whether tapping the current rating clears it. `VSteps` uses a zero-based `current`. When `clickable`, `onSelect` reports eligible taps and `onChange` only reports a changed index.
- Control `VNoticeBar` with `visible` / `onVisibleChange`. `VEmpty` supports `visual`, `title`, `description`, and action children. `VSkeleton` shows its placeholder after `loading` persists for `delay` milliseconds.

These components do not authenticate users. The locker walkthrough runs locally with sample digits. Do not enter real codes or passwords.

### React pickers {#weapp-react-pickers}

Choose the items needed by your WeChat React project. `date-field` and `time-field` include `picker` and their respective helpers. `region-picker` does not bundle a dataset.

```bash
pnpm dlx @varo-ui/cli add --target weapp-react select date-field time-field region-picker
```

```tsx
import { VDateField, VTimeField } from '@varo-ui/react'
import { useState } from 'react'

export function Departure() {
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  return (
    <>
      <VDateField value={date} onChange={setDate} title="Departure date" />
      <VTimeField value={time} onChange={setTime} min="22:30" max="02:15" minuteStep={15} clearable />
    </>
  )
}
```

- `VSelect` supports `multiple`, `filterable`, and `clearable`, and calls `onChange` immediately on selection. `open` / `defaultOpen` control dropdown visibility. Passing `value={undefined}` means a controlled empty value; omit `value` for uncontrolled use.
- `VPicker` accepts one column of options or an array of columns. `onDraftChange` reports tentative selections. Confirmation requests an update with `onChange` only for a changed value, then calls `onConfirm`. Use `visible` / `defaultVisible` with `onVisibleChange`. Cancel never commits; empty or fully disabled columns block confirmation.
- `VDateField` uses `YYYY-MM-DD` with four-digit `minYear` and `maxYear` bounds. The selected day clamps to the new month or year. `VTimeField` uses `HH:mm` and supports overnight intervals. `minuteStep` must be an integer from 1 to 59. If no valid time exists, only cancellation is available.
- `VRegionPicker` takes a tree via `options` or `loadChildren`. `onChange` returns the path and `onConfirm` returns a selection with labels and optional coordinates. Keep `loadChildren` stable: replacing it invalidates the pending request. Users can retry failed requests and cancel even when selection is disabled.

Pickers use tappable columns or lists rather than native wheels. Mount fields near the page root to stay within the dynamic host depth limit.

### React time slots and pickup appointments {#weapp-react-appointments}

Enable dynamic rendering as described in [React on WeChat](#weapp-react). Use `time-field` for an `HH:mm` value. [VTimeSelect](/en/components/time-select) shows only the dates and slots supplied by the application and returns `{ dateId, slotId }`. Changing the date clears the slot ID without selecting the first slot.

- **npm**: import `VTimeSelect` by name from `@varo-ui/react` and add `@import '@varo-ui/react/style.css';` to `src/app.css`. Import `createReactPage` from `@varo-ui/react/page` in the page entry.
- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react time-select utils/react-page` for the selector alone. For submit and cancel actions, install the [Appointment Booking Block](/en/blocks/application-blocks#appointment-booking-react) with the following command instead. The Block is source-only and includes `VTimeSelect` and `VButton`.

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/appointment-booking utils/react-page
```

For editable source, install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. Do not also load the package stylesheet. Follow the [page entry guide](#weapp-react-page) to save the example in its page's `view.tsx`. In the adjacent `index.ts`, import `createReactPage` from `../../lib/varo-react-page` and register `Page(createReactPage(TimeSelectDemo))` or `Page(createReactPage(AppointmentBookingDemo))`. At the page root both fit the default [template depth of 4](#weapp-react-depth), including raw text (`#text`), without a host plugin. Count extra host levels when nesting inside a drawer.

In the [React example](https://github.com/daguanren21/Varo/tree/main/apps/playground-react), open 寄存演练 or go directly to `/pages/index/index?screen=locker`:

1. Tap 预约取件, select 周六 (Saturday) or 周日 (Sunday) and an available slot, then tap 确认预约 to confirm.
2. Tap 改约, switch dates and close the drawer. The draft is discarded and the original booking remains. Reopen 改约, choose another date and a new available slot, then tap 确认改约 to replace the booking.
3. Unlike closing the drawer, 取消预约 removes the simulated booking only. This exercise runs in memory without network requests, persistence or real reservations.

### React schedule and departure selection {#weapp-react-schedule}

[Schedule Calendar](/en/blocks/data-workspace#schedule-calendar-react) is editable source only, not an export of `@varo-ui/react`. Enable dynamic rendering as described in [React on WeChat](#weapp-react), then install the Block and page utility:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/schedule-calendar utils/react-page
```

Install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then every installed `./styles/varo-*.css` file. Do not also load the package stylesheet. Save the two [ScheduleDemo](/en/blocks/data-workspace#schedule-calendar-react) snippets as `src/pages/schedule/view.tsx` and the adjacent `index.ts`. Follow the [page entry guide](#weapp-react-page) to register `Page(createReactPage(ScheduleDemo))`. At the page root `ScheduleCalendar` fits the default [template depth of 4](#weapp-react-depth), including raw text (`#text`), without a host plugin.

In the [React example](https://github.com/daguanren21/Varo/tree/main/apps/playground-react), open 行程设置 → 按班次选 (Itinerary → Choose a departure), or go directly to `/pages/index/index?screen=itinerary` and tap 按班次选:

1. The fictional schedule runs from January 30 through February 8 of next year. Switch between a single day and a rolling seven-day view starting at the current view date. Browse across the month boundary. Unavailable, disabled and pending departures remain visible but cannot be chosen.
2. Paging or selecting a date does not fill the itinerary. Tap 返回 (Back) to discard the browsing selection. Reopen the schedule and choose an available departure. The application rechecks permission before filling the date and time in the itinerary draft and returning to 行程设置.
3. Tap 应用到清单 (Apply to checklist) to update the checklist. This does not save it automatically. Departure selection uses local data only, with no network request, system calendar access or booking. A build or preview cannot replace [real-device checks](#weapp-react-window).

### React task board and packing review {#weapp-react-board}

[Task Board](/en/blocks/data-workspace#task-board-react) is editable source only, not an export of `@varo-ui/react`. Enable dynamic rendering as described in [React on WeChat](#weapp-react), then install the board and page utility:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/task-board utils/react-page
```

Install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then every installed `./styles/varo-*.css` file. Do not also load the package stylesheet. Save the two [TaskBoardDemo](/en/blocks/data-workspace#task-board-react) snippets as `src/pages/task-board/view.tsx` and the adjacent `index.ts`. Follow the [page entry guide](#weapp-react-page) to register `Page(createReactPage(TaskBoardDemo))`. At the page root `TaskBoard` fits the default [template depth of 4](#weapp-react-depth), including raw text (`#text`), without a host plugin.

In the [React example](https://github.com/daguanren21/Varo/tree/main/apps/playground-react), open 我的清单 → 管理 → 打包看板 (My checklist → Manage → Packing board):

1. Start with at least five checklist items and leave one unchecked. The board shows all checklist items, four per page, regardless of 只看未备齐 (unpacked items only).
2. Inspect a 待打包 (To pack) item and tap 移至待核对 (Move to review). Change pages and come back. The draft stays intact. You cannot apply it while any page has items in review or if no check marks have changed.
3. Tap 批准 (Approve) to move the item to 已备齐 (Packed). You can move items from either 待核对 (In review) or 已备齐 back to 待打包. Tap 返回 (Back) to discard the draft across all pages, then reopen the board to see the original state.
4. Move and approve the item again. 应用到清单 (Apply to checklist) updates check marks only. Tap 保存清单 (Save checklist) separately to persist the result. This flow uses local data only, without external services.

### React data grid and item details {#weapp-react-grid}

For per-row details and editing, install the [Data Grid Block](/en/blocks/data-workspace#data-grid-react). It is editable source only, not an export of `@varo-ui/react`. Enable dynamic rendering as described in [React on WeChat](#weapp-react), then install the grid and page utility:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/data-grid utils/react-page
```

Install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then every installed `./styles/varo-*.css` file. Do not also load the package stylesheet. Save the two [DataGridDemo](/en/blocks/data-workspace#data-grid-react) snippets as `src/pages/data-grid/view.tsx` and the adjacent `index.ts`. Follow the [page entry guide](#weapp-react-page) to register `Page(createReactPage(DataGridDemo))`. `DataGrid` uses `VButton` and a standard `VInput`. At the page root it fits the default [template depth of 4](#weapp-react-depth), including raw text (`#text`), without a host plugin.

In the [React example](https://github.com/daguanren21/Varo/tree/main/apps/playground-react), try 我的清单 → 管理 → 物品明细 (My checklist → Manage → Item details):

1. On the default checklist, check 身份证件 and enable 只看未备齐 (unpacked items only). Add 折叠雨伞 from 添加物品 → 常用物品. Item details shows the full list, four items per page, regardless of the checklist filter.
2. On page 2, type `证` to filter by name. The page resets to 1. Clear the filter and enable grouping to see 已备齐 (Packed) and 未备齐 (Unpacked) on the current page only.
3. Tap 编辑 (Edit) for 身份证件. Try saving a blank name, an existing name (常用药品) and a name longer than 24 characters. Each attempt shows an error and keeps the draft open. Enter 旅行证件 and tap 保存修改 (Save changes). This renames the item in memory and preserves its check mark.
4. Edit again. 取消 (Cancel) or 返回 (Back) discards only the open draft, not an accepted rename. Return to the checklist and turn off 只看未备齐 to check the result. Enter a destination. Only 保存清单 (Save checklist) writes to local storage.

### React contact cards and folder collaborators {#weapp-react-people}

Enable dynamic rendering as described in [React on WeChat](#weapp-react). Use [VContactCard](/en/components/contact-card) for one person. For controlled filtering, paging and actions, use the source-only [People Manager Block](/en/blocks/application-blocks#people-manager-react).

- **npm**: import `VContactCard` by name from `@varo-ui/react` and `createReactPage` from `@varo-ui/react/page`. Add `@import '@varo-ui/react/style.css';` to `src/app.css`.
- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react contact-card utils/react-page` for the card alone and import it from `../../components/ui/contact-card`. For `PeopleManager`, use the following command instead. It includes the card, `VSelector` and `VButton`:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/people-manager utils/react-page
```

Install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then every installed `./styles/varo-*.css` file. Do not also load the package stylesheet. For editable source, import `PeopleManager` from `../../components/blocks/people-manager` and `createReactPage` from `../../lib/varo-react-page`.

Follow the [page entry guide](#weapp-react-page) to save each example in its own `view.tsx`. Register `Page(createReactPage(ContactCardDemo))` or `Page(createReactPage(PeopleManagerDemo))` in the adjacent `index.ts`. At the page root the card reaches at most host depth 3 and the Block at most 4, including raw text (`#text`). The default [template depth of 4](#weapp-react-depth) works without a host plugin.

In the [React example](https://github.com/daguanren21/Varo/tree/main/apps/playground-react), open 行程设置 (Itinerary) or go directly to `/pages/index/index?screen=itinerary`. Select 资料夹 → 协作者 (Folder → Collaborators):

1. 全部 (All) contains four fictional records, two per page. Tap 查看更多 (Show more). The 我 (Me) record cannot be modified.
2. Switch to 待确认 (Pending), open 小林 (Lin) and change the role between 仅查看 (View only) and 可整理 (Organize). Tap 通过 (Approve), then find Lin under 协作中 (Active). You can change the status to 暂停 (Paused).
3. Open Lin under 全部, tap 移除 (Remove), then 取消 (Cancel). Request removal again and tap 确认移除 (Confirm removal). Leave the folder and reopen it to reset the records.

These changes affect only the current folder session. They do not read contacts, send files, grant real access or change the travel party size. In a real application, you own authorization, removal confirmation and persistence.

### React layers and feedback {#weapp-react-feedback}

`action-sheet` installs the sources and styles for `VPopup`, `VOverlay`, and `VLoading`. You can also install `popup` or `overlay` alone. Mount layers as siblings of the main content near the page root to stay within the dynamic host depth limit. Mini programs do not use DOM portals, focus traps, or scroll locks.

```tsx
import { VButton, VDrawer } from '@varo-ui/react'
import { useState } from 'react'

export function Review({ dirty }: { dirty: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <VButton onClick={() => setOpen(true)}>Review checklist</VButton>
      <VDrawer
        open={open}
        placement="bottom"
        closeable
        onOpenChange={(next, details) => {
          if (dirty && details.reason === 'outside-press') {
            details.cancel()
            return
          }
          setOpen(next)
        }}
      >
        Close after reviewing the list
      </VDrawer>
    </>
  )
}
```

- `VDrawer` and `VDialogRoot` use `open` / `defaultOpen`. Call `details.cancel()` synchronously in `onOpenChange(next, details)` to prevent internal updates and `onClose`. In controlled mode the parent decides whether to apply the change. Compose `VDialogTrigger`, `VDialogOverlay`, `VDialogContent`, and `VDialogClose` with the overlay and panel as siblings.
- `VOverlay`, `VPopup`, and `VActionSheet` use `visible` / `defaultVisible` and `onVisibleChange`. Set `closeOnClickOverlay={false}` to ignore backdrop dismissal. `VPopup` unmounts hidden content by default; `destroyOnClose={false}` retains child state.
- `VActionSheet` calls `onSelect({ item, index })` with the original action, excluding disabled or loading items. `onClose` reports `select`, `cancel`, or `overlay`. Use `closeOnSelect={false}` to wait for business logic before closing.
- Control `VToast` with `visible`. Update its `type` and `message` in place or group notices in `VToastRegion`. The application owns queueing and auto-dismiss timers.

## Primitives only

```bash
pnpm add @varo-ui/headless
```

Headless has no UI or DOM side effects. Import unstyled H5 Parts from `@varo-ui/h5/primitives`. Native projects compose Registry SFCs or bind headless to Wevu reactivity; there is no equivalent Vue Parts entry.

## shadcn-style install

Use the CLI to install source into your project and adapt it, as with shadcn/ui:

```bash
pnpm dlx @varo-ui/cli add --target weapp button select card
pnpm dlx @varo-ui/cli add --target weapp action-sheet collapse dialog list notice-bar popover skeleton steps
pnpm dlx @varo-ui/cli add --target weapp blocks/agent-chat
pnpm dlx @varo-ui/cli add --target weapp blocks/profile-edit
pnpm dlx @varo-ui/cli add --target h5 button select card
```

Components land in `src/components/ui/*`; blocks land in `src/components/blocks/*`. Your product can then create `UserSelect`, `DepartmentSelect`, and `ProductSelect` in `src/components/biz/*`.

Registry manifests list installable components and all required dependencies; component counts or similar APIs do not establish platform support. H5 source automatically imports required CSS. Native Wevu SFCs are compiled into platform artifacts. Only types, pure functions, and headless state contracts are shared across renderers.

Third-party components do not need to be merged upstream: use `add --registry <local-directory-or-http(s)-url>` to install an independent registry. Authors can use `export --target <profile> <item>` to generate JSON for shadcn-vue. See [Publish an independent registry](/en/blocks/build-your-own#publish-an-independent-registry) for layouts, publishing commands, and runtime boundaries.

### Install profiles and support boundaries

There are only two renderers, `h5` and `weapp`. `--target` selects an exact install profile:

| `--target`      | Renderer | Compiler platform | Host                     | Maturity     |
| --------------- | -------- | ----------------- | ------------------------ | ------------ |
| `h5`            | `h5`     | —                 | Browser                  | stable       |
| `weapp`         | `weapp`  | `weapp`           | WeChat mini program      | stable       |
| `weapp-react`   | `weapp`  | `weapp`           | React on WeChat          | experimental |
| `alipay`        | `weapp`  | `alipay`          | Alipay mini program      | experimental |
| `tt`            | `weapp`  | `tt`              | Douyin mini program      | experimental |
| `xhs`           | `weapp`  | `xhs`             | Xiaohongshu mini program | experimental |
| `donut-android` | `weapp`  | `weapp`           | Donut Android            | experimental |
| `donut-ios`     | `weapp`  | `weapp`           | Donut iOS                | experimental |
| `donut-ohos`    | `weapp`  | `weapp`           | Donut HarmonyOS          | experimental |

Each experimental profile requires explicit support in the item manifest and every transitive dependency. Any missing declaration rejects installation before writes, with no fallback to `weapp`. The six experimental Wevu profiles include `button`, `input`, `input-otp`, `form`, `checkbox`, `switch`, `drawer`, `card`, and `icon` with required dependencies. React selects `variants.react` without inheriting Wevu files or dependencies.

```bash
pnpm dlx @varo-ui/cli add --target alipay button input input-otp form checkbox switch drawer card
```

`pnpm check:platforms` compiles the seven Wevu profiles and checks artifacts in `apps/platform-smoke/.generated/<profile>/dist/<compilerPlatform>`. `pnpm check:consumers --react` verifies React separately. Donut uses the WeChat compiler with host metadata, not a separate native renderer. See [runtime evidence limits](#deterministic-e2e-and-evidence-boundaries) for IDE, SDK, signing, and device requirements.

## Agent streaming

Use TanStack AI directly for chat. `@tanstack/ai` defines upstream `UIMessage` and AG-UI `StreamChunk`; `@tanstack/ai-client` owns messages, `ChatClientSnapshot`, connections, interrupts, and abort. H5 uses `useChat` from `@tanstack/ai-vue`; native uses `ChatClient` with Wevu. `@varo-ui/ai` retains safe Markdown, text pacing, and thread-version helpers only, without a private event protocol, stream controller, channel, SSE decoder, or event parser.

Install UI as needed: `agent-conversation`, `agent-workspace`, `agent-advanced`, and `agent-rag`. Shared `agent-presentation` contains only display types and pure helpers. `AgentPartStatus`, `AgentStreamStatus`, and `AgentToolPart` live in installed `components/agent-ui/types`, not a core protocol or SDK state. SDK status is `ready | submitted | streaming | error`; do not replace it with a display status. `blocks/agent-chat` installs conversation dependencies without requiring the full suite. Static history retains `AgentConversationMessage[]`; snapshot props take actual `client.getSnapshot()` results, without rebuilding snapshots or reducing events.

Enable the official [Web Runtime configuration](https://vite.weapp.dev/config/web-runtime-globals) in your native compiler configuration:

```ts
import { defineConfig } from 'weapp-vite/config'

export default defineConfig({
  weapp: {
    platform: 'weapp',
    vue: {
      enable: true,
      template: { nativeSlotContext: true, scopedSlotsRequireProps: true },
    },
    appPrelude: {
      webRuntime: {
        enabled: true,
        networkDefaults: { request: { enableChunked: true } },
      },
    },
  },
})
```

Use the SDK's standard `fetchServerSentEvents` adapter, without a bespoke `wx.request` transport or Web API polyfills. The host must supply real response status, headers, and incremental chunks; a fully buffered response is not streaming. Import native reactivity and lifecycle APIs from `wevu`, without the Vue binding. Web Runtime does not simulate browser Cookie/CORS behavior, and stream consumption is not network-level backpressure.

Renderer `approve` / `reject` events carry an interrupt ID. The application finds the matching `tool-approval` in `client.getInterrupts()`, checks eligibility, and calls `resolveInterrupt(true)` / `resolveInterrupt(false)`. The UI performs no network or tool execution and grants no business permission. Credentials, business execution and authorization, retry policy, and server cancellation propagation belong to the application. See [Agent integration](/en/ai/) for complete H5 / native examples and official TanStack references.

## Mini-program build chain

```bash
pnpm add -D weapp-vite weapp-tailwindcss tailwindcss
pnpm add clsx @weapp-tailwindcss/merge
```

Native Registry components use application-global styles through `styleIsolation: apply-shared`. `themes/base` contains only tokens and foundation rules. Each ordinary component manifest declares its CSS, while optional `themes/agent` contains the additional Agent styles. The `cn()` helper uses `@weapp-tailwindcss/merge` to preserve mini-program escaping behavior.

`@varo-ui/cli` only copies Registry files and prints `Dependencies:` / `Dev dependencies:`; it does not install npm packages. After each `add`, install every reported dependency not already present. Globally register all installed `src/styles/*.css` in `app.vue`, with `varo.css` first; loading only base or importing these files inside components is insufficient. See the [one-time Wevu Registry setup](/en/guide/shadcn-mode) for the full configuration.

## Preview mini-program artifacts in a browser

The private `@varo/weapp-web` package previews trusted compiled artifacts during development. It is unpublished and must not be a production UI dependency. Its Vite plugin compiles Wevu artifacts into `virtual:varo-native-artifacts`; the preview handles `wx` APIs and native elements. It runs generated JS, JSON, WXML, and WXSS through glass-easel's DOM backend without substituting H5 business components. Narrow windows scale the display while retaining the selected native viewport width. **The same-origin iframe is neither a security sandbox nor a WeChat client.** Do not load untrusted artifacts. Unsupported login, payment, and other capabilities fail without fabricated success.

Build and preview the production output manually:

```bash
pnpm exec turbo run build --filter=@varo/playground-weapp-preview
pnpm --filter @varo/playground-weapp-preview preview
```

The production preview defaults to `http://127.0.0.1:4182`; deployable files are in `apps/playground-weapp-preview/dist`. Use `pnpm test:e2e:web` below for deterministic browser regressions. The runner starts and cleans up its services, checking native artifact interactions, event counts, context, stream stop/resume, layout boundaries, and error recovery.

The repository lockfile records SDK versions. The CLI does not install those dependencies into external consumer projects. See [runtime evidence limits](#deterministic-e2e-and-evidence-boundaries).

The H5 and Mini Program documentation tabs share example groups, locale, theme, and device framing. Registered component and Primitive Mini Program examples run compiled Wevu artifacts with input, selection, validation, dynamic arrays, file selection, and error recovery. Expand **View code** for installation commands and native source. H5-only components are labeled.

`pnpm --filter @varo/docs dev` and `pnpm --filter @varo/docs build` prepare the native preview dependencies automatically. Docs serve the complete preview at `${DOCS_BASE}weapp-preview/`, with no separate preview server. Development uses artifacts prepared at startup; restart the docs development server after editing native demos or the preview runtime. Run `DOCS_PREVIEW_URL=http://localhost:5173/ pnpm --filter @varo/docs smoke:native-preview` to check every registered scene, 320/390px layouts, and interaction regressions including both languages, light/dark themes, and form submission. For production previews, use the actual address, such as `http://localhost:4173/Varo/`, retaining any deployment subpath. Set `DOCS_PREVIEW_CASES=form-file-picker,form-array-en-dark` to run selected cases.

### Deterministic E2E and evidence boundaries

Private `@varo/e2e` is development tooling, excluded from Registry installs and the component runtime. Run E2E tests and structural contract checks separately:

```bash
pnpm --filter @varo/e2e exec playwright-core install chromium
pnpm build
pnpm test:contracts
pnpm test:e2e:web
pnpm test:e2e:weapp
```

The Web suite covers H5 and glass-easel preview; the Weapp suite uses a headless host for native compiled artifacts. Neither uses models or retries. Missing cases or targets, failures, and unexpected skips reject acceptance. Each run writes a unique `apps/e2e/.e2e/runs/<run-id>/run.json`, with screenshots and framework reports in the same run directory; reports are never reused. Legacy native smokes and capture entrypoints require separate host validation.

The native suite uses `@weapp-vite/miniprogram-automator`. Headless is not a WeChat client: it provides no real pixels, keyboard input, or touch geometry, and cannot fully observe every `rich-text` surface. Read rendered text from the rendered tree, not application state; validate unobservable behavior on a supported host.

The native-slot configuration above uses WeChat's default attached setup. It does not establish created-setup or other-profile runtime support. Browser previews and compiled artifacts do not establish IDE/device behavior or final native visuals. Same-origin previews execute trusted artifacts and are not security sandboxes.

`pnpm test:e2e:devtools` requires authenticated WeChat DevTools and a valid local AppID. Run `pnpm --filter @varo/playground-weapp build`, open `apps/playground-weapp/devtools/build` with the DevTools `cli auto` command, and set `WECHAT_AUTOMATION_ENDPOINT` to the corresponding local WebSocket URL (for example, `ws://127.0.0.1:9422`). Ensure the IDE has compiled the latest artifacts. Tests verify project identity and reset the page stack with `reLaunch` without forcing recompilation or clearing application storage.

Other native hosts require their vendor IDEs, SDKs, toolchains, and signing. Supply real credentials; compilation and artifact checks do not replace simulator or device validation.

`pnpm check:full` checks source projections and architecture, then runs repoctl's basic checks and build, structural contracts, runner negative controls, real E2E, isolated consumers, and native profile artifact checks. Missing host prerequisites do not count as passing.

## Local Devframe MCP

Private `@varo/devtools` provides workspace tools through the Devframe stdio adapter, with no HTTP interface or shared state. It is not a production dependency. Use Node 24.22.1 or newer in the Node 24 line, or Node 26.12.1 or newer, satisfying both the root and devtools manifests. The private MCP tools do not support Node 22. After installing the workspace with its declared pnpm version, launch it from the repository root:

```bash
# Read-only by default: Block catalog/manifests/source and installation plans
node packages/devtools/src/cli.ts
# Explicitly enable fixed preview/check/E2E commands, not arbitrary shell execution
node packages/devtools/src/cli.ts --allow-execution
```

An MCP client launches the process and keeps its stdin/stdout connection open. Tools are `varo_blocks_list`, `varo_blocks_get`, `varo_blocks_source`, `varo_install_plan`, `varo_preview_open`, `varo_checks_run`, `varo_e2e_run`, and `varo_evidence_read`. Read-only install planning reuses CLI profile, dependency, and conflict checks without copying files or installing npm dependencies.

Execution accepts only fixed enums: preview `h5` / `weapp-preview`, check `generated` / `architecture`, and E2E suite `web` / `weapp` / `devtools`. Previews bind loopback only; request cancellation or server shutdown cleans up owned processes. A successful E2E MCP call is not a passing test verdict: inspect the returned `status` and `exitCode`.

`varo_evidence_read` accepts only a `runId` created by that server session and artifact kind `run` / `report`. Arbitrary paths, foreign-session runs, and modified evidence are rejected. Responses are capped at 256 KiB. Larger framework reports can be registered as run evidence up to 16 MiB, but oversized reads are rejected while the `run` summary remains readable.

## Engineering notes

- Keep docs, playgrounds, and packages in the monorepo
- Consume public package entries or installed Registry source, not private TypeScript paths inside packages
- Author in `registry/components/**/*` and `registry/themes/**/*`; `pnpm sync:registry` generates package, playground, and docs source projections, while `pnpm check:generated` / `pnpm check:architecture` enforce drift and boundaries

## Dependency compatibility

- Keep `weapp-vite` and `wevu` aligned; native consumer compatibility is declared in [`@varo-ui/weapp` peer dependencies](https://github.com/daguanren21/Varo/blob/main/packages/ui-weapp/package.json).
- Resolve exact versions from manifests and lockfiles; validate the selected profile after dependency changes.
