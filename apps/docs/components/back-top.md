# BackTop 回到顶部

`VBackTop` 仅支持微信小程序 `weapp-react`。按[微信 React 接入说明](/guide/installation#weapp-react)加载全局样式，无需扩展宿主插件。安装可编辑源码时运行 `varo add --target weapp-react back-top`，会一并安装页面入口、图标和样式。从 `src/components/ui/back-top` 和 `src/lib/varo-react-page` 导入，不要与 npm 的页面入口混用。

## 页面滚动

下面使用 npm。将按钮放在长列表外，与列表同级。用 `pageScroll: true` 开启[页面滚动订阅](/guide/installation#weapp-react-page)。不要覆盖 `onPageScroll`。

```tsx
import { VBackTop } from '@varo-ui/react'
import { createReactPage } from '@varo-ui/react/page'
import { View } from '@weapp-vite/react'

function Checklist() {
  return (
    <>
      {Array.from({ length: 36 }, (_, index) => (
        <View key={index} style={{ padding: '16px' }}>
          清单项
          {index + 1}
        </View>
      ))}
      <VBackTop bottom={72} />
    </>
  )
}

Page(createReactPage(Checklist, { pageScroll: true }))
```

- `threshold` 默认 200 px。滚动距离达到阈值时显示，回到顶部时隐藏。设为 `0` 表示一离开顶部就显示。阈值必须是非负有限数。
- 点击调用 `wx.pageScrollTo`。`duration` 默认为 300 ms；传 `0` 立即返回。`disabled` 阻止操作。`onClick(event)` 通知点击，不代表滚动已完成；`onError(error)` 接收页面滚动失败。
- `right`、`bottom` 默认 16 px，额外计入对应安全区；可传数值或 CSS 长度。`zIndex` 默认 30。`id`、`className`、`style` 作用于按钮。可用 `children` 替换默认图标和“顶部”文字。
- 自定义浮动控件可在页面内调用 `usePageScrollThreshold(200)` 获取布尔值。滚动未跨过阈值时不触发重新渲染。页面隐藏时返回 `false`，返回页面后按该实例之前的位置恢复。未开启 `pageScroll` 时使用页面模式或该 Hook 会抛错。

## 独立滚动容器

容器滚动不会触发页面的 `onPageScroll`。同时传入容器当前位置 `scrollTop` 和 `onScrollToTop(duration)`，由业务代码控制容器回顶。此时不调用微信页面滚动 API，也不要求页面入口。容器滚动后继续同步真实位置，按钮不会自行假定已回顶。

```tsx
import { VBackTop } from '@varo-ui/react'

export function ListBackTop({ top, reset }: { top: number, reset: (ms: number) => void }) {
  return <VBackTop scrollTop={top} onScrollToTop={reset} duration={0}>返回列表开头</VBackTop>
}
```
