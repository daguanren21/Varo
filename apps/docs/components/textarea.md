# Textarea 文本域

## 演示

<FormComponentDemo example="textarea" locale="zh" />

## 微信小程序 React {#weapp-react}

从 `@varo-ui/react` 导入 `VTextarea`，或使用 `varo add --target weapp-react textarea` 安装源码。需要注册 [varoReactHosts()](/guide/installation#weapp-react-hosts)。

```tsx
import { VTextarea } from '@varo-ui/react'

export function Note() {
  return <VTextarea label="集合备忘" rows={3} maxLength={100} showWordLimit clearable />
}
```

`confirmType` 默认为 `return`，回车换行；也可指定 `send`、`search`、`next`、`go`、`done` 并在 `onConfirm` 中处理确认事件。`adjustPosition`、`cursorSpacing`、`confirmHold`、`holdKeyboard` 和 `onKeyboardHeightChange` 与 [VInput](/components/input#weapp-react) 一致。`onLineChange` 报告文本行数变化，其 `height` 是文本高度，不是键盘高度。

## 自适应高度

继承 `VInput` 的文本域能力，默认 `type="textarea"`。

## Props
