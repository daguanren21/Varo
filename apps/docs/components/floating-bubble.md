# FloatingBubble 悬浮球

`VFloatingBubble` 仅支持微信小程序 `weapp-react`。完成[微信 React 接入](/guide/installation#weapp-react)，加载全部安装的全局样式，注册一次 [varoReactHosts()](/guide/installation#weapp-react-hosts)。可编辑源码用 `varo add --target weapp-react floating-bubble`，从 `src/components/ui/floating-bubble` 导入。

## 点击和拖动

下面的 npm 示例使用 [`createReactPage`](/guide/installation#weapp-react-page) 的窗口尺寸。将组件放在页面根部，避开带变换的祖先。

```tsx
import { VFloatingBubble } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

export function Help() {
  const [open, setOpen] = useState(false)
  return (
    <>
      {open && <Text>可拖动帮助入口，松手自动贴边。</Text>}
      <VFloatingBubble onClick={() => setOpen(!open)}>{open ? '收起' : '帮助'}</VFloatingBubble>
    </>
  )
}
```

- 直径 52 px，默认在右下方，距视口左右和顶部至少 12 px、底部预留 72 px。自动范围在页面可见并取得窗口信息后生效。自定义工具栏或安全区请将 `bounds` 设为 `{ left, top, right, bottom }`，限制球左上角的视口坐标；此时无需页面窗口订阅。
- 默认 `axis="both"`，松手 `snap="x"` 就近吸附左右边缘。用 `snap={false}` 自由停放。`position`、`defaultPosition`、`onPositionChange`、`disabled`、`onClick`、`id`、`className`、`style` 与 [Drag](/components/drag) 一致。拖动不会触发点击。
- `children` 建议使用简短文字或图标，默认显示「更多」。操作及浮层由页面管理。
