# PriceBreakdown 金额明细

`VPriceBreakdown` 在微信小程序 `weapp-react` 中显示应用提供的金额行与合计。收起明细时合计仍可见。组件不累加行金额，不推断支付结果。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)加载全部安装的全局样式。独立使用不需要 `varoReactHosts()`。可编辑源码执行 `varo add --target weapp-react price-breakdown`，从 `src/components/ui/price-breakdown` 导入。npm 示例：

```tsx
import { VPriceBreakdown } from '@varo-ui/react'
import { useState } from 'react'

const items = [
  { id: 'goods', label: '商品金额', amount: 2180 },
  { id: 'coupon', label: '结伴出行券', amount: -500 },
]

export function Estimate() {
  const [expanded, setExpanded] = useState(true)
  return (
    <VPriceBreakdown
      title="补给试算"
      items={items}
      totalCents={1680}
      totalLabel="预计合计"
      collapsible
      expanded={expanded}
      onExpandedChange={setExpanded}
    />
  )
}
```

## 金额与交互

- `items` 为只读 `PriceBreakdownItem[]`。每行包含唯一非空 `id`、`label` 和 `amount`。`amount` 和必传的 `totalCents` 均为安全整数分，允许负数和零。无论展开与否都会检查金额与 ID。合计与行金额独立，例如未支付凭证可同时展示商品费用和零实付。
- `title` 可省略，`totalLabel` 默认「合计」。`symbol` 和 `thousands` 统一传给各行与合计的 [VPrice](/components/price)。`id`、`className`、`style` 用于容器。
- 默认始终展示所有行。开启 `collapsible` 后，可用 `defaultExpanded` 设置初始状态（默认 `true`），或由 `expanded` 受控。点击按钮触发 `onExpandedChange(next)`，父组件修改属性不会触发回调。`disabled` 禁止切换；空数组不显示按钮。`expandText`、`collapseText` 自定义切换文案。

示例「添加物品 → 出行补给 → 购物车 → 试算」只列出已勾选商品及选用的优惠券。收起、展开或返回编辑不会修改购物车。

## 订单凭证 Block {#retail-receipt}

需要同时展示订单、支付状态、商品行和实付金额时，安装完整 Block：

```sh
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-receipt
```

`RetailReceiptBlock` 是可编辑 TSX，不从 npm 根入口导入。使用默认模板深度时将它放在页面根部。以下示例位于 `src/`，由调用方传入 [RetailReceipt 数据和权限](/blocks/retail-tools#retail-receipt)：

```tsx
import type { RetailReceiptIntent } from './components/blocks/retail-receipt'
import type { RetailReceipt } from './components/blocks/retail-receipt.types'
import { RetailReceiptBlock } from './components/blocks/retail-receipt'

export function ReceiptPage(props: {
  receipt: RetailReceipt | null
  onRequest: (intent: RetailReceiptIntent) => void
}) {
  return <RetailReceiptBlock receipt={props.receipt} onAction={props.onRequest} />
}
```

`loading`、`busy`、`disabled` 或缺少 `onAction` 时禁止操作。`error` 不清空已有数据。每个操作都需要对应 `grants` 显式为 `true`。`onAction({ receiptId, orderId, action })` 只提出 `refund`、`contact` 或 `download` 请求。应用需重新核对凭证、订单、权限并负责确认、执行和失败反馈。

「出行补给 → 查看历史凭证示例」与[示例订单](/components/order-card#retail-order-list)共用同一条本地记录。登记模拟售后后，订单会移入「售后中」，不会生成新订单、改变实付金额或发起退款。离开「出行补给」后重置。
