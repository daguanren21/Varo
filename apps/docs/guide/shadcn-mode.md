# 用 Registry 自建组件库

**要掌握设计和源码，先用 CLI。** 像 shadcn 一样把组件复制到自己的项目，维护自己的名字、接口、主题和发布节奏。`@varo-ui/headless` 提供交互规则，不要求采用 Varo 外观。只想使用现成控件、不想维护组件库时，再选[成品包](/guide/installation)：Vue 3 H5 用 `@varo-ui/h5`，Wevu 小程序用 `@varo-ui/weapp`，微信 React 用 `@varo-ui/react`。

## 从一个品牌组件开始 {#ui-kit}

在已有工程中选一条命令。`templates/ui-kit` 不安装成品组件包，也不会覆盖项目配置。按 CLI 输出补齐 `Dependencies` 和 `Dev dependencies`。同一个项目要一起安装的条目放在一次 `add` 中，避免重复写入共享文件。

```bash
# 微信 React：函数组件和 Hooks，使用动态模板
pnpm dlx @varo-ui/cli add --target weapp-react templates/ui-kit utils/react-page

# 微信 Vue SFC 语法：运行时是 Wevu，不引入 Vue DOM
pnpm dlx @varo-ui/cli add --target weapp templates/ui-kit

# 浏览器 Vue 3
pnpm dlx @varo-ui/cli add --target h5 templates/ui-kit
```

- 在 `src/components/ui/brand.styles.ts` 调整 `day`、`night` 两套配色。`primary` 和 `quiet` 各有对应的文字色 `onPrimary` 和 `onQuiet`。用 [weapp-stylex](https://stylex.weapp.dev/zh/styles/) 编译，不要把 `stylex.create` 的映射对象放入页面数据。
- 在 `brand-button.tsx` 或 `v-brand-button.vue` 中用 Tailwind 处理布局、间距和尺寸。`cn` 把 `className` 放在最后，调用方可用 `px-6` 替换默认 `px-4`。避免让两套工具同时定义同一个属性。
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

**React** 在 `src/app.css` 加 `@import './ui-kit.css';`。按[页面入口](/guide/installation#weapp-react-page)在 `src/pages/index/view.tsx` 使用本地组件。组件将 `stylex.props()` 的 `className` 与工具类合并，同时绑定 `style`。

<<< ../../../scripts/consumer-fixtures/ui-kit/view.tsx

**Wevu** 已在上面的 `weapp.styles` 全局加载入口。保留 `apply-shared`；`computed` 重算 `stylex.attrs()`，同时绑定 `class` 与 `style`。在 `src/pages/index/index.vue` 中使用：

<<< ../../../scripts/consumer-fixtures/ui-kit/index.vue

### Vue 3 H5

浏览器不需要小程序的转义和 rpx 转换。用 `@tailwindcss/vite` 和 `weapp-stylex/compiler` 的 Web 输出，在 `src/main.ts` 导入 `./ui-kit.css`。以下为 Vite 配置与 `src/App.vue`：

<<< ../../../scripts/consumer-fixtures/ui-kit/vite.config.mjs

<<< ../../../scripts/consumer-fixtures/ui-kit/App.vue

### 由本地组件扩展为库

先在本地调整 `brand.styles.ts` 和组件的 `tone` 联合类型，再把相同规则复用到其他控件。分发源码时按目标端区分源文件。若选择修改 Varo 已有皮肤而不是从空白品牌开始，下面是 Wevu 普通组件的接入方式。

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

CLI 默认不覆盖已有文件。确认要替换本地版本时使用 `--force`：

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
