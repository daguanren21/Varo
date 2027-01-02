# Drag 拖动

`VDrag` 仅支持微信小程序 `weapp-react`。按[微信 React 接入说明](/guide/installation#weapp-react)启用动态渲染、加载全局样式并注册一次 [varoReactHosts()](/guide/installation#weapp-react-hosts)。用 `varo add --target weapp-react drag` 安装源码后，从 `src/components/ui/drag` 导入。npm 示例：

```tsx
import { VDrag } from '@varo-ui/react'
import { View } from '@weapp-vite/react'
import { useState } from 'react'

export function Dock() {
  const [position, move] = useState({ x: 0, y: 16 })
  return (
    <View style={{ position: 'relative', width: '240px', height: '120px' }}>
      <VDrag
        bounds={{ left: 0, top: 0, right: 180, bottom: 76 }}
        style={{ width: '60px', height: '44px' }}
        position={position}
        onPositionChange={move}
        snap="x"
        onClick={() => move({ ...position, x: position.x ? 0 : 180 })}
      >
        换边
      </VDrag>
    </View>
  )
}
```

- `bounds` 是把手**左上角**相对于定位父容器的范围（含端点，单位 px）。示例将 240 × 120 的容器减去 60 × 44 的把手。组件不测量内容，坐标必须有限，起点不得大于终点。
- `position` 受控，`defaultPosition` 非受控，均为 `{ x, y }`。省略时从左上角开始。超界位置按边界显示。移动期间只是预览；松手且位置变化才调用 `onPositionChange(next)`。父组件不接受时回到原位。
- `axis` 为 `both`（默认）、`x` 或 `y`；`snap` 为 `false`（默认）或上述任一轴。松手时在允许的轴上就近吸边，正中时取较大值。
- 整个内容是把手，会拦截页面触摸滚动。第一个手指移动达到 4 px 后不会触发本次 `onClick`。取消、禁用或外部位置变化会撤销预览。`disabled` 禁用拖动与点击。请用 `onClick` 提供轻触操作，不要嵌套独立按钮。
- `id`、`className`、`style` 传到把手，保留定位样式和 `transform`。固定在视口的操作入口见[悬浮球](/components/floating-bubble)。
