# SearchSuggestions 搜索建议

`VSearchSuggestions` 仅支持微信小程序 `weapp-react`。应用提供候选词和历史记录，决定选中后是否填入[搜索栏](/components/searchbar#weapp-react)、提交搜索或记录关键词。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)启用动态渲染。面板放在页面根部时，默认模板深度 4（含文本）即可。面板和 `useSearchHistory` 均无需宿主插件。

- **可编辑源码**：执行 `pnpm dlx @varo-ui/cli add --target weapp-react search-suggestions`，安装 CLI 列出的依赖。从 `src/components/ui/search-suggestions` 具名导入组件、Hook 和类型。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`。不要同时加载包样式。
- **npm**：执行 `pnpm add @varo-ui/react`，在 `src/app.css` 中写入 `@import '@varo-ui/react/style.css';`。从 `@varo-ui/react` 具名导入。

点「轻量背包」中的高亮部分，选中的是「背包」。再点「随行杯」，然后从历史记录中重选「背包」，它会回到首位。删除记录不会改变当前选择。

```tsx
import type { SearchSuggestion } from '@varo-ui/react'
import { useSearchHistory, VSearchSuggestions } from '@varo-ui/react'
import { useState } from 'react'

const items: readonly SearchSuggestion[] = [
  { value: '背包', label: '轻量背包', description: '12 L，带防雨罩' },
  { value: '随行杯' },
]

export function SearchSuggestionsDemo() {
  const [query, setQuery] = useState('')
  const history = useSearchHistory(3)
  return (
    <VSearchSuggestions
      title={query ? `已选：${query}` : '搜索建议'}
      highlight="背包"
      historyTitle="最近搜索"
      items={items}
      history={history.items}
      onSelect={(value) => {
        setQuery(value)
        history.record(value)
      }}
      onRemove={history.remove}
      onClear={history.clear}
    />
  )
}
```

## 面板 API

`VSearchSuggestionsProps` 的属性均可选：

- `items` 为 `readonly SearchSuggestion[]`。每项为 `{ value: string, label?: string, description?: string, disabled?: boolean }`，省略 `label` 时显示 `value`。`history` 为 `readonly string[]`。每组内的值去除首尾空白、忽略大小写后必须非空且唯一；两组之间可以重复。
- `highlight?: string` 按 [Highlight](/components/highlight) 的默认规则，在候选项的显示文本和描述中高亮一个关键词，忽略大小写，按字面匹配。历史记录不高亮。点击可选项的高亮片段只触发一次 `onSelect`，传入原始 `value`。CLI 安装 `search-suggestions` 时会一并安装 `highlight`。
- `onSelect(value, source)` 收到原始字符串（保留首尾空白），不是显示标签。`SearchSuggestionSource` 为 `'suggestion'` 或 `'history'`。不传 `onSelect` 时两组均只展示文本。单项 `disabled` 只阻止选择该项。
- 有历史记录时，`onRemove(term)` 接收原始历史词，`onClear()` 请求清空历史。`onClose()` 请求关闭面板。未提供回调的操作不显示，操作点击不冒泡。
- `loading` 优先显示加载状态，隐藏错误和重试。否则有 `error` 时显示错误文本，传入 `onRetry()` 才能重试。两种状态都隐藏候选词，历史记录仍可操作。正常状态下无候选词时显示 `emptyText`。面板的 `disabled` 禁用所有操作。
- `title`、`historyTitle` 分别设置候选词和历史记录的标题。`id`、`className` 和 `style` 作用于根节点 `.varo-search-suggestions`。

## useSearchHistory

`useSearchHistory(limit = 5)` 返回 `SearchHistory`。`limit` 必须是正安全整数。减小上限会丢弃较旧的记录，调大后不会恢复。

- `items` 为 `readonly string[]`，最近使用的词排在最前。
- `record(term)` 去除首尾空白，忽略空白词。按大小写不敏感的方式去重，保留最新写法和内部空白。`remove(term)` 按同一规则匹配，`clear()` 清空记录。

只有调用 `record` 才会记入历史。记录只保存在当前 Hook 实例的内存中，卸载后丢失。组件和 Hook 不发起网络请求，也不读写本地存储。需要跨会话保存时，由应用明确选择并实现存储策略。接入商品搜索见[零售首页](/components/product-card#retail-home)。
