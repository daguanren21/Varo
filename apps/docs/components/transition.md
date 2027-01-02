# Transition 显隐过渡

`VTransition` 仅支持微信小程序 `weapp-react`。按[接入说明](/guide/installation#weapp-react)启用动态渲染和全局样式，无需扩展宿主插件。

```bash
pnpm dlx @varo-ui/cli add --target weapp-react transition
```

源码安装从 `src/components/ui/transition` 导入；下例使用 npm 包。

## 保留离场内容

```tsx
import { VTransition } from '@varo-ui/react'
import { Button, Text } from '@weapp-vite/react'
import { useState } from 'react'

export function Directions() {
  const [visible, setVisible] = useState(false)
  return (
    <>
      <Button onTap={() => setVisible(!visible)}>{visible ? '隐藏路线' : '显示路线'}</Button>
      <VTransition visible={visible}>
        <Text>从南门出发，沿湖向东走。</Text>
      </VTransition>
    </>
  )
}
```

始终渲染 `VTransition`，只切换 `visible`。若用条件表达式直接移除组件或子内容，就没有可淡出的内容。开关应放在过渡容器外。

## API

- `visible: boolean` 必填。首次可见时从透明淡入，进入时的类依次为 `.varo-transition--enter-from`、`--enter`、`--entered`。离场时使用 `--leave` 并阻止指针点按。快速切换会取消旧阶段并从当前透明度反向过渡。
- `duration` 默认 `180` 毫秒，接受 `0` 到 `2147483647` 的整数，控制单次淡入或淡出。初次淡入前单独提交起始样式。组件按计时推进，不依赖宿主动画结束事件。
- `reducedMotion` 默认跟随全局配置。传 `true` 或 `duration={0}` 时立即切换，不等待定时器。支持媒体查询的宿主也会按系统偏好停用 CSS 动效；如需同步缩短组件生命周期，请显式配置 `reducedMotion`。
- `unmountOnExit` 默认 `true`，淡出完成后卸载子树。传 `false` 时保留子树和内部状态，用 `.varo-transition--hidden` 隐藏；子组件的副作用仍在运行。
- `onAfterEnter()`、`onAfterLeave()` 在对应最终状态提交后调用。初始隐藏、被打断的阶段以及直接卸载不会触发完成回调。卸载会取消计时。
- `id`、`className`、`style` 作用于根节点 `.varo-transition`。容器为 `children` 增加一层宿主 `View`，嵌套时请留意[模板深度](/guide/installation#weapp-react-depth)。
