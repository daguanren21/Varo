# Searchbar 搜索栏

## 演示

<FormComponentDemo example="searchbar" locale="zh" />

## 微信小程序 React {#weapp-react}

使用 `varo add --target weapp-react searchbar` 安装源码，或从 `@varo-ui/react` 导入。使用键盘确认和微信输入属性时注册 [varoReactHosts()](/guide/installation#weapp-react-hosts)：

```tsx
import { VSearchbar } from '@varo-ui/react'

export function Search({ find }: { find: (query: string) => void }) {
  return (
    <VSearchbar
      inputAriaLabel="搜索物品"
      confirmType="search"
      maxLength={24}
      onSearch={find}
      onClear={() => find('')}
    />
  )
}
```

`onSearch` 对按钮和键盘使用同一份已接受的值。`value` 受控时，父组件需通过 `onChange` 更新值。`onFocus`、`onBlur` 接收宿主事件，`autoFocus` 和 `focus` 与 [VInput](/components/input#weapp-react) 一致。没有注册插件时，不传扩展属性仍可通过搜索按钮提交。

`adjustPosition`、`cursorSpacing`、`confirmHold`、`holdKeyboard` 和 `onKeyboardHeightChange` 透传给 [VInput](/components/input#weapp-react)。高度变化不会提交搜索。

如需[搜索建议和历史记录](/components/search-suggestions)，将 `VSearchSuggestions` 与搜索栏并列渲染。用 `onChange` 更新草稿和候选词，让 `onSearch` 和面板的 `onSelect` 共用提交逻辑。选中时还要更新受控的 `value`；仅在需要记住搜索时调用 `useSearchHistory` 返回的 `record`。

## Props

| Prop             | 类型      | 默认值      | 描述                   |
| ---------------- | --------- | ----------- | ---------------------- |
| `value`          | `string`  | `''`        | 当前值                 |
| `placeholder`    | `string`  | `'Search'`  | 占位文本               |
| `inputAriaLabel` | `string`  | `undefined` | 搜索输入框的无障碍名称 |
| `actionText`     | `string`  | `''`        | 右侧操作文本           |
| `clearable`      | `boolean` | `true`      | 可清空                 |
| `disabled`       | `boolean` | `false`     | 禁用                   |

## Events

下表 DOM 事件类型仅适用于 H5；原生事件的 payload 由对应 SFC 与宿主定义，不是浏览器 `MouseEvent`。

| Event    | Payload      | 描述         |
| -------- | ------------ | ------------ |
| `search` | `string`     | 提交搜索     |
| `cancel` | `void`       | 点击右侧操作 |
| `clear`  | `MouseEvent` | 清空         |
