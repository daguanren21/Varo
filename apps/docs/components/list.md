# List 列表加载

`VList` 用于列表触底或上拉时加载更多内容。顶部下拉刷新请使用 [PullRefresh](/components/pull-refresh)。

## 演示

<ComponentPlatformDemo component="list" locale="zh">
  <ListDemo locale="zh" />
</ComponentPlatformDemo>

## Props

| Prop             | 类型      | 默认值         | 描述           |
| ---------------- | --------- | -------------- | -------------- |
| `loading`        | `boolean` | `false`        | 正在加载       |
| `finished`       | `boolean` | `false`        | 已加载全部数据 |
| `disabled`       | `boolean` | `false`        | 禁止加载       |
| `immediate`      | `boolean` | `true`         | 挂载后立即请求 |
| `lowerThreshold` | `number`  | `80`           | 提前触发距离   |
| `loadingText`    | `string`  | `'加载中'`     | 加载文案       |
| `finishedText`   | `string`  | `'没有更多了'` | 完成文案       |
| `errorText`      | `string`  | `undefined`    | 可重试错误文案 |

## Events

| Event   | Payload | 描述         |
| ------- | ------- | ------------ |
| `load`  | `void`  | 请求下一页   |
| `retry` | `void`  | 重试失败加载 |

## 微信小程序 React {#weapp-react}

按[React 接入说明](/guide/installation#weapp-react)加载样式。`varo add --target weapp-react list` 会同时安装 `utils/react-page`。列表和页面入口使用同一份 npm 包或本地源码，不要混用。

原生页面滚动时，在页面 JSON 中配置 `{"enablePullDownRefresh": true, "onReachBottomDistance": 80}`。下面的视图每次显示 10 行，下拉恢复首批。`onReachBottomDistance` 单位为 px，微信默认 50，允许设置为 `0`。只有下拉刷新需要 `enablePullDownRefresh`。

```tsx
// view.tsx
import { VList } from '@varo-ui/react'
import { usePullDownRefresh } from '@varo-ui/react/page'
import { View } from '@weapp-vite/react'
import { useState } from 'react'

export function Checklist() {
  const [count, setCount] = useState(10)
  usePullDownRefresh(() => setCount(10))
  return (
    <VList
      autoLoad="page"
      immediate={false}
      dataLength={count}
      finished={count >= 30}
      onLoad={() => setCount(count + 10)}
    >
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ padding: '16px' }}>
          物品
          {i + 1}
        </View>
      ))}
    </VList>
  )
}
```

```ts
// index.ts
import { createReactPage } from '@varo-ui/react/page'
import { Checklist } from './view'

Page(createReactPage(Checklist, { reachBottom: true, pullDownRefresh: true }))
```

- `autoLoad="page"` 使用页面 `onReachBottom`，不创建视口观察器。短列表不能滚动时仍可点按钮加载。默认 `true` 使用观察器，`lowerThreshold` 只对该模式生效。`false` 禁用自动触底。`immediate` 独立控制挂载时请求。
- 点击和自动请求共用一次加载机会。异步加载将 `loading` 从 `true` 切回 `false`，同步分批显示则传入变化的 `dataLength`。`finished`、`disabled` 和 `errorText` 阻止继续加载；错误按钮调用 `onRetry`，未提供时调用 `onLoad`。
- 自管列表可从页面入口导入 `useReachBottom(handler)`。同一页面每种事件只允许一个处理者，不能再给使用页面模式的 `VList` 注册触底 Hook。两个事件分别按需开启，不依赖 `pageScroll`。隐藏和卸载的页面不接收新事件。
- Hook 处理异步操作时需返回 Promise。等待期间忽略同类重复事件。下拉刷新完成或失败时，页面入口负责调用 `wx.stopPullDownRefresh()`；若已隐藏，则等返回该页面再停止。业务负责错误提示、请求取消以及协调刷新与分页。局部 `scroll-view` 请使用 [PullRefresh](/components/pull-refresh)。
