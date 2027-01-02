# NetworkBar 网络状态栏

`VNetworkBar` 仅支持微信小程序 `weapp-react`。页面用 [`createReactPage`](/guide/installation#weapp-react-page) 注册，加载[全局样式](/guide/installation#weapp-react)。不需要扩展宿主插件。

```bash
pnpm dlx @varo-ui/cli add --target weapp-react network-bar
```

源码安装同时提供 `notice-bar` 和 `utils/react-page`。组件从 `src/components/ui/network-bar` 导入，页面工具从 `src/lib/varo-react-page` 导入。不要把源码组件和 npm 页面入口混用。

## 离线和恢复

```tsx
// view.tsx
import { VNetworkBar } from '@varo-ui/react'
import { useNetworkStatus } from '@varo-ui/react/page'
import { Text } from '@weapp-vite/react'

export function Checklist() {
  const network = useNetworkStatus()
  return (
    <>
      <VNetworkBar offlineText="当前离线，仍可保存本机清单" />
      <Text>{network?.networkType ?? '未上报'}</Text>
    </>
  )
}
```

```ts
// index.ts
import { createReactPage } from '@varo-ui/react/page'
import { Checklist } from './view'

Page(createReactPage(Checklist))
```

- 仅明确离线时显示 `offlineText`（默认「当前网络已断开」）。可传 `action` 节点，例如查看详情的 `VButton`。按钮行为由应用实现。
- 同一次页面显示期间，从离线恢复连接后显示 `recoveryText`（默认「网络连接已恢复」）。`recoveryDuration` 默认为 2000 ms，传 `0` 关闭恢复提示。首次在线、网络类型切换或重新进入页面不会提示恢复。
- 断网时立即撤销上一次恢复计时。`id`、`className` 和 `style` 作用于通知栏。隐藏时不占页面空间。

## useNetworkStatus

Hook 返回只读的 `ReactNetworkStatus` 或 `null`，网络状态栏和自定义视图共享一次查询与监听。

`lastRecovery` 在第一次恢复前为 `null`。每次从离线恢复时生成新对象，`lastRecovery.count` 记录连续订阅期间的恢复次数。即使断网和恢复发生在同一次渲染前，也会计数。在线切换网络类型不会生成新对象。页面隐藏或最后一个订阅者退出后重置。

- `networkType`：`wifi`、`2g`、`3g`、`4g`、`5g`、`none` 或 `unknown`。`isConnected` 优先使用微信事件给出的布尔值。初始查询中 `none` 表示离线，`unknown` 的连接状态为 `null`，其余已知类型表示已连接。
- 首次结果前、页面隐藏或未获取到状态时，Hook 返回 `null`。没有配对的监听与移除 API 时只查询。页面重新显示时重新读取；较晚返回的查询不会覆盖更新的事件。
- 连接状态不保证业务接口可用。组件不探测服务器、不自动重试，也不保存数据。浏览器预览只使用浏览器的在线提示，不猜测 Wi-Fi 或蜂窝网络类型。

在示例「管理 → 窗口与交互」查看连接类型。断网后仍可在清单页编辑并保存，恢复网络后检查提示是否自动消失。
