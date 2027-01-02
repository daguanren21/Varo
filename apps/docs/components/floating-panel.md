# FloatingPanel 浮动面板

`VFloatingPanel` 仅支持微信小程序 `weapp-react`。完成[微信 React 接入](/guide/installation#weapp-react)，加载全部安装的全局样式并注册一次 [varoReactHosts()](/guide/installation#weapp-react-hosts)。用 `varo add --target weapp-react floating-panel` 安装源码后，从 `src/components/ui/floating-panel` 导入。npm 示例：

```tsx
import { VButton, VFloatingPanel } from '@varo-ui/react'
import { useState } from 'react'

export function Locations() {
  const [height, setHeight] = useState(104)
  return (
    <VFloatingPanel detents={[104, 216]} height={height} onHeightChange={setHeight}>
      {['东门', '西门', '服务台'].map(name => (
        <VButton key={name} block onClick={() => setHeight(104)}>{name}</VButton>
      ))}
    </VFloatingPanel>
  )
}
```

- `detents` 默认为 `[96, 240, 420]`。至少两个严格递增的有限高度（px），含 44 px 把手，不含底部安全区。每档至少 44 px。视觉高度受视口限制；请按屏幕可用空间选择档位。
- `height` 受控，`defaultHeight` 非受控，默认最低档。位置取最近档，等距选较低档。仅拖动顶部把手可以预览高度，松手换档时调用 `onHeightChange(height)`。触摸取消、档位变化或禁用将撤销预览，不提交。
- 轻触把手进入下一档，最高档回到最低档。`handleText` 可替换「展开 / 收起」。`disabled` 仅锁定把手；内容使用独立纵向滚动区，仍可操作。
- `id`、`className`、`style` 作用于面板根节点。放在页面根部，不要覆盖 `height`。这是非模态面板，不带遮罩，不阻止页面其他交互。需要关闭时由父组件卸载。
