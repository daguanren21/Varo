# Notify 顶部通知

`VNotify` 仅支持微信小程序 `weapp-react`。按[接入说明](/guide/installation#weapp-react)启用动态渲染并加载全局样式，无需扩展宿主插件。

```bash
pnpm dlx @varo-ui/cli add --target weapp-react notify
```

源码安装从 `src/components/ui/notify` 导入；下例使用 npm 包。通知固定在顶部，不占页面布局空间。长篇说明建议用页面内的 [TextEllipsis](/components/text-ellipsis)。

## 显示和替换

```tsx
import { VNotify } from '@varo-ui/react'
import { Button } from '@weapp-vite/react'
import { useState } from 'react'

export function Departure() {
  const [notice, setNotice] = useState<'info' | 'warning'>()
  return (
    <>
      <VNotify
        visible={notice != null}
        type={notice}
        message={notice === 'warning' ? '雨天请改走东门' : '八点半在南门集合'}
        onClose={() => setNotice(undefined)}
      />
      <Button onTap={() => setNotice('info')}>集合提醒</Button>
      <Button onTap={() => setNotice('warning')}>雨天提醒</Button>
    </>
  )
}
```

## API

- `message: string | number` 必填。空字符串隐藏通知并停止计时，数字 `0` 正常显示。`type` 可选 `info`（默认）、`success`、`warning`、`danger`。请在消息正文中说明结果，不要只靠颜色。
- `visible` 控制显示；不传时用 `defaultVisible`（默认 `false`）初始化。非受控通知关闭后，改变消息不会重新打开；可改变 React `key` 重新挂载。
- `duration` 默认 `3000` 毫秒，接受 `0` 到 `2147483647` 的整数。`0` 禁止自动关闭。显示期间替换 `message`、`type` 或 `duration` 会重新计时，仅改变回调不会。组件隐藏或卸载时取消计时。
- `closeable` 默认 `true`。原生按钮的 `closeText` 默认取配置中的 `messages.close`。关闭按钮和计时都禁用时，需由父组件隐藏通知。
- 手动关闭或到期时，依次调用 `onVisibleChange(false)` 和 `onClose('manual' | 'timeout')`。受控模式下这是关闭请求，父组件须更新 `visible`；手动请求会取消本次倒计时。直接更新 `visible` 不触发回调。
- `id`、`className` 和 `style` 作用于根节点 `.varo-notify`。一个实例只显示一条消息，不管理全局队列。
