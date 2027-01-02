# CountDown 倒计时

`VCountDown` 用于微信小程序 `weapp-react` 的限时提示。输入 `time` 是剩余时长，单位为毫秒，不是时间戳。倒计时只用于显示，订单、库存和优惠是否有效仍由业务服务决定。

## 接入

完成[微信 React 接入](/guide/installation#weapp-react)并加载全局样式。组件使用内置宿主，无需 `varoReactHosts()`。通过 `varo add --target weapp-react countdown` 安装时从 `src/components/ui/countdown` 导入。npm 示例：

```tsx
import type { CountDownInstance } from '@varo-ui/react'
import { VCountDown } from '@varo-ui/react'
import { Button } from '@weapp-vite/react'
import { useRef } from 'react'

export function Offer({ expire }: { expire: () => void }) {
  const clock = useRef<CountDownInstance>(null)
  return (
    <>
      <VCountDown ref={clock} time={90000} format="mm:ss" autoStart={false} onEnd={expire} />
      <Button onTap={() => clock.current?.start()}>开始或继续</Button>
      <Button onTap={() => clock.current?.pause()}>暂停</Button>
      <Button onTap={() => clock.current?.reset()}>重置</Button>
    </>
  )
}
```

## 时间与控制

- `time` 必须是非负安全整数。`autoStart` 默认为 `true`。修改 `time` 或调用 `reset()` 会回到完整时长，并按 `autoStart` 决定是否开始。
- `pause()` 保留实际剩余时间，`start()` 从暂停处继续。计时结束后先重置再开始。卸载会清理定时器。
- `format` 默认为 `HH:mm:ss`，支持 `DD`、`HH`、`mm`、`ss` 和 `S` / `SS` / `SSS` 小数秒。省略高位单位时，时长累积到下一单位；例如 90 分钟用 `mm:ss` 显示 `90:00`。
- `onChange(remaining)` 接收剩余毫秒数，`onEnd()` 在每轮到期时通知一次。初始时长为零时，在开始时通知。显示值按最小可见单位向上取整。小数秒按不低于 50 毫秒的周期刷新，刷新时按实际经过时间校正，不保证每个刻度都触发回调。

## 自定义呈现

需要把时间放进其他控件时，使用 `useCountDown({ time, format, autoStart, onChange, onEnd })`。它返回 `text`、`remaining`、`running` 和 `start`、`pause`、`reset`。每次调用独立计时，同一倒计时只创建一个实例。

微信 React 示例「寄存演练 → 费用试算」将倒计时与 [Price 价格](/components/price) 组合，演示到期后恢复原价。
