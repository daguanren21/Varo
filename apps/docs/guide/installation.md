# 安装指南

## 推荐接入路径

- **自建组件库**：优先用 [shadcn 式 Registry 模板](/guide/shadcn-mode#ui-kit)。微信 React 和 Wevu 结合 `weapp-tailwindcss`、`weapp-stylex`；Vue 3 H5 使用 Web 构建入口。
- **直接使用成品**：不想自己维护组件库时，选下方的 H5 组件、Wevu SFC 或[微信小程序 React 组件](#weapp-react)。
- `@varo-ui/headless` 只提供平台无关的状态、事件和受控状态约定；DOM、焦点和页面滚动锁定由 H5 处理
- 原生工程使用 `weapp-vite` + `wevu` + Tailwind CSS v4 + `weapp-tailwindcss`，无需用 Vue 渲染器模拟小程序

Node 与 pnpm 要求以仓库根目录 [`package.json`](https://github.com/daguanren21/Varo/blob/main/package.json) 的 `engines`、`packageManager` 为准；原生依赖须满足 `@varo-ui/weapp` 的 `peerDependencies`。

## 初始化项目

```bash
pnpm dlx create-weapp-vite@latest varo-app
cd varo-app
pnpm install
```

## 官方 UI 封装

```bash
# H5
pnpm add vue @varo-ui/h5 @varo-ui/theme
# 原生 Wevu 工程（二选一，不需要为渲染额外安装 Vue）
pnpm add wevu @varo-ui/weapp @varo-ui/theme
pnpm add -D weapp-vite
# 仅用于 Markdown、文本节奏与会话版本 helper
pnpm add @varo-ui/ai
```

H5 从正式入口导入组件，并在应用入口加载样式：

```ts
import { VButton } from '@varo-ui/h5'
import '@varo-ui/h5/style.css'
```

H5 公共入口为包根、`/primitives`、`/style.css` 和 `/source/style.css`；最后一个仅用于 CSS，不能导入 TypeScript 组件。需要修改组件时使用 Registry，不要依赖包内源码路径。

`@varo-ui/weapp` 包根导出原生 Wevu SFC，也可以直接导入单个文件：

```ts
import VButton from '@varo-ui/weapp/components/v-button.vue'
```

这些 SFC 必须经过原生编译，不能作为 Vue Parts 挂载到浏览器。使用 npm 包时，先创建本地样式入口 `src/package.css`：

```css
@import '@varo-ui/weapp/style.css';
```

再把这个本地文件注册到现有 `weapp` 配置中，保留工程原有的 Tailwind 选项。不要把 `node_modules` 绝对路径直接作为 `weapp.styles.source`，编译器会忽略它：

```ts
import { defineConfig } from 'weapp-vite/config'

export default defineConfig({
  weapp: {
    srcRoot: 'src',
    platform: 'weapp',
    styles: [
      { source: 'package.css', include: 'app.vue' },
      { source: 'styles.css', include: 'app.vue' },
    ],
  },
})
```

`src/styles.css` 的 Tailwind 入口见 [Wevu Registry 配置](/guide/shadcn-mode)。不要把包样式导入组件局部 WXSS。`@varo-ui/weapp/resolver` 的 `VaroResolver` 用于解析已安装到业务工程的 Registry SFC；它不会安装组件或替代全局样式接入。

### weapp-vite 7.12.2 的 pnpm 兼容配置 {#weapp-vite-pnpm-compatibility}

仅在项目仍固定使用 `weapp-vite` 7.12.2 时，在首次安装前将以下条目合入项目根目录的 `pnpm-workspace.yaml`。该版本的声明插件支持 Vue 语言工具 3.3，但上游依赖范围也会解析到 3.4。使用 [A2UI](../ai/agent-a2ui) 时，按 CLI 输出配套安装编译器和运行时，不要套用以下覆盖。

```yaml
overrides:
  weapp-vite@7.12.2>@vue/language-core: ~3.3.14
  weapp-vite@7.12.2>vue-tsc: ~3.3.14
  '@weapp-vite/volar@2.2.7>@vue/language-core': ~3.3.14
```

保留严格 peer 检查。升级编译器与 Wevu 时，重新核对是否仍需要这些覆盖。

## 微信小程序 React {#weapp-react}

使用 [weapp-vite 的 React 模板](https://vite.weapp.dev/integration/react) 和 `@weapp-vite/react` 宿主。将 `weapp.react.renderMode` 设为 `'dynamic'`，`tsconfig.json` 的 `jsx` 设为 `'react-jsx'`。此实验性入口只面向微信小程序函数组件与 Hooks，不需要 `react-dom`、Wevu 或 class 兼容层。

**自建组件库**：从[可编辑的 React 品牌按钮](/guide/shadcn-mode#ui-kit)开始，不需要 `@varo-ui/react`。如果希望以现有组件为底稿，可使用下方的源码安装命令。

**直接使用成品**：安装宿主和组件包，在 `src/app.css` 中写入 `@import '@varo-ui/react/style.css';`，或[按需导入](#weapp-react-on-demand)。

```bash
pnpm add react react-reconciler @weapp-vite/react @varo-ui/react
pnpm add -D @types/react miniprogram-api-typings weapp-vite
```

**可编辑源码**：改用以下命令并安装 CLI 列出的依赖。组件从 `src/components/ui/switch.tsx` 等本地文件具名导入。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有安装的 `./styles/varo-*.css`。不要同时加载包样式。

```bash
pnpm dlx @varo-ui/cli add --target weapp-react utils/react-page button switch form searchbar search-suggestions list tabs navbar tabbar pagination action-sheet dialog drawer toast
```

### 按需导入 {#weapp-react-on-demand}

只用少量组件时，可从 `@varo-ui/react/components/<条目名>` 具名导入。在全局 `src/app.css` 中只引入对应样式，**替代**整包 `style.css`。样式入口会引入基础主题和依赖样式；例如 `list` 已包含 `loading`。组件子路径不会自动加载 CSS。

```tsx
import { VButton } from '@varo-ui/react/components/button'
import { VList } from '@varo-ui/react/components/list'
```

```css
@import '@varo-ui/react/styles/button.css';
@import '@varo-ui/react/styles/list.css';
```

整包和子路径共享同一份组件与 Context。Registry 安装仍使用本地源码和本地样式。虚拟列表请保持 `items`、高度函数和 `renderItem` 引用稳定；表单把不依赖其他字段的渲染函数放在稳定位置，以便跳过无关字段的重绘。

### 数据与交互 Hooks {#weapp-react-hooks}

npm 从 `@varo-ui/react/hooks` 或单个入口（例如 `@varo-ui/react/hooks/use-request`）具名导入。源码项目按需安装，分别从 `src/hooks/use-*.ts` 导入，不必加载控件样式。页面生命周期与真机事件仍从 [page](#weapp-react-page) 导入。

```bash
pnpm dlx @varo-ui/cli add --target weapp-react hooks/use-request hooks/use-infinite-scroll hooks/use-pagination hooks/use-upload
```

- `useRequest(service)` 不自动发请求。`run(...参数)` 返回本次被接受的数据，失败、取消或过期时返回 `undefined`。读取 `data`、`loading` 和 `error`；`refresh()` 重放最近一次调用。`cancel()` 保留数据和参数，`reset()` 全部清空。
- `useInfiniteScroll(load, { initialCursor })` 的 `load(cursor)` 返回含 `items` 和 `nextCursor` 的页。`loadMore()` 合并并发加载，`retry()` 重试原操作，`refresh()` 成功才替换列表。`null` 或未推进的游标表示结束，`0` 和空字符串可作游标。切换查询时调用 `reset()` 再加载，或用新 `key` 重新挂载。`cancel()` 不删除已接收的行。
- 两者都接受应用提供的 Promise，或 `{ promise, abort }` 任务。替换、取消和卸载会停用旧结果；只有任务提供 `abort` 才会中断底层传输。请求失败保留上次成功的数据。应用负责鉴权、传输和重试策略。
- [usePagination](/components/pagination) 以 1 为起始页，`prev()`、`next()`、`goTo(page)` 与 `VPagination` 共用边界和拦截逻辑。[useUpload](/components/uploader) 为单个文件提供 `start()`、`retry()`、`cancel()`、`status` 和 `progress`。选择文件不自动上传。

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
      errorText={feed.error == null ? undefined : '重试'}
      onRetry={feed.retry}
      onLoad={feed.loadMore}
    >
      {feed.items.map((item, index) => <Text key={index}>{item}</Text>)}
    </VList>
  )
}
```

### 受控更新与实例方法 {#weapp-react-change-guard}

`VSwitch`、`VFavorite`、独立的 `VCheckbox`、`VInputNumber`、`VPagination`、`VPopup` 接受 `beforeChange(next, current)`。可返回布尔值或 `Promise<boolean>`。返回 `false`、抛错或拒绝时调用 `onReject(next, error?)`，不发变更事件。相同待处理值只检查一次；更新当前值、锁定或卸载会使旧结果失效。受控模式仍需父组件写回。弹层使用 `onVisibleChange`，其他控件使用 `onChange`。

`ref` 只能请求操作，不能绕开禁用、只读或拦截。开关、收藏和独立复选框使用 `toggle(checked?)`；分页使用 `prev()`、`next()`、`goTo(page)`；[弹层](/components/popup) 使用 `open()`、`close()`、`toggle()`；`FormInstance` 的 `submit(event?)` 和 `reset()` 与 `VForm` 渲染参数共用提交锁和校验。异步提交应等待 `submit()`。

### 高级通用组件 {#weapp-react-advanced}

在示例「管理 → 窗口与交互 → 组件体验」或 `pages/index/index?screen=advanced` 试用。npm 从 `@varo-ui/react` 具名导入；可编辑源码按需选择下列条目，在一次 `add` 中安装共用依赖：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react utils/react-page config-provider notify text-ellipsis transition virtual-list range date-time-picker picker-group tree-select cascader drag floating-bubble floating-panel fixed-nav share-sheet rate input-number uploader image-preview
```

- [全局配置](/components/config-provider)可嵌套，显式属性优先。结合[通知](/components/notify)、[文本展开](/components/text-ellipsis)和[过渡](/components/transition)使用；业务文案由应用提供。
- [日期时间范围](/components/date-time-picker)、[选择器组](/components/picker-group)、[双栏分类](/components/tree-select)、[搜索与异步级联](/components/cascader)不要求扩展宿主。自定义异步数据源需在应用侧处理权限和请求取消。
- [虚拟列表](/components/virtual-list)、[拖拽](/components/drag)、[悬浮球](/components/floating-bubble)、[浮动面板](/components/floating-panel)、[分享面板的微信转发按钮](/components/share-sheet)、手势评分和长按步进需要[宿主插件](#weapp-react-hosts)。组合示例只注册一次 `varoReactHosts({ maxDepth: 8 })`。自动计算窗口边界需要 `createReactPage`。
- [文件上传](/components/uploader)默认只选择文件。传入 `upload` 适配器后支持手动开始、进度、取消和失败重试，网络与鉴权由应用负责。[图片预览](/components/image-preview)启用 `zoomable` 后可双击、双指或用按钮缩放。

请在微信客户端额外检查触摸手势与父页面滚动、键盘与安全区、文件选择、转发回调。无头测试不会发送消息，也不能证明真机兼容性。

### React 页面入口 {#weapp-react-page}

使用 `Page(createReactPage(Settings))` 将函数组件注册为微信页面。以下示例采用 npm。可编辑源码项目从 `../../lib/varo-react-page` 导入 `createReactPage` 与 `useReactPage`，从 `../../components/ui/button`、`../../components/ui/switch` 分别导入控件。页面工具和组件必须使用同一个 React 运行时。

在 `src/pages/settings/view.tsx` 中声明视图：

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
      <VButton disabled={!enabled} onClick={() => setEnabled(false)}>关闭提醒</VButton>
    </>
  )
}
```

在 `src/pages/settings/index.ts` 中注册页面。保留同目录的 `index.json`（可为 `{}`），并将 `pages/settings/index` 加入应用的 `pages` 列表。`view.tsx` 对应编译器生成的 `index.wxml`。

```ts
import { createReactPage } from '@varo-ui/react/page'
import { Settings } from './view'

Page(createReactPage(Settings))
```

- `useReactPage()` 仅在该页面的 React 子树中可用，返回只读的 `query`、`visible`、`ready`。`query` 是 `onLoad` 参数的快照，值为字符串或 `undefined`，不会自动写入视图数据。路由输入不可信，使用前按业务规则校验。
- `visible` 在 `onShow` 后为真，在 `onHide` 后为假；`ready` 从首次 `onReady` 起保持为真。隐藏不卸载组件，返回时保留 Hooks 状态。可在 `visible && ready` 时挂载地图等原生资源。
- 每个页面实例只加载一次，有独立的根和事件树，在 `onUnload` 卸载。页面卸载或挂载失败后需通过导航打开新实例，不能在原实例上重调 `onLoad`。不要覆盖返回的生命周期或 `__weapp_vite_react_event`，也不要同时调用 `createReactMiniProgramRoot`。自管根的项目无需安装 `utils/react-page`，也不能在自管根中使用这个 Hook。
- 使用[回到顶部](/components/back-top)或 `usePageScrollThreshold(px)` 时改为 `Page(createReactPage(Settings, { pageScroll: true }))`。默认不注册 `onPageScroll`；开启后由页面入口负责转发，请勿覆盖它。滚动位置按页面实例隔离，不写入 `useReactPage()` 的快照。
- [可编译示例](https://github.com/daguanren21/Varo/tree/main/apps/playground-react) 支持 `/pages/index/index?screen=library` 直达物品库，未识别的 `screen` 回到清单。

### 微信窗口与真机检查 {#weapp-react-window}

在 `createReactPage` 注册的页面内调用 `usePageWindow()`。npm 从 `@varo-ui/react/page` 导入；可编辑源码与页面入口一样，从 `../../lib/varo-react-page` 导入。无需开启 `pageScroll`。

```tsx
import { usePageWindow } from '@varo-ui/react/page'
import { Text } from '@weapp-vite/react'

export function WindowSize() {
  const info = usePageWindow()
  if (!info) { return null }
  return <Text>{`${info.windowWidth} × ${info.windowHeight} px`}</Text>
}
```

- `ReactPageWindow` 是只读快照。布局使用可用窗口的 `windowWidth`、`windowHeight`；`screenWidth`、`screenHeight` 是屏幕尺寸，`pixelRatio` 是设备像素比。`safeArea` 为相对竖屏左上角的 `left`、`top`、`right`、`bottom` 坐标，单位 px，不是四边内距。设备未提供时为 `null`。
- 首次读取前、页面隐藏、`wx.getWindowInfo` 不可用或读取失败时返回 `null`。回到前台时重新读取。页面内多个组件共享一个监听器，隐藏、卸载或最后一个订阅者退出时移除。宿主缺少成对的 `onWindowResize` / `offWindowResize` 时只在订阅或重新显示时读取。

在 **Varo 仓库根目录** 构建调试项目。使用有权限的 `WEAPP_APP_ID`，未设置时读取已忽略的 `apps/playground-weapp/project.local.json` 的 `appid`。不要将 AppID 写入示例源码或提交调试目录。

```bash
pnpm --filter @varo-ui/react build
pnpm --filter @varo/playground-react build:devtools
```

将 `apps/playground-react/devtools/build` 导入微信开发者工具。选择编译路径 `pages/index/index`、参数 `screen=device`，或从「管理 → 窗口与交互」进入。使用开发者工具的真机调试功能连接手机，再检查以下行为：

1. 对比窗口尺寸、像素比和安全区坐标。在支持调整大小的环境中跨过 600 px 宽度，布局应切换单列与双列，输入不丢失。
2. 分别使用键盘完成键和按钮确认输入；纯空白不能提交。切换应用再返回，检查输入和窗口尺寸。返回清单后，原有目的地应保持不变。
3. 添加物品至超过 6 件，填写目的地并保存。修改目的地但不保存，进入「管理 → 已保存清单」。检查[触底加载与下拉刷新](/components/list#weapp-react)只读取上次保存的数据，返回后未保存的修改仍在。
4. 断网后查看 [NetworkBar](/components/network-bar) 的离线提示并保存本机清单。重新连接后，检查提示自动消失。`useNetworkStatus()` 只反映设备连接，不保证服务可达。

普通构建可运行 `pnpm --filter @varo/playground-react build`，再运行 `pnpm --filter @varo/playground-react test:contracts`，无需 AppID。`build:devtools` 在独立目录生成 ES2018 调试产物，缩短局部变量名，保留函数名和换行。需要对照原始变量名时查看普通构建的 `dist/`。复查已有调试项目用 `pnpm --filter @varo/playground-react verify:devtools`。

两条路径都检查包体、执行 `wv doctor` 静态检查和无头交互测试。小程序运行时 API 告警会使检查失败。命令不会上传代码或连接手机，只有在手机上实际完成的步骤才算真机验证。

### 微信软键盘高度 {#weapp-react-keyboard}

在 `createReactPage` 注册的页面中，从 `@varo-ui/react/page` 或本地 `../../lib/varo-react-page` 导入 `useKeyboardHeight()`。Hook 本身不依赖宿主插件。

```tsx
import { useKeyboardHeight } from '@varo-ui/react/page'
import { Text } from '@weapp-vite/react'

export function KeyboardStatus() {
  const height = useKeyboardHeight()
  return <Text>{height == null ? '未上报' : `键盘高度：${height} px`}</Text>
}
```

- 仅使用微信 `wx.onKeyboardHeightChange` 上报的高度。`0` 表示收起；首次事件前、页面隐藏时或宿主缺少成对的监听与移除 API 时返回 `null`。同一可见页面共享监听，重复高度不会触发更新。返回前台后等待新事件。
- [VInput](/components/input#weapp-react)、[VTextarea](/components/textarea#weapp-react) 和 [VSearchbar](/components/searchbar#weapp-react) 还支持控件级 `onKeyboardHeightChange`。手动调整布局时可设 `adjustPosition={false}`，避免与系统上推叠加。
- 在「管理 → 窗口与交互」切换自动上推，聚焦并收起键盘，对比页面键盘高度与输入框最近一次上报。浏览器预览不模拟系统软键盘；聚焦、控件尺寸或窗口缩放不能代替高度事件。

### React 控件与事件 {#weapp-react-controls}

不要沿用静态 bridge 示例的 `static-bindings`。上游动态模板提供 `View`、`Text`、`Button`、`Input`；其他原生标签需要[宿主插件](#weapp-react-hosts)。默认宿主深度为 0–4（含文本），可用 Fragment 减少嵌套，或按需[增加动态模板深度](#weapp-react-depth)。

- `VInput`、`VInputNumber`、`VRadioGroup`（含 `VRadio`）用 `value` 或 `defaultValue`；`VCheckbox`、`VSwitch` 用 `checked` 或 `defaultChecked`。`onChange` 提供新值，受控时由父组件提交。`false`、`0`、空字符串都是有效的受控值。
- `varo add --target weapp-react segmented radio` 安装[分段选择器](/components/segmented)和[单选按钮组](/components/radio#weapp-react)。两者均支持带类型的选项数组，无需宿主插件。前者默认选择首个可用值，后者可以保持未选状态。
- 安装 `checkbox` 同时获得 [VCheckboxGroup](/components/checkbox#weapp-react)。用 `value` / `defaultValue` 传入数组，通过 `selectAllLabel`、`min`、`max` 和 `ref` 实现全选、数量限制和反选。示例「我的清单」演示了筛选后保留隐藏选项。
- 基础与展示：`VButton`、`VCard`、[VCell 与 VCellGroup](/components/cell#weapp-react)、`VBadge`、`VTag`、`VLoading`、`VProgress`、`VDivider`、`VSpace`。组件通过 `className` 和 `style` 接受定制；点击事件是宿主事件，不是 DOM 事件。
- [VSearchbar](/components/searchbar#weapp-react) 的 `onSearch` 由搜索按钮或键盘确认触发。键盘事件需要[宿主插件](#weapp-react-hosts)，用 `confirmType="search"` 显示搜索键。两条路径都提交已接受的值，不使用被父组件拒绝的草稿。清除先请求 `''` 再触发 `onClear`；`onCancel` 不改值。
- `search-suggestions` 提供 [VSearchSuggestions 和 useSearchHistory](/components/search-suggestions)，已包含 [VHighlight](/components/highlight)。传入 `highlight` 可标记建议名称和说明中的匹配文字。面板在页面根部使用默认深度 4，无需宿主插件。应用显式调用 `record` 才会在内存中记录关键词，不会自动持久化。
- [VList](/components/list#weapp-react) 默认挂载时请求加载，并通过视口观察器检测列表末尾。`autoLoad="page"` 改用微信页面触底事件，适合与 `usePullDownRefresh` 配合。仅手动加载时，设 `immediate={false}` 和 `autoLoad={false}`。
- `VTabs` + `VTab` 使用 `active` / `defaultActive`，`VTabbar` + `VTabbarItem` 使用 `value` / `defaultValue`，选项按 `name` 区分。`VPagination` 页码从 1 开始，由 `pageCount` 限定。`VNavbar` 通过 `onClickLeft` / `onClickRight` 通知应用，不自动跳转。
- 交互逻辑共用 `@varo-ui/headless`。`@varo-ui/react/primitives` 提供 `useControllableValue`、`useNativeInput` 和供单行、多行输入共用的 `useTextField`。

`VForm` 校验后调用 `onSubmit` 或 `onFailed`，参数包含 `values`、`errors` 和可选宿主 `event`。用渲染函数取得 `submit`、`reset` 和 `submitting`，不依赖原生 `<form>`。字段通过 `VFormItem` 注册；提交期间禁用编辑并等待异步回调。规则可指定 `trigger: 'change'` 在编辑时校验；`validateOnChange` 让每次编辑都检查该字段的全部规则。

```tsx
import { VButton, VForm, VFormItem, VInput } from '@varo-ui/react'

export function AddItem({ add }: { add: (name: string) => Promise<void> }) {
  return (
    <VForm initialValues={{ name: '' }} onSubmit={({ values }) => add(values.name)}>
      {({ submit, submitting }) => (
        <>
          <VFormItem<string> name="name" label="物品名称" required>
            {({ value, onChange, disabled, invalid }) => (
              <VInput value={value ?? ''} onChange={onChange} disabled={disabled} invalid={invalid} />
            )}
          </VFormItem>
          <VButton onClick={submit} loading={submitting}>加入清单</VButton>
        </>
      )}
    </VForm>
  )
}
```

### React 平铺选择与显示设置 {#weapp-react-preferences}

用 [VSelector](/components/selector) 将单选或多选项直接排在页面上。需要开关、单选和只读行时，使用[设置面板](/blocks/application-blocks#settings-panel-react)。面板只提供可编辑源码，已包含 `VSelector` 和 `VSwitch`。

- **npm**：从 `@varo-ui/react` 具名导入 `VSelector`，在 `src/app.css` 中写入 `@import '@varo-ui/react/style.css';`。从 `@varo-ui/react/page` 导入 `createReactPage`。
- **可编辑源码**：只需选择控件时执行 `pnpm dlx @varo-ui/cli add --target weapp-react selector utils/react-page`。需要面板时改用下方命令：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/settings-panel utils/react-page
```

两种方式都要按[微信 React 接入说明](#weapp-react)启用动态渲染。源码项目另行安装 CLI 列出的依赖，在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。按[页面入口](#weapp-react-page)将示例放在对应页面的 `view.tsx`，在同目录 `index.ts` 注册 `Page(createReactPage(SelectorDemo))` 或 `Page(createReactPage(SettingsPanelDemo))`。源码项目从 `../../lib/varo-react-page` 导入 `createReactPage`。

在页面根部用 Fragment 并列放置时，`VSelector` 的宿主深度不超过 3，`SettingsPanel` 不超过 4（含原始文本 `#text`）。默认[模板深度 4](#weapp-react-depth) 即可，无需宿主插件。嵌入卡片等容器时还要计入外层宿主节点。

在 [React 示例](https://github.com/daguanren21/Varo/tree/main/apps/playground-react)的 `/pages/index/index` 试用：

1. 打开「管理 → 显示设置」。切换「只看未备齐」，将「物品列表」从「前 4 件」改为「全部」。
2. 在「顶部摘要」中选择「出行方式」「行程天数」「待备齐数」「打包进度」，至少保留一项。点「返回」丢弃草稿，重新进入后可看到上次应用的值。
3. 再次修改后点「应用设置」，对比清单顶部和物品列表。清单上的「只看未备齐」快捷开关也会更新同一设置。选择「前 4 件」且符合筛选的物品超过 4 件时，点「查看其余」会切到「全部」。
4. 「恢复默认」只重置草稿，仍需点「应用设置」才生效。设置只影响当前页面实例的显示，不改变物品勾选，也不写入已保存清单。卸载页面后设置重置。

### React 步骤向导与快速设置 {#weapp-react-wizard}

按[微信 React 接入说明](#weapp-react)启用动态渲染。自定义每一步的内容时用 [VWizard](/components/wizard)。需要现成的说明页或带字段的表单时，选择[引导流程](/blocks/application-blocks#onboarding-flow-react)或[分步表单](/blocks/application-blocks#step-form-react)。这两个 Block 只提供可编辑源码，都已包含 `VWizard`。

- **npm**：从 `@varo-ui/react` 具名导入 `VWizard`，从 `@varo-ui/react/page` 导入 `createReactPage`，在 `src/app.css` 中写入 `@import '@varo-ui/react/style.css';`。
- **可编辑源码**：单独安装向导用 `pnpm dlx @varo-ui/cli add --target weapp-react wizard utils/react-page`，从 `../../components/ui/wizard` 导入。需要两个 Block 时改用下方命令，一次安装共享依赖：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/onboarding-flow blocks/step-form utils/react-page
```

源码项目需另行安装 CLI 列出的依赖。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。从 `../../lib/varo-react-page` 导入 `createReactPage`，从 `../../components/blocks/onboarding-flow` 和 `../../components/blocks/step-form` 分别导入 `OnboardingFlow` 和 `StepForm`。

各示例是独立页面。按[页面入口](#weapp-react-page)将对应的 `view.tsx` 和 `index.ts` 放在同一目录，分别注册 `Page(createReactPage(WizardDemo))`、`Page(createReactPage(OnboardingFlowDemo))` 或 `Page(createReactPage(StepFormDemo))`。示例在页面根部使用默认[模板深度 4](#weapp-react-depth)（含原始文本 `#text`），不需要宿主插件。普通文本字段不设 `maxLength`；要限制长度时，在构建配置中注册一次[宿主插件](#weapp-react-hosts) `varoReactHosts()`。

在 [React 示例](https://github.com/daguanren21/Varo/tree/main/apps/playground-react)的 `/pages/index/index` 试用：

1. 从「我的清单 → 管理 → 快速设置」进入。输入目的地和行程天数（1–30 的整数）。试填 `31`，再改为 `3` 后点「下一步」。
2. 在「高铁」「飞机」「自驾」中选择出行方式，切换「只看未备齐」。从导航栏打开「使用说明」，用「上一步」「下一步」浏览。关闭或读完说明都会回到原来的草稿，不记录阅读状态。
3. 核对内容后点「返回」丢弃修改，重新进入对比。再次填写并点「应用到清单」，在清单上检查行程和物品筛选。
4. 应用不会覆盖已保存的清单。需要保留行程时，另点「保存清单」。「只看未备齐」只影响当前页面的显示，不随清单保存。

### React 资料卡片与编辑 {#weapp-react-profile}

[资料卡片](/blocks/profile-edit#profile-card-react)和[编辑表单](/blocks/profile-edit#profile-edit-react)只提供可编辑源码，不从 `@varo-ui/react` 导入。按[微信 React 接入说明](#weapp-react)启用动态渲染，在新项目中一起安装两个 Block 和页面工具：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/profile-card blocks/profile-edit utils/react-page
```

安装 CLI 列出的依赖。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。

- `ProfileCard` 单独使用只需内置宿主。`ProfileEdit` 的 `maxLength` 和 `textarea` 需要[宿主插件](#weapp-react-hosts)。在 `weapp-vite.config.ts` 中用 `import { varoReactHosts } from './src/lib/varo-react-weapp-vite.ts'` 导入随源码安装的插件，在 `weapp.compilerPlugins` 中注册一次 `varoReactHosts()`。两个 Block 在页面根部使用默认[深度 4](#weapp-react-depth) 即可。
- 将 [ProfileDemo](/blocks/profile-edit#profile-edit-react) 放在 `src/pages/profile/view.tsx`。按[页面入口](#weapp-react-page)在同目录 `index.ts` 从 `../../lib/varo-react-page` 导入 `createReactPage`，注册 `Page(createReactPage(ProfileDemo))`。

在 [React 示例](https://github.com/daguanren21/Varo/tree/main/apps/playground-react)进入「添加物品 → 出行补给 → 会员中心 → 设置 → 编辑资料」。保留虚构号码 `00000000000`，修改姓名和城市，分别试用取消和保存。两者都返回资料卡片，只有保存会更新资料。退出「出行补给」后重置，无需真实手机号或微信资料授权。

### React 登录演练 {#weapp-react-login}

[登录表单](/blocks/build-your-own#login-form-react)只提供可编辑源码，不从 `@varo-ui/react` 导入。按[微信 React 接入说明](#weapp-react)启用动态渲染，在新项目中安装表单和页面工具：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/login-form utils/react-page
```

1. 安装 CLI 列出的依赖。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。
2. 原生密码掩码和键盘确认需要[宿主插件](#weapp-react-hosts)。在 `weapp-vite.config.ts` 中用 `import { varoReactHosts } from './src/lib/varo-react-weapp-vite.ts'` 导入，在 `weapp.compilerPlugins` 中注册一次 `varoReactHosts()`。表单放在页面根部时，默认[深度 4](#weapp-react-depth) 即可（含原始文本 `#text`）。
3. 将 [LoginDemo](/blocks/build-your-own#login-form-react) 放在 `src/pages/login/view.tsx`，从 `../../components/blocks/login-form` 具名导入 `LoginForm`。按[页面入口](#weapp-react-page)在同目录 `index.ts` 从 `../../lib/varo-react-page` 导入 `createReactPage`，注册 `Page(createReactPage(LoginDemo))`。

在 [React 示例](https://github.com/daguanren21/Varo/tree/main/apps/playground-react)进入「添加物品 → 出行补给 → 会员中心 → 登录演练」。只用虚构号码 `00000000000` 和示例文字 `demo`，不要输入真实信息。页面不验证密码、不登录、不保存输入。

- 「记住我」初始关闭。输入 `demo` 后点「忘记密码？」查看帮助，密码框会清空。重新输入，打开开关后用键盘确认，完成提示只反映提交时的选择。
- 从预填号码删掉一个 `0`，再输入 `demo` 并点提交。页面会拒绝其他号码；补回 `0`，重新输入 `demo` 后重试。

### React 价格、倒计时与选购 {#weapp-react-commerce}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react price countdown
```

这两项仅使用 `@weapp-vite/react` 内置宿主，不需要编译扩展。[VPrice](/components/price) 用 `price` 接收元或用 `cents` 接收整数分，二选一。[VCountDown](/components/countdown) 的 `time` 以毫秒计，`useCountDown` 可用于自定义显示。试用示例「寄存演练 → 费用试算」；是否真正享受优惠由业务端判定。

[商品卡片](/components/product-card)的 `price` 传元、`cents` 传整数分；[商品列表](/components/product-card#product-list)的数据字段 `item.price` **固定传整数分**。例如 ¥12.99 写作 `<VProductCard title="水杯" price="12.99" />`，列表里则写 `price: 1299`。

分类多选用 [blocks/retail-category](/components/product-card#retail-category)，已包含商品列表。还需要搜索和购物车入口时，直接执行 `varo add --target weapp-react blocks/retail-home` 安装[零售首页](/components/product-card#retail-home)，无需另装分类。两者仅提供可编辑源码，使用 `varoReactHosts({ maxDepth: 8 })`。在「添加物品 → 出行补给」搜索商品，再勾选分类；分类与「筛选」抽屉共用已应用的选择。

用 `varo add --target weapp-react product-gallery` 安装[商品图集](/components/product-gallery)，在页面根部使用时注册[宿主插件](#weapp-react-hosts) `varoReactHosts()`。需要数量和加购操作时，直接安装 [blocks/retail-product-detail](/components/product-gallery#retail-product-detail)，已包含图集。详情 Block 只提供可编辑源码，将同一个插件改为 `varoReactHosts({ maxDepth: 8 })`。

用 `varo add --target weapp-react cart-item` 安装[购物车商品行](/components/cart-item)。带图的单行放在页面根部时，`varoReactHosts()` 的默认深度 4 即可。需要全选、库存修正与结算试算时，直接安装 [blocks/retail-cart](/components/cart-item#retail-cart)，已包含商品行。该 Block 只提供可编辑源码，使用 `varoReactHosts({ maxDepth: 8 })`。

用 `varo add --target weapp-react address-card` 安装[收货地址卡](/components/address-card)。单独使用无需宿主插件，默认掩码显示电话。需要核对配送、运费和优惠时，直接安装 [blocks/retail-checkout](/components/address-card#retail-checkout)。该 Block 只提供可编辑源码，已包含地址卡，使用 `varoReactHosts({ maxDepth: 8 })`。提交回调收到的是原始地址，不是掩码文本。

多地址选择和编辑可从 `@varo-ui/react` 导入 [VAddressList](/components/address-list) 和 [VAddressEdit](/components/address-edit)，或用 `varo add --target weapp-react address-list address-edit` 一起安装源码。两者都需要动态渲染，在 `weapp-vite.config.ts` 中只注册一次[宿主插件](#weapp-react-hosts) `varoReactHosts({ maxDepth: 8 })`。列表默认掩码显示电话，表单显示完整号码，只向获授权的用户开放。

用 `varo add --target weapp-react order-card` 安装[订单卡片](/components/order-card)。带缩略图的卡片放在页面根部时，注册 `varoReactHosts()` 即可。需要状态筛选和逐单授权时，直接安装 [blocks/retail-order-list](/components/order-card#retail-order-list)。该 Block 只提供可编辑源码，已包含订单卡片，使用 `varoReactHosts({ maxDepth: 8 })`。在「添加物品 → 出行补给 → 示例订单」可查看本地记录。

用 `varo add --target weapp-react member-card` 安装[会员卡片](/components/member-card)。需要按订单状态、地址和优惠券等入口分配权限时，直接安装 [blocks/retail-profile](/components/member-card#retail-profile)。该 Block 只提供可编辑源码，已包含会员卡片。两者放在页面根部时均使用默认深度 4，无需宿主插件。在「添加物品 → 出行补给 → 会员中心」可查看本地示例。

用 `varo add --target weapp-react goods-nav submit-bar` 安装[商品导航](/components/goods-nav)和[结算栏](/components/submit-bar)。单独使用这两个组件无需扩展宿主。`VSubmitBar` 与 `VPrice` 使用相同的金额单位。

用 `varo add --target weapp-react coupon` 安装单张[优惠券](/components/coupon)，或直接安装 [blocks/retail-coupons](/components/coupon#retail-coupons) 获取可编辑的优惠券列表。两者使用内置宿主。应用负责判定资格，并将抵扣后的金额传给结算栏。

用 [VPriceBreakdown](/components/price-breakdown) 展示带折扣的金额明细。合计由应用单独传入。订单与支付记录可安装 [blocks/retail-receipt](/components/price-breakdown#retail-receipt)，操作必须逐项授权。

单条评价用 [VReviewCard](/components/review-card)，只需内置宿主。商品评价列表和受控草稿使用 [blocks/retail-reviews](/components/review-card#retail-reviews)，为原生多行输入注册 `varoReactHosts()`。

用 [VFavorite](/components/favorite) 在商品行或详情中切换收藏，不需要宿主插件。可编辑的 [blocks/retail-wishlist](/components/favorite#retail-wishlist) 复用商品行，查看、移除和加购分别授权。

用 [VCompareBar](/components/compare-bar) 展示比较清单，配合 [blocks/retail-comparison](/components/compare-bar#retail-comparison) 按字段逐项比较商品。两者使用内置宿主，比较清单与收藏、购物车相互独立。

用 [blocks/retail-filters](/blocks/retail-tools#retail-filters) 在抽屉中编辑排序、分类、价格和库存条件。应用接受草稿后再更新商品结果。

在示例「添加物品 → 出行补给」点商品标题，调整数量后点「加入并查看」。在「购物车」中勾选商品、调整数量，再点「试算 → 核对配送」。示例只操作本地数据，不会下单或付款。如果同时需要列表、详情、购物车和结算确认，将 `blocks/product-list`、`blocks/retail-product-detail`、`blocks/retail-cart` 和 `blocks/retail-checkout` 放在同一条 `add` 命令中，共用深度为 8 的宿主插件，避免重复写入共享依赖。

### React 订单筛选 {#weapp-react-order-filter}

[OrderFilter](/blocks/order-filter#order-filter-react) 只提供可编辑源码，不从 `@varo-ui/react` 导入。按[微信 React 接入说明](#weapp-react)启用动态渲染，在新项目中安装筛选器和页面工具：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/order-filter utils/react-page
```

安装 CLI 列出的依赖。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。把 [OrderFilterDemo](/blocks/order-filter#order-filter-react) 放在 `src/pages/orders/view.tsx`，按[页面入口](#weapp-react-page)在同目录 `index.ts` 从 `../../lib/varo-react-page` 导入 `createReactPage`，注册 `Page(createReactPage(OrderFilterDemo))`。

筛选器放在页面根部时，默认[模板深度 4](#weapp-react-depth)（含原始文本 `#text`）即可，无需宿主插件。还需要[订单列表](/components/order-card#retail-order-list)时，在同一条命令中加上 `blocks/retail-order-list`，按列表要求注册一次 `varoReactHosts({ maxDepth: 8 })`。筛选金额用元，订单总额用整数分。上下限分别用 `Math.round(amount * 100)` 转换，包含两个端点。

在 [React 示例](https://github.com/daguanren21/Varo/tree/main/apps/playground-react)打开「添加物品 → 出行补给 → 示例订单 → 筛选订单」。勾选多个状态并调整金额，取消会保留原列表，只有应用才提交草稿。进入「订单统计」查看相同的结果。多选时两处都隐藏单状态快捷选项；清空状态或只选一个并应用后，快捷选项恢复，切换状态保留金额范围。退出示例订单抽屉后清除筛选。示例只使用本地数据，不请求网络、不付款。

### React 移动运营与模拟发货 {#weapp-react-operations}

[MobileOperations](/blocks/mobile-operations#mobile-operations-react) 只提供可编辑源码，不从 `@varo-ui/react` 导入。按[微信 React 接入说明](#weapp-react)启用动态渲染，在新项目中安装工作台和页面工具：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/mobile-operations utils/react-page
```

安装 CLI 列出的依赖。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。将[本地审核示例](/blocks/mobile-operations#mobile-operations-react)的 `view.tsx` 和 `index.ts` 放在 `src/pages/mobile-operations/`，按[页面入口](#weapp-react-page)注册 `pages/mobile-operations/index`。这个独立页面使用内置宿主支持的 `VInput` 和 `VButton`，放在页面根部时默认[模板深度 4](#weapp-react-depth)（含原始文本 `#text`）即可，无需宿主插件。

要试用发货流程，请在 [React 示例](https://github.com/daguanren21/Varo/tree/main/apps/playground-react)的 `/pages/index/index` 打开「添加物品 → 出行补给 → 示例订单 → 发货工作台」：

1. 工作台继承[订单筛选](#weapp-react-order-filter)中已应用的状态和金额范围，每页最多 2 笔。可按订单号或商品名搜索，再选「全部状态 / 待发货 / 待收货」和「全部件数 / 单件 / 多件」。若找不到目标订单，先返回示例订单清除限制。
2. 从初始订单开始，搜索 `DEMO-03` 或「口袋晴雨伞」，打开详情。先点「模拟发货」，查看拒绝原因，订单仍为「待发货」。再点「核对商品」和「模拟发货」，订单变为「待收货」。
3. 返回示例订单，在列表和「订单统计」中切到「待收货」查看结果。关闭示例订单，进入「会员中心」核对计数：「待发货」从 1 变为 0，「待收货」从 1 变为 2。

示例不实际发货、不付款、不保存订单变更。离开「出行补给」后重置。

### React 结果与时间线 {#weapp-react-outcomes}

从 `@varo-ui/react` 导入 [VResult](/components/result) 展示单次结果，用 [VTimeline](/components/timeline) 展示有序记录。选择[源码安装](#weapp-react)时，可执行 `varo add --target weapp-react result timeline`。如果需要按记录授权查看详情和重试，改用 `varo add --target weapp-react result blocks/status-timeline`。这个[状态时间线 Block](/blocks/application-blocks#status-timeline) 仅提供源码，已包含时间线和按钮。

三者直接放在页面根部时都适用默认[模板深度 4](#weapp-react-depth)（含原始文本 `#text`），无需宿主插件。额外容器、自定义图标、子内容和操作插槽里的宿主节点都要计入深度。

在 [React 示例](https://github.com/daguanren21/Varo/tree/main/apps/playground-react)中试用：

- 从 `/pages/index/index` 进入「管理 → 已保存清单」（`/pages/saved/index`），对比未保存和保存后的读取结果。清单只保存在本机。
- 「添加物品 → 出行补给 → 购物车 → 试算 → 核对配送 → 选择收货地址 → 确认本地试算 → 查看试算过程」。也可从 `/pages/index/index?screen=library` 进入物品库。先添加商品并在购物车勾选，再试算。选择自提柜免运费，选择示例酒店加收 3 元运费。此流程不请求网络、不下单、不扣款。

### React 统计数值、摘要看板与条形图 {#weapp-react-statistics}

单个数值可从 `@varo-ui/react` 具名导入 [VStatistic](/components/statistic)，或用 `varo add --target weapp-react statistic` 安装源码。[摘要看板](/blocks/application-blocks#summary-dashboard-react)与[条形图](/blocks/data-workspace#metrics-chart-react)只提供可编辑源码。一起使用时执行以下命令，已包含 `VStatistic` 和 `VButton`：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/summary-dashboard blocks/metrics-chart utils/react-page
```

安装 CLI 列出的依赖，在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。按[页面入口](#weapp-react-page)注册视图。将两个 Block 用 Fragment 并列放在页面根部，默认[模板深度 4](#weapp-react-depth)（含原始文本 `#text`）即可，无需宿主插件。

[示例订单列表](/components/order-card#retail-order-list)与统计页共用同一组筛选项。若也安装了 `blocks/retail-order-list`，可从 `src/components/blocks/retail-order-list` 具名导入 `retailOrderFilters` 数组，将每项的 `{ value, label }` 映射为看板的 `{ id: value, label }`。

在 [React 示例](https://github.com/daguanren21/Varo/tree/main/apps/playground-react)中打开「添加物品 → 出行补给 → 示例订单 → 订单统计」：

1. 未多选状态时，可在「全部、待付款、待发货、待收货、已完成、售后中」之间切换。合计只统计符合[订单筛选](#weapp-react-order-filter)中状态和金额条件的示例订单，不代表实付或退款金额。
2. 条形图按订单比较商品件数，不是金额。点「查看」在对应条目中查看订单记录，按钮变为「已选」。
3. 返回示例订单列表，当前筛选保持不变。示例订单和统计操作只在本地内存中，不持久化，重载后重置。

### React 数据表格 {#weapp-react-table}

`varo add --target weapp-react table` 安装 [VTable](/components/table)。普通表格可直接排序和勾选。宽表设置 `scrollX` 时需要下节的宿主插件；该选项只让当前表格横向滚动，不改变索引列表或下拉刷新的滚动方向。

### React 原生宿主插件 {#weapp-react-hosts}

以下组件和按需启用的 [RobotChat](/components/robot-chat#weapp-react) 需要在项目的 `weapp-vite.config.ts` 中注册 `varoReactHosts()`。只有机器人页面需要配置微信第三方插件。[ThemeProvider](/guide/theme#weapp-react) 可直接使用。

普通 [VInput](/components/input#weapp-react) 的输入、清除和搜索栏按钮无需插件。使用焦点、确认、键盘高度事件、原生键盘设置、`focus`、`autoFocus`、`ariaLabel`、`maxLength` 或密码掩码时需注册插件。源码安装已带上插件文件，注册仍由项目负责。

以下配置适用于源码放在 `src/` 的**微信小程序构建**。顶层 `define` 影响本次构建的全部模块，让 React 使用非 DOM、非 Node 的错误处理和定时器路径。不要把这组替换应用到 H5 或 Node 构建。`appPrelude` 通过 `usage` 按需绑定 React 需要的 `performance` 和 `AbortController`。已有 Web Runtime 配置时保留业务所需的其他 `targets`。不需要模板扩展时，仅省略 `varoReactHosts` 的导入及 `compilerPlugins`。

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

使用 **Registry 源码** 时，把第一行的导入路径换成 `./src/lib/varo-react-weapp-vite.ts`。保留 `.ts` 供原生配置加载器解析。源码插件在 Node 中读取编译资产，按 CLI 提示安装 `@types/node`，检查配置文件类型时启用 `noEmit` 和 `allowImportingTsExtensions`；若限制了 `compilerOptions.types`，在构建配置的类型列表中加入 `node`。插件只在构建时扩展微信动态模板，不要在页面里导入，也不要重复注册。模板不兼容时检查编译器版本；出现 `Unsupported host: varo-…` 时检查插件是否生效并重新构建。

- `VImage` 使用原生 `image`；`fit` 映射到微信 `mode`，`onLoad` / `onError` 收到宿主事件。`VTextarea` 的 `value` / `onChange` 保留换行，支持 `maxLength`、`showWordLimit`、`clearable` 和 `autoHeight`。
- [VSwiper 与 VSwiperItem](/components/swiper) 直接渲染微信轮播，支持受控索引、自动播放、循环和 `ref` 导航。可在示例「杭州漫步」中左右滑动插画切换区域。
- `varo add --target weapp-react image-preview` 安装 [VImagePreview](/components/image-preview) 和图片、轮播、图标依赖。在「杭州漫步」点插画进入全屏图集，预览翻页不会改变已选地点。
- `varo add --target weapp-react image-picker` 安装 [VImagePicker](/components/image-picker) 和全屏预览依赖。「行程设置 → 资料夹 → 照片」可从相册、相机或会话选图。选图只返回临时路径，不上传文件。
- [VRange](/components/range) 默认用原生 `slider`；`range` 模式使用双滑块，接收 `[下限, 上限]`。`min < max`，正数 `step` 必须整除区间。小数转换为整数刻度，精度不够或刻度过多会抛出 `RangeError`。`onChanging` 预览，`onChange` 在松手时提交。`VSwipeCell` 用 `leftWidth` / `rightWidth` 设置操作区宽度，`value={null}` 表示受控关闭。
- `VPullRefresh` 用原生 `scroll-view` 的刷新事件；应用在请求期间设置 `loading`，结束后复位。`VElevator` 接受 `{ title, items }` 分组，使用 `activeIndex` / `onChange` 同步分组标题。索引和画布建议直接放在页面顶层。
- `VSignature` 使用微信 Canvas 2D；通过 `onChange` 获取归一化笔迹，`showHistory` 开启撤销和重做。画布不可用时调用 `onError`。`VMap` 要求 `mapId`、`latitude`、`longitude`；定位默认关闭，地图服务和授权由应用负责。

### 动态模板组合深度 {#weapp-react-depth}

`Children omitted: maximum template depth` 表示下一层宿主节点无法显示。按渲染后的 `View`、`Text`、`Button`、输入控件和原始文本计算，从 `0` 开始；函数组件和 Fragment 本身不占层级。

先尝试去掉不必要的容器。如果需要在卡片中组合表单或在分组行内嵌套按钮，把[已有插件](#weapp-react-hosts)改为 `varoReactHosts({ maxDepth: 8 })`，不要注册第二次。只装了基础组件的源码项目可执行 `varo add --target weapp-react utils/react-host` 获取构建入口。

`maxDepth` 为 4–12 的整数。省略时保留编译器原有深度，不自动扩容；不能缩短编译器提供的模板链。增加深度会增大 WXML，选择满足实际页面的最小值。超出配置仍会显示截断诊断。机器人页面使用相同的深度，不会让其他页面依赖微信插件。

### React 文件、展示与快捷操作 {#weapp-react-files}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react uploader avatar watermark side-navbar fixed-nav popover date-picker
```

`uploader` 会安装 `file-type` 和 `icon`。`VUploader` 默认在点按时调用微信的 `wx.chooseMessageFile`，不读取文件内容，也不发起网络上传。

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

- `value` / `defaultValue` 是文件数组。选择结果保留 `name`、临时 `path`、`size` 和 `type`，初始状态是 `ready`。应用负责上传、持久化、权限和服务端校验；用 `status` 与 `progress` 回传状态。`VFileType` 和 `classifyFileType` 仅根据文件名或 MIME 提供展示信息。
- `maxCount` 限制总数，微信一次最多选择 100 个文件。`extension` 只适用于 `fileType="file"`。可用 `chooseFiles({ count, type, extension })` 接入自己的异步选择器，返回文件数组或 `null`。取消触发 `onCancel`，失败触发 `onError`。选择期间请保持受控列表和选择器引用稳定，替换任一引用、禁用或卸载组件会丢弃过期结果。
- `VIcon` 用 `name` 选择内置 SVG，也可传子节点。`VAvatar` 通过 HTTPS 背景图覆盖 `fallback`，不提供原生图片加载事件。`VAvatarGroup` 用 `items`、`max` 和 `overlap` 管理展示。`VWatermark` 的 `content` 是可见文本，不是安全措施。
- `VSideNavbar` / `VSideNavbarItem` 用 `value` 和 `name` 关联。`VFixedNav` 用 `navList`、`visible` 和 `onVisibleChange` 控制；`onSelect(item, index)` 不自动关闭或跳转。
- 将 `VPopoverTrigger`、`VPopoverContent` 和 `VPopoverClose` 放进 `VPopoverRoot`。用 `side` 和 `align` 设置浮层位置，组件不检测屏幕边缘。`VDatePicker` 单选时点按即触发 `onChange`，收起不回滚；多选与范围模式按确认提交。`VCalendar` 各模式均按确认提交。日期面板放在页面顶层，避免超过宿主深度。

### React 布局、导航与日期 {#weapp-react-layout}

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
        <VGridItem text={date || '选择日期'} onClick={() => setOpen(true)} />
        <VGridItem text="清除" disabled={!date} onClick={() => setDate('')} />
      </VGrid>
      <VCalendar visible={open} onVisibleChange={setOpen} value={date} onChange={setDate} />
    </>
  )
}
```

- `grid` 提供 `VGrid` / `VGridItem`。`layout` 提供 24 栏的 `VRow` / `VCol`，`gutter` 可传单值或 `[水平, 垂直]`。`VSafeArea` 默认处理底部，可用 `edges` 指定边；`VSticky` 通过 CSS 和 `offsetTop` 吸顶，不监听滚动。
- `VBreadcrumb` 只对可用的祖先项触发 `onSelect({ index, item })`，由应用决定如何跳转。`VIndicator` 的 `current` 和 `onChange` 从 0 开始。
- `VMenu` 的 `activeName={null}` 表示受控关闭，省略则由组件管理。`VMenuItem` 用 `name` 区分菜单，`value` 表示选项。重复点按已选项仍触发 `onSelect(value, option)` 并请求关闭，但不重复触发 `onChange`。
- `VCollapseItem` 的 `value` 是字符串。`VCollapse` 默认多选，使用字符串数组；`accordion` 模式用单个字符串，显式传入 `value={undefined}` 表示受控收起。非受控时用 `defaultValue`。
- `VCalendarCard` 点按即选，`VCalendar` 确认后才提交。`month` / `onMonthChange` 使用 `YYYY-MM`；未指定 `month` 或 `defaultMonth` 时，父组件更改 `value` 会切换到对应月份。日期和包含端点的 `minDate` / `maxDate` 使用 `YYYY-MM-DD`。`weekdays` 从周日开始，共七项。
- `VCascader` 接收 `{ label, value, disabled?, children? }` 树。`value` 是完整路径数组，`onDraftChange` 报告预选，确认可用的末级选项后才提交。`onConfirm` 返回 `{ value, labels, options }`；取消不修改已提交路径。日历和级联面板均可用 `visible` / `onVisibleChange` 控制。

### React 数字输入与反馈 {#weapp-react-input}

按需选择条目。`short-password` 会安装 `number-keyboard`；这两项提供 React 微信源码，不表示默认 Wevu 目标也支持它们。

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
      <VShortPassword length={4} deleteText="删除" closeText="收起" />
    </>
  )
}
```

- 两个输入组件均支持 `value` / `defaultValue`、`disabled` 和 `readOnly`。用户输入变化时先触发 `onChange`，填满时再触发 `onComplete`。值是字符串，保留前导零。受控时由父组件接受新值。
- `VInputOtp` 通过一个宿主输入框接收输入和粘贴，`pattern` 按字符过滤。`mask` 仅遮挡显示，原生输入框仍持有输入值。`VShortPassword` 使用页面内数字键盘，单元格仅渲染圆点。`VNumberKeyboard` 通过 `onInput`、`onDelete`、`onClose` 报告操作，不代管业务值。
- `VRate` 的 `allowClear` 控制重复点按是否清零。`VSteps` 的 `current` 从 0 开始；启用 `clickable` 后，`onSelect` 报告可用步骤，索引变化时才触发 `onChange`。
- `VNoticeBar` 用 `visible` / `onVisibleChange` 控制显示；`VEmpty` 支持 `visual`、`title`、`description` 与操作子节点；`VSkeleton` 在 `loading` 持续达到 `delay` 毫秒后显示占位。

这些组件不执行身份验证。示例中的寄存演练只使用本地示例数字，不要输入真实验证码或密码。

### React 选择器 {#weapp-react-pickers}

在已有的微信 React 工程中，按需选择以下条目。`date-field`、`time-field` 会自动带上 `picker` 和各自需要的工具，`region-picker` 不包含内置地区数据。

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
      <VDateField value={date} onChange={setDate} title="出发日期" />
      <VTimeField value={time} onChange={setTime} min="22:30" max="02:15" minuteStep={15} clearable />
    </>
  )
}
```

- `VSelect` 支持 `multiple`、`filterable`、`clearable`，选择后立即调用 `onChange`。`open` / `defaultOpen` 控制下拉层。显式 `value={undefined}` 是受控空值；非受控请省略 `value`。
- `VPicker` 使用一列选项或多列数组。`onDraftChange` 报告临时选择；确定时才用 `onChange` 请求更新值，再调用 `onConfirm`。`visible` / `defaultVisible` 控制面板，`onVisibleChange` 请求开关。取消不提交，空列或全部禁用时不能确定。
- `VDateField` 使用 `YYYY-MM-DD`，由 `minYear` 和 `maxYear` 限定四位年份。换月或换年时自动收缩日期。`VTimeField` 使用 `HH:mm`，支持跨午夜区间。`minuteStep` 必须是 1–59 的整数；没有合法候选时只能取消。
- `VRegionPicker` 通过 `options` 或 `loadChildren` 接收地区树，`onChange` 返回路径，`onConfirm` 返回含标签和可选坐标的选择结果。保持 `loadChildren` 引用稳定；更换加载函数时，未完成的旧请求会失效。失败后用户可手动重试。禁用时仍可取消退出。

选择器以可点击的列或列表渲染，不模拟滚轮。建议将字段放在页面根节点附近，避免超过动态宿主深度。

### React 时段选择与取件预约 {#weapp-react-appointments}

按[微信 React 接入说明](#weapp-react)启用动态渲染。`time-field` 选择 `HH:mm`；[VTimeSelect](/components/time-select) 只展示应用提供的日期和时段，返回 `{ dateId, slotId }`。切换日期会清空时段 ID，不会自动选中首项。

- **npm**：从 `@varo-ui/react` 具名导入 `VTimeSelect`，在 `src/app.css` 中写入 `@import '@varo-ui/react/style.css';`。页面入口从 `@varo-ui/react/page` 导入 `createReactPage`。
- **可编辑源码**：只需选择控件时执行 `pnpm dlx @varo-ui/cli add --target weapp-react time-select utils/react-page`。需要提交和取消时，改用下方命令安装[预约 Block](/blocks/application-blocks#appointment-booking-react)。它只提供源码，已包含 `VTimeSelect` 和 `VButton`。

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/appointment-booking utils/react-page
```

源码项目另行安装 CLI 列出的依赖。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。按[页面入口](#weapp-react-page)将示例放入对应页面的 `view.tsx`，在同目录 `index.ts` 从 `../../lib/varo-react-page` 导入 `createReactPage`，注册 `Page(createReactPage(TimeSelectDemo))` 或 `Page(createReactPage(AppointmentBookingDemo))`。两者直接放在页面根部时，默认[模板深度 4](#weapp-react-depth)（含原始文本 `#text`）即可，无需宿主插件。嵌入抽屉时还要计入外层宿主深度。

在 [React 示例](https://github.com/daguanren21/Varo/tree/main/apps/playground-react)中打开「寄存演练」（或直达 `/pages/index/index?screen=locker`）：

1. 点「预约取件」，选「周六」或「周日」和一个可用时段，再点「确认预约」。
2. 点「改约」，切换日期后关闭抽屉。草稿会丢弃，原预约保留。再点「改约」，选择另一天和新的可用时段，点「确认改约」替换原预约。
3. 「取消预约」只删除这条模拟预约，与关闭抽屉不同。演练仅使用内存数据，不访问网络、不持久化，也不会创建真实预约。

### React 日程与班次选择 {#weapp-react-schedule}

[日程 Block](/blocks/data-workspace#schedule-calendar-react)只提供可编辑源码，不从 `@varo-ui/react` 导入。按[微信 React 接入说明](#weapp-react)启用动态渲染，安装 Block 和页面工具：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/schedule-calendar utils/react-page
```

安装 CLI 列出的依赖。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。将 [ScheduleDemo](/blocks/data-workspace#schedule-calendar-react) 的两段代码分别放在 `src/pages/schedule/view.tsx` 和同目录的 `index.ts`，按[页面入口](#weapp-react-page)注册 `Page(createReactPage(ScheduleDemo))`。`ScheduleCalendar` 在页面根部使用默认[模板深度 4](#weapp-react-depth) 即可（含原始文本 `#text`），无需宿主插件。

在 [React 示例](https://github.com/daguanren21/Varo/tree/main/apps/playground-react)打开「行程设置 → 按班次选」，或直达 `/pages/index/index?screen=itinerary` 后点「按班次选」：

1. 虚构班次的日期范围为明年 1 月 30 日至 2 月 8 日。切换日视图和从当前视图日期起算的滚动七日视图，跨月浏览。不可用、禁用和处理中的班次可见但不能选。
2. 翻页或选择日期都不会填写行程。点「返回」丢弃浏览时的选择。重新进入，选择可用班次；应用核对权限后才将日期和时间填入行程草稿，并返回「行程设置」。
3. 点「应用到清单」才会更新清单，不会自动保存。班次数据只在本地使用，不请求网络、不访问系统日历，也不预订。构建或预览不能代替[真机检查](#weapp-react-window)。

### React 任务看板与打包核对 {#weapp-react-board}

[任务看板](/blocks/data-workspace#task-board-react)只提供可编辑源码，不从 `@varo-ui/react` 导入。按[微信 React 接入说明](#weapp-react)启用动态渲染，安装看板和页面工具：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/task-board utils/react-page
```

安装 CLI 列出的依赖。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。将 [TaskBoardDemo](/blocks/data-workspace#task-board-react) 的两段代码分别放在 `src/pages/task-board/view.tsx` 和同目录的 `index.ts`，按[页面入口](#weapp-react-page)注册 `Page(createReactPage(TaskBoardDemo))`。`TaskBoard` 在页面根部使用默认[模板深度 4](#weapp-react-depth) 即可（含原始文本 `#text`），无需宿主插件。

在 [React 示例](https://github.com/daguanren21/Varo/tree/main/apps/playground-react)中打开「我的清单 → 管理 → 打包看板」：

1. 清单中准备至少 5 件物品，留一件未勾选。看板按每页 4 件展示清单中的全部物品，不受「只看未备齐」影响。
2. 查看一件「待打包」物品，点「移至待核对」。翻页再返回，草稿仍在。只要任一页还有「待核对」物品，或勾选状态没有变化，就不能应用。
3. 点「批准」将物品转为「已备齐」。「待核对」和「已备齐」的物品都能移回「待打包」。点「返回」丢弃所有页的草稿，重新进入核对原状态。
4. 再次移动并批准，点「应用到清单」只更新物品勾选。要保留结果，另点「保存清单」。整个流程只使用本地数据，不请求外部服务。

### React 数据表格与物品明细 {#weapp-react-grid}

需要逐条展开和编辑时，安装只提供可编辑源码的[数据表格 Block](/blocks/data-workspace#data-grid-react)，不从 `@varo-ui/react` 导入。按[微信 React 接入说明](#weapp-react)启用动态渲染，安装表格和页面工具：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/data-grid utils/react-page
```

安装 CLI 列出的依赖。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。将 [DataGridDemo](/blocks/data-workspace#data-grid-react) 的两段代码分别放在 `src/pages/data-grid/view.tsx` 和同目录的 `index.ts`，按[页面入口](#weapp-react-page)注册 `Page(createReactPage(DataGridDemo))`。`DataGrid` 使用 `VButton` 和普通 `VInput`，在页面根部使用默认[模板深度 4](#weapp-react-depth) 即可（含原始文本 `#text`），无需宿主插件。

在 [React 示例](https://github.com/daguanren21/Varo/tree/main/apps/playground-react)中试用「我的清单 → 管理 → 物品明细」：

1. 在默认清单中勾选「身份证件」，打开「只看未备齐」。从「添加物品 → 常用物品」添加「折叠雨伞」。物品明细仍展示完整清单，每页 4 件，不受清单筛选影响。
2. 翻到第 2 页，输入 `证` 按名称筛选，页码回到第 1 页。清空筛选后开启分组，当前页按「已备齐」「未备齐」分组。
3. 点「身份证件」的「编辑」，分别尝试保存空白名称、已有名称「常用药品」和超过 24 个字的名称。每次都会提示错误并保留草稿。改为「旅行证件」，点「保存修改」只更新内存中的名称，保留原勾选状态。
4. 再编辑一次，点「取消」或「返回」只丢弃当前未提交的草稿，不撤销已接受的改名。回到清单，关闭「只看未备齐」核对勾选。填写目的地后，只有点「保存清单」才会写入本机存储。

### React 联系人卡片与资料夹协作者 {#weapp-react-people}

按[微信 React 接入说明](#weapp-react)启用动态渲染。只展示一人时用 [VContactCard](/components/contact-card)。需要受控筛选、分页和人员操作时，用只提供可编辑源码的[人员管理 Block](/blocks/application-blocks#people-manager-react)。

- **npm**：从 `@varo-ui/react` 具名导入 `VContactCard`，从 `@varo-ui/react/page` 导入 `createReactPage`。在 `src/app.css` 中写入 `@import '@varo-ui/react/style.css';`。
- **可编辑源码**：单独安装卡片用 `pnpm dlx @varo-ui/cli add --target weapp-react contact-card utils/react-page`，从 `../../components/ui/contact-card` 导入。需要 `PeopleManager` 时改用下方命令，已包含卡片、`VSelector` 和 `VButton`：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/people-manager utils/react-page
```

另行安装 CLI 列出的依赖。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。源码项目从 `../../components/blocks/people-manager` 导入 `PeopleManager`，从 `../../lib/varo-react-page` 导入 `createReactPage`。

按[页面入口](#weapp-react-page)分别保存示例的 `view.tsx`，在同目录 `index.ts` 注册 `Page(createReactPage(ContactCardDemo))` 或 `Page(createReactPage(PeopleManagerDemo))`。在页面根部，卡片的宿主深度不超过 3，Block 不超过 4（含原始文本 `#text`），默认[模板深度 4](#weapp-react-depth) 即可，无需宿主插件。

在 [React 示例](https://github.com/daguanren21/Varo/tree/main/apps/playground-react)中打开「行程设置」（或直达 `/pages/index/index?screen=itinerary`），进入「资料夹 → 协作者」：

1. 「全部」有 4 条虚构记录，每页 2 条。点「查看更多」加载其余记录。「我」这条记录不可修改。
2. 切到「待确认」，展开小林，在「仅查看」与「可整理」之间切换角色。点「通过」，再切到「协作中」找到小林，可将状态改为「暂停」。
3. 在「全部」中打开小林，点「移除」后先点「取消」，再次请求并点「确认移除」。离开资料夹再进入，记录重置。

协作者操作只影响本次资料夹会话，不读取通讯录、不发送文件、不授予真实访问权，也不改变出行人数。实际接入时由应用鉴权、确认移除并持久化。

### React 弹层与反馈 {#weapp-react-feedback}

`VActionSheet` 会带上 `VPopup`、`VOverlay` 和 `VLoading` 的源码与样式。也可以单独安装 `popup` 或 `overlay`。弹层应靠近页面根节点，与主内容并列，避免动态模板超过宿主深度限制。小程序不使用 DOM Portal、焦点锁或滚动锁。

```tsx
import { VButton, VDrawer } from '@varo-ui/react'
import { useState } from 'react'

export function Review({ dirty }: { dirty: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <VButton onClick={() => setOpen(true)}>查看清单</VButton>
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
        确认清单后关闭
      </VDrawer>
    </>
  )
}
```

- `VDrawer` 与 `VDialogRoot` 使用 `open` / `defaultOpen`。`onOpenChange(next, details)` 中可同步调用 `details.cancel()` 阻止内部变更和 `onClose`。受控时是否切换由父组件决定。对话框通过 `VDialogTrigger`、`VDialogOverlay`、`VDialogContent`、`VDialogClose` 组合，遮罩与面板并列。
- `VOverlay`、`VPopup` 和 `VActionSheet` 使用 `visible` / `defaultVisible` 与 `onVisibleChange`。`closeOnClickOverlay={false}` 禁止点遮罩关闭。`VPopup` 默认卸载隐藏内容，`destroyOnClose={false}` 保留内部状态。
- `VActionSheet` 通过 `onSelect({ item, index })` 返回原始操作项，禁用和加载中的操作不会触发。`onClose` 区分 `select`、`cancel`、`overlay`；使用 `closeOnSelect={false}` 可等待业务成功后再关闭。
- `VToast` 由 `visible` 控制。可以更新同一条提示的 `type` 和 `message`，或通过 `VToastRegion` 组合多条。队列和自动关闭计时由应用管理。

## Primitives Only

```bash
pnpm add @varo-ui/headless
```

Headless 不含 UI，也不操作 DOM。H5 无样式 Parts 从 `@varo-ui/h5/primitives` 导入；原生端组合 Registry SFC 或将 headless 绑定到 Wevu 响应式运行时，没有对应的 Vue Parts 入口。

## shadcn 模式安装

通过 CLI 将源码安装到项目，再按需封装，用法类似 shadcn/ui：

```bash
pnpm dlx @varo-ui/cli add --target weapp button select card
pnpm dlx @varo-ui/cli add --target weapp action-sheet collapse dialog list notice-bar popover skeleton steps
pnpm dlx @varo-ui/cli add --target weapp blocks/agent-chat
pnpm dlx @varo-ui/cli add --target weapp blocks/profile-edit
pnpm dlx @varo-ui/cli add --target h5 button select card
```

组件会进入 `src/components/ui/*`，blocks 会进入 `src/components/blocks/*`。业务项目可以继续在 `src/components/biz/*` 里封装 `UserSelect`、`DepartmentSelect`、`ProductSelect` 这类领域组件。

Registry manifest 列出可安装组件及全部依赖，组件数量或相似 API 不能说明平台支持情况。H5 源码自动导入所需 CSS；原生 Wevu SFC 由目标编译器生成原生产物。跨端只共享类型、纯函数和 headless 状态约定。

第三方组件无需先合并到 Varo：用 `add --registry <本地目录或 HTTP(S) 地址>` 安装独立 Registry。作者也可以用 `export --target <profile> <条目>` 生成供 shadcn-vue 安装的 JSON。完整目录约定、发布命令和运行时边界见 [独立发布第三方 Registry](/blocks/build-your-own#独立发布第三方-registry)。

### 安装 profile 与支持边界

renderer 只有 `h5` 和 `weapp` 两类；`--target` 选择的是以下精确安装 profile：

| `--target`      | renderer | 编译器平台 | 宿主             | 成熟度       |
| --------------- | -------- | ---------- | ---------------- | ------------ |
| `h5`            | `h5`     | —          | 浏览器           | stable       |
| `weapp`         | `weapp`  | `weapp`    | 微信小程序       | stable       |
| `weapp-react`   | `weapp`  | `weapp`    | 微信小程序 React | experimental |
| `alipay`        | `weapp`  | `alipay`   | 支付宝小程序     | experimental |
| `tt`            | `weapp`  | `tt`       | 抖音小程序       | experimental |
| `xhs`           | `weapp`  | `xhs`      | 小红书小程序     | experimental |
| `donut-android` | `weapp`  | `weapp`    | Donut Android    | experimental |
| `donut-ios`     | `weapp`  | `weapp`    | Donut iOS        | experimental |
| `donut-ohos`    | `weapp`  | `weapp`    | Donut HarmonyOS  | experimental |

所有实验性 profile 都要求条目及全部传递依赖在 manifest 中显式声明支持。缺少任一声明，CLI 就会在写入前拒绝安装，不会回退为 `weapp`。六个实验性 Wevu profile 的代表组件为 `button`、`input`、`input-otp`、`form`、`checkbox`、`switch`、`drawer`、`card`、`icon` 及必要依赖。React 单独选择 `variants.react`，不继承 Wevu 的文件或依赖。

```bash
pnpm dlx @varo-ui/cli add --target alipay button input input-otp form checkbox switch drawer card
```

`pnpm check:platforms` 编译七个 Wevu profile 并检查产物，输出位于 `apps/platform-smoke/.generated/<profile>/dist/<compilerPlatform>`。React 由 `pnpm check:consumers --react` 单独验证。微信目标在 `weapp.vue.template` 中同时设置 `nativeSlotContext: true`、`scopedSlotsRequireProps: true`，保留默认 attached setup；此插槽配置不覆盖 created setup 或其他平台。Donut 使用微信编译器及对应宿主元数据。宿主要求见[证据边界](#确定性-e2e-与证据边界)。

原生插槽穿过 app shell 和无脚本布局的未打补丁验证基线为 `weapp-vite` 与 `wevu` 7.11.1。使用该版本或 peer 范围内的更新配套版本；更旧的版本即使满足宽泛的 peer 范围，也不代表具备此插槽行为。

## Agent 流式接入

聊天使用 TanStack AI：`@tanstack/ai` 定义 `UIMessage` 和 AG-UI `StreamChunk`，`@tanstack/ai-client` 拥有消息、`ChatClientSnapshot`、连接、中断与 abort；H5 使用 `@tanstack/ai-vue` 的 `useChat`，原生使用 `ChatClient` 与 Wevu。`@varo-ui/ai` 仅提供安全 Markdown、文本节奏与会话版本 helper，不管理传输协议或连接。

UI 可按需安装 `agent-conversation`、`agent-workspace`、`agent-advanced`、`agent-rag`。共享 `agent-presentation` 只含展示类型与纯函数；`AgentPartStatus`、`AgentStreamStatus` 和 `AgentToolPart` 位于安装后的 `components/agent-ui/types`，不是 core 协议或 SDK 状态。SDK 状态是 `ready | submitted | streaming | error`，不能直接换成展示状态。`blocks/agent-chat` 自动安装 conversation 依赖，无需预装完整套件。静态历史保留 `AgentConversationMessage[]`，snapshot prop 必须是实际 `client.getSnapshot()`，不要重建或归约事件。

原生工程在现有编译配置中启用 [Web Runtime](https://vite.weapp.dev/config/web-runtime-globals)：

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

使用 SDK 标准 `fetchServerSentEvents` adapter，不另写 `wx.request` transport 或 Web API polyfill。宿主必须提供真实响应状态、响应头和增量数据块，不能用整包缓冲伪装流式。原生响应式和生命周期从 `wevu` 导入，不使用 Vue binding。Web Runtime 不模拟浏览器 Cookie/CORS，也不提供网络级反压。

渲染器的 `approve` / `reject` 发送 interrupt ID；应用从 `client.getInterrupts()` 查找对应 `tool-approval`，检查可解析状态后调用 `resolveInterrupt(true)` / `resolveInterrupt(false)`。UI 不执行网络或工具，不授予业务权限；凭据、业务执行和授权、重试与服务端取消传播均由应用负责。完整 H5 / 原生示例与官方 TanStack 引用见 [Agent 接入](/ai/)。

## 小程序构建链

```bash
pnpm add -D weapp-vite weapp-tailwindcss tailwindcss
pnpm add clsx @weapp-tailwindcss/merge
```

原生 Registry 组件通过 `styleIsolation: apply-shared` 使用应用全局样式。`themes/base` 只含 tokens 与基础规则；普通组件的 manifest 声明自身 CSS，可选的 `themes/agent` 提供 Agent 附加样式。`cn()` 使用 `@weapp-tailwindcss/merge`，避免浏览器版 `tailwind-merge` 的转义差异。

`@varo-ui/cli` 只复制 Registry 文件并输出 `Dependencies:` / `Dev dependencies:`，不会安装 npm 包；每次执行 `add` 后都要安装它报告且工程尚未包含的依赖。必须把所有已安装 `src/styles/*.css` 按 `varo.css` 优先的顺序全局注册到 `app.vue`，不能只加载 base 或在组件局部导入这些文件。完整配置见 [Wevu Registry 一次性接入](/guide/shadcn-mode)。

## 在浏览器预览小程序产物

私有包 `@varo/weapp-web` 用于开发时预览可信编译产物，不对外发布，也不应作为生产 UI 依赖。Vite 插件把 Wevu 产物编进 `virtual:varo-native-artifacts`，预览环境处理 `wx` API 和原生元素，通过 glass-easel 的 DOM 后端运行生成的 JS、JSON、WXML 和 WXSS，不替换为 H5 业务组件。窄窗口缩放画面，但保留选定的原生视口宽度。**同源 iframe 不是安全沙箱或微信客户端**，请勿加载不受信任的产物；登录、支付等未支持能力会失败，不会伪造成功结果。

生产构建与手动预览：

```bash
pnpm exec turbo run build --filter=@varo/playground-weapp-preview
pnpm --filter @varo/playground-weapp-preview preview
```

生产预览默认使用 `http://127.0.0.1:4182`，可部署产物位于 `apps/playground-weapp-preview/dist`。确定性浏览器回归统一使用下方的 `pnpm test:e2e:web`；runner 启动并清理自己拥有的服务，覆盖原生产物交互、事件次数、上下文、流式取消/继续、样式边界与错误恢复。

仓库 lockfile 记录预览运行链的 SDK 依赖；CLI 不会把这些开发依赖安装到业务项目。

文档的 H5 与小程序标签页共享示例分组、语言、主题和设备框架。已注册的普通组件与 Primitive 小程序示例运行 Wevu 编译产物，支持输入、选择、表单校验、动态数组、文件选择和错误重试。「查看代码」提供安装命令与原生源码；仅支持 H5 的组件会明确标注。

`pnpm --filter @varo/docs dev` 和 `pnpm --filter @varo/docs build` 会自动构建原生预览依赖。文档将预览完整托管在 `${DOCS_BASE}weapp-preview/`，无需单独启动预览服务。开发模式使用启动时生成的产物；修改原生示例或预览运行时后，重新启动文档开发服务。对运行中的文档执行 `DOCS_PREVIEW_URL=http://localhost:5173/ pnpm --filter @varo/docs smoke:native-preview` 可检查全部注册场景、320/390px 窄屏布局及交互回归，包括中英文、明暗主题和表单提交。生产预览使用实际地址，例如 `http://localhost:4173/Varo/`；子路径部署时保留 URL 中的路径。可用 `DOCS_PREVIEW_CASES=form-file-picker,form-array-en-dark` 只运行指定场景。

### 确定性 E2E 与证据边界

仓库内的 `@varo/e2e` 是私有开发工具，不随 Registry 安装，也不进入组件运行时。E2E 测试与结构契约检查分别运行：

```bash
pnpm --filter @varo/e2e exec playwright-core install chromium
pnpm build
pnpm test:contracts
pnpm test:e2e:web
pnpm test:e2e:weapp
```

Web suite 覆盖 H5 与 glass-easel 预览；Weapp suite 使用原生编译产物的 headless 宿主。两者不调用模型、不重试；用例或目标缺失、失败、意外跳过都会拒绝验收。每次运行生成唯一的 `apps/e2e/.e2e/runs/<run-id>/run.json`，截图和框架报告保存在同一 run 目录，不复用旧报告。

Headless 使用官方 `@weapp-vite/miniprogram-automator`。[Launcher 回归](https://github.com/daguanren21/Varo/blob/main/apps/e2e/tests/runner/native-runtime.test.ts)覆盖文本、内容更新、节点/事件过滤、字段值、自定义表单 behavior 和禁用按钮。

编译产物检查、glass-easel 浏览器预览和 headless E2E 不能替代微信 IDE 或真机验收，也不扩展 manifest 的 profile 准入。Headless 不提供真实像素、键盘或触摸几何，也不能完整观察 `rich-text`。文本断言须读取渲染树，不能用页面状态代替结果。

`pnpm test:e2e:devtools` 需要已登录的微信开发者工具和有效的本地 AppID。先运行 `pnpm --filter @varo/playground-weapp build`，用开发者工具的 `cli auto` 打开 `apps/playground-weapp/devtools/build`，将 `WECHAT_AUTOMATION_ENDPOINT` 设为对应的本地 WebSocket 地址（例如 `ws://127.0.0.1:9422`）。确保 IDE 已编译最新产物；测试会校验项目身份并通过 `reLaunch` 重置页面栈，不强制重编译或清空应用存储。

微信专属能力、网络流式能力、性能、视觉与可访问性须在对应宿主和设备验证。其他 profile 需各自的 IDE、SDK 与设备；Donut 还需原生工具链和签名。使用真实凭据，不生成虚假 AppID 或证书。

`pnpm check:full` 先检查源投影与架构，再运行 repoctl 基础检查和构建、结构契约、runner 反例、真实 E2E、独立消费者和原生 profile 产物验证。缺少宿主前置条件不能算通过。

## 本地 Devframe MCP

私有包 `@varo/devtools` 通过 Devframe stdio adapter 提供仓库开发工具，无 HTTP 接口或共享状态，不作为生产依赖。同时满足根目录与 devtools 的 `engines`，使用 Node 24 分支的 24.22.1 及以上版本，或 Node 26.12.1 及以上版本。私有 MCP 工具不支持 Node 22。按仓库声明的 pnpm 版本安装 workspace 后，从仓库根目录启动：

```bash
# 默认只读：列出/读取 Block、读取 manifest 声明的源码、预览安装计划
node packages/devtools/src/cli.ts
# 显式允许固定 preview/check/E2E 命令；不是任意 shell 权限
node packages/devtools/src/cli.ts --allow-execution
```

MCP 客户端启动该进程并保持 stdin/stdout 连接。工具为 `varo_blocks_list`、`varo_blocks_get`、`varo_blocks_source`、`varo_install_plan`、`varo_preview_open`、`varo_checks_run`、`varo_e2e_run` 和 `varo_evidence_read`。只读安装计划复用 CLI 的 profile/依赖/冲突检查，不复制文件或安装 npm 依赖。

执行参数只接受固定枚举：preview 为 `h5` / `weapp-preview`，check 为 `generated` / `architecture`，E2E suite 为 `web` / `weapp` / `devtools`。preview 仅监听 loopback；取消请求或关闭服务会清理它拥有的进程。真实 E2E 的 MCP 调用成功不代表测试通过，必须检查返回的 `status` 和 `exitCode`。

`varo_evidence_read` 只接收本服务会话创建的 `runId` 和 `run` / `report` 类型，拒绝任意路径、跨会话 run 和被修改的证据。单次输出上限为 256 KiB；较大的框架报告仍可登记为 run 证据（上限 16 MiB），但超限的读取会拒绝，`run` 摘要仍可读取。

## 工程化建议

- 文档站、playground 与组件包统一放在 monorepo 内维护
- 对外消费只走公开包入口或已安装的 Registry 源码，不依赖包内私有 TypeScript 路径
- `registry/components/**/*` 与 `registry/themes/**/*` 是作者源；`pnpm sync:registry` 生成包、playground 与文档源码投影，`pnpm check:generated` / `pnpm check:architecture` 检查漂移与边界

## 版本策略

- 原生编译器与 `wevu` 保持版本对齐；兼容范围以 [`@varo-ui/weapp` 的 `peerDependencies`](https://github.com/daguanren21/Varo/blob/main/packages/ui-weapp/package.json) 为准。
- 用 lockfile 固定依赖；升级后重新验证所用 profile。
