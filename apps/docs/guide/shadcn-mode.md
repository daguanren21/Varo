# 用 Registry 自建组件库

**要掌握设计和源码，先用 CLI。** 像 shadcn 一样把组件复制到自己的项目，维护自己的名字、接口、主题和发布节奏。`@varo-ui/headless` 提供交互规则，不要求采用 Varo 外观。只想使用现成控件、不想维护组件库时，再选[成品包](/guide/installation)：Vue 3 H5 用 `@varo-ui/h5`，Wevu 小程序用 `@varo-ui/weapp`，微信 React 用 `@varo-ui/react`。

## 从一个品牌组件开始 {#ui-kit}

```bash
pnpm dlx @varo-ui/cli init my-kit --target weapp-react --style panda
cd my-kit
pnpm install
pnpm build
```

用 `pnpm dev` 开发。`--target` 可选 `weapp-react`（微信函数组件和 Hooks）、`weapp`（默认，Wevu）或 `h5`（Vue 3）。微信工程自行配置 AppID。CLI 只写源码和配置，不安装依赖、不执行生成脚本。

| `--style`        | 布局与品牌色                                                                       | 编辑入口                               |
| ---------------- | ---------------------------------------------------------------------------------- | -------------------------------------- |
| `hybrid`（默认） | Tailwind 布局，StyleX 管理品牌色和状态                                             | `src/components/ui/brand.styles.ts`    |
| `tailwind`       | Tailwind 工具类和 `@theme` 品牌变量                                                | `src/ui-kit.css` 与 `brand.styles.ts`  |
| `stylex`         | StyleX 编译布局和品牌样式                                                          | `brand.styles.ts`                      |
| `panda`          | Panda CSS 提取原子类，[weapp-pandacss](https://panda.weapp.dev/zh/) 对齐类名与样式 | `brand.styles.ts` 与 `panda.config.ts` |

省略目录时在当前目录初始化。目录中已有 `package.json` 时，只添加可编辑的组件、工具、样式入口、Registry 配置和安装记录；保留原来的应用入口、构建配置和依赖清单。按输出补齐依赖，接入 `src/ui-kit.css`，按所选模式合并构建插件。`init` 拒绝覆盖，不接受 `--force`。修改 `varo.json` 不会改写已安装源码，也不会自动迁移构建工具。

**已有工程使用 Panda**：在 `package.json` 的 `imports` 中加入 `"#styled-system/css": "./src/styled-system/css/index.mjs"`，让所有组件共用生成模块。`panda.config.ts` 注册 `weappPanda()`（`weapp-pandacss/panda`），设置 `polyfill: false`、`importMap: '#styled-system'`、`outdir: 'src/styled-system'`、`outExtension: 'mjs'`、`forceImportExtension: true`，扫描 `src` 下的 TS、TSX、Vue 文件。PostCSS 只注册 `weapp-pandacss/postcss`，H5 传 `{ target: 'web' }`，小程序禁用 Tailwind 编译。运行 `pnpm exec panda codegen` 后再构建。新工程的 `dev` 和 `build` 已包含生成步骤。不要手改 `src/styled-system`。

### 变体和部件样式 {#variants}

`init` 已包含 `src/lib/variants.ts`。已有项目只需要变体工具时，使用 `pnpm dlx @varo-ui/cli add --target weapp-react utils/variants`，也可将目标换成 `weapp` 或 `h5`。它只依赖对应端的 `cn`，不需要成品组件包。下面是 `src/components/ui/action.variants.ts`：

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

- `slots` 声明样式部件，不创建渲染插槽。把 `parts.root`、`parts.label` 分别绑定到真实节点的 React `className` 或 Vue/Wevu `:class`。字符串只加到 `root`，对象按键分配。组件仍需把禁用状态绑定给交互逻辑。
- 先取默认值，显式 `false` 和 `0` 不会被覆盖。`when` 的各字段必须同时成立，同一字段内的数组表示任选其一。按声明顺序应用所有匹配规则，最后合并 `classNames` 和根节点 `className`（Vue H5 用 `class`）。`cn` 处理工具类冲突；普通 CSS 仍按层叠规则生效。
- 在 `brand.variants.ts` 修改尺寸、`solid` / `outline` 和复合条件；在 `brand.styles.ts` 与 `src/ui-kit.css` 定义样式。上面示例用 Tailwind；StyleX 或 Panda 直接传编译生成的类名，不动态拼接工具类。可在作用域内覆盖 `--brand-radius` 和 `--brand-space`。按钮的 `scheme` 仍独立控制明暗。
- [Button](/components/button)、[Input](/components/input)、[Card](/components/card)、[Badge](/components/badge)、[Switch](/components/switch) 同样支持 `classNames`。例如将 `{ track: 'settings-track', thumb: 'settings-thumb' }` 传给开关，不用改写 checked、loading 或 readonly 的事件处理。

### 发布和安装自己的组件 {#named-registries}

配置了 `style` 的项目运行 `add` 时，内容完全相同的共享文件会原样保留。只要有一处内容不同就会停止整批安装，除非显式传入 `--force`。不要在安装时并发修改项目目录。

`varo.registry.json` 指向本地品牌组件及其依赖。`varo.json` 保存目标、样式和命名源；`@local` 默认指向上述文件。修改品牌源码后，在工程根目录导出当前文件，而非 Varo 内置模板：

```bash
pnpm dlx @varo-ui/cli export @local/brand-button > brand-button.json
```

把导出的单文件 JSON 提供给同一目标和样式工具链的团队。另一个项目可直接 `add --registry ./brand-button.json brand-button`，或在它的 `varo.json` 中配置命名源：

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
# 私有源：由调用方设置 TEAM_REGISTRY_TOKEN，只传环境变量名
pnpm dlx @varo-ui/cli add --registry https://ui.example.com/r/registry.json --token-env TEAM_REGISTRY_TOKEN notice
```

也可在 `init` 时多次传 `--registry @team=地址`，相对路径以目标工程为准。支持本地或 HTTP(S) 的 Varo 目录、标准目录清单和单条目 JSON。未加前缀的条目仍来自内置源。每个源独立解析依赖，不回退到其他源；目标不一致、循环或写入冲突会阻止整批安装。只使用可信源。私有访问要求显式 HTTPS 地址，不从配置读取令牌，不跟随重定向，凭据限制在同源同目录内。更多格式见[独立发布 Registry](/blocks/build-your-own#独立发布第三方-registry)。

### 对比和更新组件 {#updates}

把 `varo.lock.json` 和组件源码一起提交。CLI 的 `init`、`add` 会记录条目、目标、来源指纹和导入路径重写后的文件摘要，不保存源码、Registry 地址或令牌。内置源使用当前 CLI 随包提供的版本。

```bash
pnpm dlx @varo-ui/cli diff button input
pnpm dlx @varo-ui/cli update button input --dry-run --json
pnpm dlx @varo-ui/cli update button input

# 对比全部已记录条目；批量写入必须显式指定 --all
pnpm dlx @varo-ui/cli diff
pnpm dlx @varo-ui/cli update --all
```

`diff` 和 `update --dry-run` 只读，包含传递依赖。`-` 表示本地，`+` 表示当前 Registry。二进制、非 UTF-8 或过大的差异只显示摘要。补丁可能包含私有源码，分享前请检查。

| 文件状态                           | 更新行为                                                         |
| ---------------------------------- | ---------------------------------------------------------------- |
| `unchanged`、`adopt`               | 字节相同，不重写文件；缺少基线或已手工同步时登记当前版本。       |
| `add`、`update`                    | 补充已登记条目的新增文件，更新未被本地改动的文件。               |
| `local`、`deleted`、`retired`      | 上游没变时保留本地编辑或删除；上游不再提供的文件也不会自动清理。 |
| `conflict`、`untracked`、`foreign` | 双方都改了、缺少可信基线或文件归属不同，整批停止，不写文件。     |

旧项目先指定条目和 `--target` 预览。仅当内容完全相同时，`update` 才能接管旧文件。遇到冲突，先保存本地修改，恢复到安装版本或当前上游版本，运行 `update`，再重新应用修改。`update` 不自动合并，不接受 `--force`。如果写入失败，CLI 会尝试回滚源码和安装记录；若无法安全恢复，请保留报错中的备份。不要并发写同一项目。

命名源继续用 `@team/notice`。直接指定的源要再次传 `--registry`，私有源还要传 `--token-env`。多目标项目用 `--target` 选择目标。`--json` 输出 `target`、`files`、`blocked`、`applied` 和依赖清单；预览成功时退出码为 0，即使 `blocked` 为真。实际更新遇到冲突或执行错误退出码为 1。不会修改应用入口、编译配置或 `package.json`，请自行处理 npm 依赖。

### 手动接入混合模式

不需要初始化配置时，在已有工程中选一条命令。`templates/ui-kit` 默认使用混合模式；已初始化项目按 `varo.json` 的 `style` 选择模板。仅取源码可用 `templates/ui-kit-tailwind`、`templates/ui-kit-stylex` 或 `templates/ui-kit-panda`。按输出补齐依赖；共享文件的条目放在一次 `add` 中。

```bash
# 微信 React：函数组件和 Hooks，使用动态模板
pnpm dlx @varo-ui/cli add --target weapp-react templates/ui-kit utils/react-page

# 微信 Vue SFC 语法：运行时是 Wevu，不引入 Vue DOM
pnpm dlx @varo-ui/cli add --target weapp templates/ui-kit

# 浏览器 Vue 3
pnpm dlx @varo-ui/cli add --target h5 templates/ui-kit
```

- 在 `src/components/ui/brand.styles.ts` 调整 `day`、`night` 两套配色。`primary` 和 `quiet` 各有对应的文字色 `onPrimary` 和 `onQuiet`。用 [weapp-stylex](https://stylex.weapp.dev/zh/styles/) 编译，不要把 `stylex.create` 的映射对象放入页面数据。
- 在 `brandRecipe` 中用 Tailwind 处理布局、间距和尺寸。`cn` 把 `className` 放在最后，调用方可用 `px-6` 替换默认 `px-4`。避免让两套工具同时定义同一个属性。
- `src/ui-kit.css` 是全局工具类入口。已有 Tailwind 配置时合并到现有入口，保留扫描范围，不要引入两份工具类。无需导入 Varo 的全量样式。`--force` 会覆盖本地修改，不会自动合并。

### 品牌色与深色模式 {#brand-scheme}

`scheme` 控制单个按钮，省略时保持浅色。`light`、`dark` 固定外观；`system` 通过 `prefers-color-scheme` 在 CSS 或 WXSS 中跟随系统，不需要为每个按钮注册监听。`tone` 独立控制主操作或次操作。下面的示例中，先点「收藏路线」，再点「外观」切换模式；收藏状态不变，外观按钮本身始终是浅色。

微信项目需要在应用配置中启用 `"darkmode": true`（React 的 `app.json` 或 Wevu `app.vue` 的 JSON 块）。这会影响整个应用的原生控件；导航栏与标签栏变量按[微信指南](https://developers.weixin.qq.com/miniprogram/dev/framework/ability/darkmode.html)另行配置。页面需要在 JS 中切换整套 Varo 变量时，使用 [useColorScheme](/guide/theme#weapp-react-scheme)。

### 微信：React 和 Wevu 共用构建配置

两个目标都用 [weapp-tailwindcss](https://github.com/weapp-vite/weapp-vite/blob/main/website/integration/tailwindcss.md) 编译工具类、[weapp-stylex](https://stylex.weapp.dev/zh/wevu/) 输出原子 WXSS。把下面的设置合并到 `weapp-vite` 配置中，按目标修改 `react`。已有插件时追加到对应数组；两处 StyleX 注册必须来自同一个实例。

```ts
import { resolve } from 'node:path'
import { createStylex } from 'weapp-stylex/weapp-vite'
import { defineConfig } from 'weapp-vite/config'

const react = true // Wevu 改为 false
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

**React** 在 `src/app.css` 加 `@import './ui-kit.css';`。按[页面入口](/guide/installation#weapp-react-page)在 `src/pages/index/view.tsx` 使用本地组件。`brandRecipe` 将编译后的原子类与工具类合并。

<<< ../../../packages/cli/starter/view.tsx

**Wevu** 已在上面的 `weapp.styles` 全局加载入口。保留 `apply-shared`；`computed` 根据当前状态重算类名。在 `src/pages/index/index.vue` 中使用：

<<< ../../../packages/cli/starter/index.vue

### Vue 3 H5

浏览器不需要小程序的转义和 rpx 转换。用 `@tailwindcss/vite` 和 `weapp-stylex/compiler` 的 Web 输出，在 `src/main.ts` 导入 `./ui-kit.css`。以下为 Vite 配置与 `src/App.vue`：

<<< ../../../scripts/consumer-fixtures/ui-kit/vite.config.mjs

<<< ../../../packages/cli/starter/App.vue

### 由本地组件扩展为库

在本地扩展 `brand.variants.ts` 后，用 `VariantProps` 推导新选项。分发源码时按目标端区分渲染文件。若选择修改 Varo 已有皮肤而不是从空白品牌开始，下面是 Wevu 普通组件的接入方式。

## 一次性接入 Wevu 工程

全局样式与 Tailwind 每个工程配置一次即可。

### 安装构建与样式依赖

```bash
pnpm add wevu clsx @weapp-tailwindcss/merge
pnpm add -D weapp-vite weapp-tailwindcss tailwindcss
```

CLI 递归复制 Registry 文件并列出 npm 的 `Dependencies:` 和 `Dev dependencies:`，不修改 `package.json` 或执行包管理器。每次 `add` 后，用 `pnpm add` / `pnpm add -D` 安装列出但尚未安装的依赖，包括组件可能需要的 `@varo-ui/headless`、`@varo-ui/theme` 等包。原生 Registry 源码无需 Vue 渲染器；`@varo-ui/weapp` 是另一种原生源码获取方式。

### 创建 Tailwind 样式入口

在 `src/styles.css` 中使用与 Varo 小程序 playground 相同的 Tailwind v4 入口：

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

### 注册托管全局样式

先安装至少一个组件及其依赖，生成 `src/styles/`。在 `vite.config.ts` 中收集全部 CSS，将 `varo.css` 排在最前，再注册为全局样式并配置 Tailwind：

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

`styles.source` 相对于 `srcRoot`。`themes/base` 安装的 `src/styles/varo.css` 只含 tokens 与基础规则；组件 manifest 决定安装哪些 CSS。依赖 `themes/agent` 的条目会安装 `src/styles/varo-agent.css`。新增组件后须重启构建，重新收集全部样式，先加载 `varo.css`。参考仓库 `apps/platform-smoke/vite.config.mjs`。

所有这些文件必须通过 `weapp.styles` 的 `include: 'app.vue'` 全局加载。保留原生 SFC 的 `styleIsolation: apply-shared`，不要在组件局部 `<style>` / WXSS 导入全局主题或组件 CSS；其中应用级选择器不能进入组件 WXSS。H5 Registry 源码会自动导入完整 CSS 依赖闭包，不使用此原生全局注册方式。

### 原生组件的补充样式

优先使用 Tailwind utilities。关键帧、复杂网格等补充样式使用普通 `<style>` 和组件专属 class，并保留组件 JSON 中的 `styleIsolation: apply-shared`。

原生组件不要使用 Vue `<style scoped>`：当前构建链会生成小程序组件 WXSS 不允许的 `[data-v-*]` 属性选择器。组件 WXSS 同样不能使用标签、ID 或属性选择器；选中、禁用等视觉状态应通过脚本中预计算的 class 表达，而不是依赖 `[data-selected]` 等选择器。

仓库的小程序构建会递归检查组件 WXSS 及其样式导入，发现非法选择器时直接失败。这个限制针对组件样式，不要求删除上方应用全局入口中的 `button` 规则。

## 安装组件

```bash
pnpm dlx @varo-ui/cli add --target weapp button form toast
```

把命令末尾的名称替换为需要的组件。安装 Block 或最小 Agent 对话：

```bash
pnpm dlx @varo-ui/cli add --target weapp blocks/profile-edit
pnpm dlx @varo-ui/cli add --target weapp blocks/agent-chat
```

`agent-chat` 只安装 conversation 及其依赖，不含 advanced、RAG 或 fine-tune 文件。需要完整套件时安装 `components/agent-ui`；其他单元见 [Agent 安装](/ai/)。

`--target alipay|tt|xhs|donut-android|donut-ios|donut-ohos` 是六个独立的实验性安装 profile，不是 `weapp.platform` 的可互换值。支付宝、抖音、小红书使用各自编译器平台；Donut 使用 `weapp` 编译器和对应宿主元数据。条目及全部传递依赖须显式声明支持，否则拒绝安装，不回退到微信源码。编译通过仍需真机验证。

日常升级用[对比和更新组件](#updates)。只有确认要丢弃所选条目及其依赖的本地改动时，才使用 `add --force`：

```bash
pnpm dlx @varo-ui/cli add --target weapp --force button
```

## 使用

```vue
<script setup lang="ts">
import { shallowRef } from 'wevu'
import VButton from '@/components/ui/v-button.vue'

const loading = shallowRef(false)
</script>

<template>
  <VButton :loading="loading" @click="loading = true">
    保存
  </VButton>
</template>
```

组件源码、依赖工具和主题文件都位于业务项目中，可以直接修改。
