# TextEllipsis 文本省略

`VTextEllipsis` 仅支持微信小程序 `weapp-react`。按[接入说明](/guide/installation#weapp-react)启用动态渲染和全局样式，无需扩展宿主插件。

```bash
pnpm dlx @varo-ui/cli add --target weapp-react text-ellipsis
```

源码安装从 `src/components/ui/text-ellipsis` 导入；下例使用 npm 包。

## 受控展开

```tsx
import { VTextEllipsis } from '@varo-ui/react'
import { useState } from 'react'

export function Route() {
  const [expanded, setExpanded] = useState(false)
  return (
    <VTextEllipsis
      rows={1}
      text="从南门出发，沿湖向东走过芦苇荡，到观鸟台休息十分钟。继续沿木栈道前往北岸，在游客中心补水后，穿过香樟林返回南门。"
      expanded={expanded}
      onExpandedChange={setExpanded}
      expandText="展开路线"
      collapseText="收起路线"
    />
  )
}
```

## API

- `text: string` 必填。始终把完整原文交给宿主，保留换行，不按 UTF-16 长度截取。收起时用 `-webkit-line-clamp` 限制到 `rows` 行（默认 `2`，须为正安全整数）。实际换行和省略号由微信渲染器决定；不支持该样式时可能显示全文。
- `expanded` 控制是否展开，按钮通过 `onExpandedChange(next)` 请求切换。省略 `expanded` 则从 `defaultExpanded`（默认 `false`）初始化并在内部切换。父组件直接改变状态不会触发回调。
- `expandable` 默认 `true`。组件不测量溢出，非空白文本即使很短也提供独立的原生按钮；已知不需要切换时可传 `false` 隐藏按钮。`disabled` 禁用按钮，不阻止父组件更新。
- `expandText` 和 `collapseText` 是可见的操作名称，默认取配置中的 `messages.expand` 和 `messages.collapse`。按钮在限行区域之外，展开后可收起。
- `id`、`className` 和 `style` 作用于 `.varo-text-ellipsis`。请给文本容器留出有限的可用宽度。
