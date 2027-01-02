# Statistic 统计数值

`VStatistic` 仅支持微信小程序 `weapp-react`，展示一个由应用提供的数值。需要按条件切换一组指标时用[摘要看板](/blocks/application-blocks#summary-dashboard)，比较各项大小时用[条形图](/blocks/data-workspace#metrics-chart)。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)安装宿主依赖并启用动态渲染。直接放在页面根部时，默认[模板深度 4](/guide/installation#weapp-react-depth)（含原始文本 `#text`）即可，无需宿主插件。

- **npm**：执行 `pnpm add @varo-ui/react`，在 `src/app.css` 中写入 `@import '@varo-ui/react/style.css';`。从 `@varo-ui/react` 具名导入 `VStatistic` 和类型 `VStatisticProps`。
- **可编辑源码**：执行 `pnpm dlx @varo-ui/cli add --target weapp-react statistic button utils/react-page`，安装 CLI 列出的依赖。从 `src/components/ui/statistic` 具名导入组件和类型，示例按钮从 `src/components/ui/button` 导入。只展示数值时可省略 `button`。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。

将示例保存为 `src/pages/statistic/view.tsx`，按[页面入口](/guide/installation#weapp-react-page)在同目录 `index.ts` 注册 `Page(createReactPage(StatisticDemo))`。点按钮切换加载状态，观察金额和货币符号一起隐藏、恢复。

```tsx
import { VButton, VStatistic } from '@varo-ui/react'
import { useState } from 'react'

export function StatisticDemo() {
  const [loading, setLoading] = useState(false)
  return (
    <>
      <VStatistic title="订单金额" prefix="¥" value="1,260.00" description="示例订单合计，非实付" loading={loading} />
      <VButton onClick={() => setLoading(!loading)}>{loading ? '显示金额' : '显示加载状态'}</VButton>
    </>
  )
}
```

## 数值与展示

- `value: number | string` 必填。有限数值保留正负和零；预格式化字符串按原文显示为纯文本。`NaN`、无穷大、空串和纯空白字符串无效。组件不推断币种、金额单位或地区格式。需要按元或分展示价格时用 [VPrice](/components/price)。
- `title`、`description`、`prefix`、`suffix` 均为可选字符串。`loading` 为真时显示加载提示，隐藏数值及前后缀。`tone` 可选 `default`、`primary`、`success`、`warning`、`danger`。
- `id`、`className`、`style` 作用于根节点 `.varo-statistic`。`.varo-statistic__value` 只包含数值，前后缀分别使用 `.varo-statistic__prefix` 和 `.varo-statistic__suffix`。

在[本地订单统计示例](/guide/installation#weapp-react-statistics)中，切换订单状态，对照金额与每单件数。
