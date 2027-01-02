# Price 价格

`VPrice` 用于展示价格、原价和小计，只支持微信小程序 `weapp-react`。它只负责格式化，不进行计价、折扣计算或支付。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)加载全局样式，不需要 `varoReactHosts()`。安装可编辑源码时运行 `varo add --target weapp-react price`，从 `src/components/ui/price` 导入。npm 用法：

```tsx
import { VPrice } from '@varo-ui/react'

export function Quote() {
  return (
    <>
      <VPrice cents={1299} size="lg" />
      <VPrice price="19.90" line size="sm" />
    </>
  )
}
```

## 金额单位

`price` 和 `cents` 必须且只能传一个。Varo 零售数据中的整数分应传给 `cents`：`cents={1299}` 显示 `¥12.99`，而 `price={1299}` 显示 `¥1299.00`。

- `price` 接受主货币单位的十进制字符串，或绝对值不超过 `Number.MAX_SAFE_INTEGER` 的有限数字。`cents` 接受安全整数或整数字符串，固定按百分之一换算，与显示位数无关。
- 要保留较大金额或精确的十进制输入，使用普通数字字符串，不要包含货币符号、分组符或科学计数法。组件无法恢复传入前已经损失的数字精度。
- `digits` 为 0–20 的整数，默认 `2`。多余的小数位按四舍五入显示，恰好一半时向远离零的方向舍入。`price="1.005"` 显示 `¥1.01`。非法金额或位数会抛错，不会静默变成零。

## 外观

使用 `thousands` 开启三位分组，`symbol` 默认 `¥`，传空字符串可隐藏。`position` 可选 `before` 或 `after`。`line` 显示划线价，`size` 可选 `sm`、`md`（默认）、`lg`。`id`、`className`、`style` 作用于根节点。

在微信 React 示例的「寄存演练 → 费用试算」中可切换柜型和时长，观察金额与[倒计时](/components/countdown)联动。
