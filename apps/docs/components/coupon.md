# Coupon 优惠券

`VCoupon` 在微信小程序 `weapp-react` 中展示单张券。领取和选用只发送请求，不自行变更状态、校验门槛或扣减订单金额。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)加载全部安装的全局样式。单张券和优惠券列表独立使用均不需要 `varoReactHosts()`。只需单张券时运行 `varo add --target weapp-react coupon`，从 `src/components/ui/coupon` 导入。npm 示例：

```tsx
import { VCoupon } from '@varo-ui/react'
import { useState } from 'react'

export function Offer() {
  const [owned, setOwned] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  return (
    <VCoupon
      couponId="walk"
      title="轻装补给券"
      cents={200}
      status={owned ? 'owned' : 'available'}
      selected={selected === 'walk'}
      onClaim={() => setOwned(true)}
      onSelect={setSelected}
    />
  )
}
```

## 状态与事件

- `couponId` 为非空业务 ID，`title` 为券名。`cents` 必须是非负安全整数，单位为分；`symbol` 默认 `¥`。`description`、`validity`、`reason` 分别展示条件、有效期和原因。原因文字本身不限制操作。
- `status="available"` 只触发 `onClaim(couponId)`；`owned` 只触发 `onSelect(couponId)`。`selected` 仅对 `owned` 生效。已选、`used`、`expired` 只显示状态。缺少对应回调、`disabled` 或 `loading` 时不能操作。
- `labels` 可覆盖 `available`、`owned`、`selected`、`used`、`expired`、`loading` 文案。`id`、`className` 和 `style` 作用于根节点。
- 示例用本地状态演示。接入服务时，请在请求期间设置 `loading`，核对应答与当前券 ID，仅在服务确认后更新 `status` 或 `selected`。最终优惠与应付金额由业务端核定。

## 优惠券列表 Block {#retail-coupons}

需要多张券、资格与操作权限时，安装整个 Block，已包含 `VCoupon` 和依赖：

```sh
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-coupons
```

`RetailCoupons` 为项目内的可编辑源码，不从 npm 根入口导入。以下文件位于 `src/`：

```tsx
import { useState } from 'react'
import { RetailCoupons } from './components/blocks/retail-coupons'

export function CouponList() {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  return (
    <RetailCoupons
      selectedId={selectedId}
      onSelect={setSelectedId}
      items={[
        { id: 'walk', title: '轻装补给券', amount: 200, description: '满 10 元可用', validity: '本次试算', status: 'owned', eligible: true, canClaim: false, canSelect: true },
      ]}
    />
  )
}
```

`items` 使用 [RetailCoupon 数据契约](/blocks/retail-tools#retail-coupons)，`amount` 为整数分。每张券须有唯一 ID。`eligible` 和对应的 `canClaim`、`canSelect` 必须同时允许操作。`onClaim(id)` 和 `onSelect(id)` 分别请求领取和选用，`selectedId` 由应用控制，传 `null` 取消选择。列表 `loading`、`busy`、`disabled` 或单券 `busy`、`disabled` 会阻止操作，`error` 只显示错误，不清空列表。

示例「添加物品 → 出行补给 → 购物车」按勾选商品小计判断门槛。领券后需主动选用；可更换或取消，金额低于门槛时移除抵扣。试算不会下单或支付。
