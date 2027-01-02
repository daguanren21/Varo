# SubmitBar 结算栏

`VSubmitBar` 在微信小程序 `weapp-react` 中展示应用传入的合计，点击按钮时调用 `onSubmit`。组件不计算优惠、创建订单或发起支付。

按[微信 React 接入说明](/guide/installation#weapp-react)加载全局样式。结算栏单独使用不需要宿主插件。可编辑源码执行 `varo add --target weapp-react submit-bar checkbox`，分别从 `src/components/ui/submit-bar` 和 `src/components/ui/checkbox` 导入。npm 示例：

```tsx
import { VCheckbox, VSubmitBar } from '@varo-ui/react'
import { useState } from 'react'

export function CartTotal({ review }: { review: () => void }) {
  const [checked, setChecked] = useState(true)
  return (
    <VSubmitBar
      cents={checked ? 1299 : 0}
      disabled={!checked}
      buttonText="核对明细"
      tip="不含运费"
      onSubmit={review}
    >
      <VCheckbox checked={checked} onChange={setChecked}>全选</VCheckbox>
    </VSubmitBar>
  )
}
```

## 金额与提交

- `price` 传元，`cents` 传整数分，必须且只能提供一个。`symbol`、`digits`、`thousands` 采用 [VPrice](/components/price) 的格式规则。零元商品也可提交；请按已选商品而不是按合计是否为零设置 `disabled`。
- `label` 默认「合计」，传 `null` 可隐藏。`buttonText` 默认「提交订单」。`tip` 在上方显示提示，子节点放在金额之前。
- `disabled` 或 `loading` 阻止按钮触发 `onSubmit`，`loadingText` 设置加载文案。子节点独立响应，例如未选商品时仍可点击全选。`onSubmit` 接收小程序宿主事件；异步状态、重复请求保护和服务端校验由应用负责。

## 布局

默认随内容排版。`fixed` 固定到底部，页面应预留空间。`safeAreaInsetBottom` 追加底部安全区内边距，放在已经处理安全区的抽屉中无需重复开启。`id`、`className`、`style` 作用于根节点。

示例「添加物品 → 出行补给」将[商品导航](/components/goods-nav)与购物车联动，可调整数量、勾选商品并核对[试算明细](/components/price-breakdown)。
