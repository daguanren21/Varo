# Highlight 关键词高亮

`VHighlight` 仅支持微信小程序 `weapp-react`。它在纯文本中标出关键词，保留原文的大小写、空白和标点，不解析 HTML。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)启用动态渲染。以下两种方式任选其一：

- **可编辑源码**：执行 `pnpm dlx @varo-ui/cli add --target weapp-react highlight`，安装 CLI 列出的依赖。从 `src/components/ui/highlight` 具名导入组件和类型。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`。不要同时加载包样式。
- **npm**：执行 `pnpm add @varo-ui/react`，在 `src/app.css` 中写入 `@import '@varo-ui/react/style.css';`。从 `@varo-ui/react` 具名导入。

组件只用内置 `Text`，无需宿主插件。从根节点算起，最深为 `Text`（0）→ `Text`（1）→ `#text`（2）。默认[模板深度](/guide/installation#weapp-react-depth)上限为 4，因此组件外最多可再套两层宿主节点。

## 字面匹配与大小写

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

`+` 按普通字符匹配。第一行高亮 `C++`、`c++` 和 `C+`；第二行区分大小写，跳过 `c++`。虽然 `C+` 排在关键词列表前面，开头仍会高亮完整的 `C++`。

## API

`VHighlightProps` 中只有 `text` 必填：

- `text: string` 为原文。`keywords` 接受 `string` 或 `readonly string[]`，不传或没有匹配时原样显示文本。
- `caseSensitive?: boolean` 默认为 `false`，按 JavaScript 的 Unicode 简单大小写折叠规则匹配。设为 `true` 时区分大小写。
- `id`（`string`）、`className`（`ClassValue`）和 `style`（`MiniProgramHostProps['style']`）作用于根节点 `.varo-highlight`。
- `highlightClassName`（`ClassValue`）和 `highlightStyle`（`MiniProgramHostProps['style']`）作用于每个匹配片段的嵌套 `Text` 节点 `.varo-highlight__mark`。

关键词不是正则表达式。空字符串和纯空白关键词会被忽略，其他关键词保留首尾空白。组件从左到右选择起点最早的匹配；起点相同时选最长的。每次从匹配末尾继续，标出所有不重叠的匹配。关键词顺序和重复项不影响结果。

在[搜索建议](/components/search-suggestions)中，直接传入 `highlight` 即可高亮候选词和描述，无需改写提交值。
