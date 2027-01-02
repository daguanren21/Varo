# MemberCard 会员卡片

`VMemberCard` 在微信小程序 `weapp-react` 中展示会员资料和自定义指标。应用提供会员身份和数值，处理设置与指标点击。需要订单、地址、优惠券和售后入口时，直接安装[会员中心 Block](#retail-profile)。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)启用动态渲染。卡片和会员中心 Block 放在页面根部时都适用默认模板深度 4，无需宿主插件。选择一种安装方式：

- **npm**：执行 `pnpm add @varo-ui/react`，在 `src/app.css` 中导入 `@varo-ui/react/style.css`。
- **可编辑源码**：执行 `pnpm dlx @varo-ui/cli add --target weapp-react member-card`，安装 CLI 列出的依赖。从 `src/components/ui/member-card` 导入卡片。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要同时加载包样式。

以下 npm 示例中，点「设置」或数值为 `0` 的「优惠券」，卡片说明会显示所选入口。示例只更新本地状态。

```tsx
import type { MemberCardMetric } from '@varo-ui/react'
import { VMemberCard } from '@varo-ui/react'
import { useState } from 'react'

const metrics: readonly MemberCardMetric[] = [
  { id: 'points', label: '积分', value: 120 },
  { id: 'coupons', label: '优惠券', value: 0 },
]

export function MemberCardDemo() {
  const [note, setNote] = useState('点选入口')
  return (
    <VMemberCard
      memberId="demo"
      name="小林"
      level="银卡"
      description={note}
      metrics={metrics}
      onSettings={() => setNote('本地预览：设置')}
      onMetric={id => setNote(`本地预览：${id}`)}
    />
  )
}
```

## 字段与操作

- `VMemberCardProps` 必传非空白字符串 `memberId` 和 `name`。`level`、`avatar`、`description` 分别设置等级、头像地址和说明。未提供头像时显示姓名首字。`id`、`className`、`style` 作用于外层容器。
- `metrics` 接受只读 `MemberCardMetric[]`。每项的 `id` 和 `label` 都不能是空白字符串，且各自唯一。`value` 可以是展示字符串或非负安全整数，保留 `0`。身份或指标无效时抛错。
- `onSettings()` 处理设置按钮，`settingsText` 默认「设置」。不传回调时隐藏按钮。`onMetric(id)` 接收指标 ID，不传回调时只展示数值和标签。
- `settingsDisabled` 只禁用设置，单项 `disabled` 只禁用该指标。卡片的 `busy` 或 `disabled` 锁定全部操作。更换会员、更新指标或更改权限与锁定状态后，对应的旧点击不会补发。

## 会员中心 Block {#retail-profile}

`RetailProfile` 只提供可编辑源码，不从 `@varo-ui/react` 导入。以下命令已包含会员卡片和零售工具；安装 CLI 列出的依赖并按上方源码方式加载全局样式。

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-profile
```

把示例放在 `src/` 下。「全部订单」显示 `3`，点「已完成」会显示 `completed`。优惠券数量为 `0` 仍可点击，「售后与帮助」则未获授权。

```tsx
import type { RetailProfileAction } from './components/blocks/retail-profile'
import { useState } from 'react'
import { RetailProfile } from './components/blocks/retail-profile'

const orderCounts = { 'pending-receipt': 1, 'completed': 2 }

export function RetailProfileDemo() {
  const [action, setAction] = useState<RetailProfileAction>()
  return (
    <RetailProfile
      memberId="demo"
      name="小林"
      level="银卡"
      points={120}
      addressCount={1}
      couponCount={0}
      orderCounts={orderCounts}
      description={action ? `本地预览：${action}` : '点选入口'}
      canOpen={next => next !== 'service'}
      onAction={setAction}
    />
  )
}
```

从 `src/components/blocks/retail-profile` 导入 `RetailProfile`、`RetailProfileProps` 和 `RetailProfileAction`。会员字段 `memberId`、`name`、`level`、`avatar`、`description` 与卡片相同。

| 入口                                   | `RetailProfileAction`                                                               | 数值来源                                |
| -------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------- |
| 设置                                   | `settings`                                                                          | 无                                      |
| 会员积分、收货地址、优惠券             | `points`、`addresses`、`coupons`                                                    | `points`、`addressCount`、`couponCount` |
| 全部订单                               | `orders`                                                                            | 五种订单状态的数量之和                  |
| 待付款、待发货、待收货、已完成、售后中 | `pending-payment`、`pending-delivery`、`pending-receipt`、`completed`、`after-sale` | `orderCounts` 中的对应状态              |
| 售后与帮助                             | `service`                                                                           | 无                                      |

- `orderCounts` 类型为 `Readonly<Partial<Record<RetailOrderSummary['status'], number>>>`，`RetailOrderSummary` 来自 `src/lib/retail`。未提供的积分和各项计数默认为 `0`。积分、计数及订单总数都必须是非负安全整数；数值无效、总数溢出或状态键未知时抛错。
- `onAction(action)` 只通知应用所选入口，不自动跳转。没有回调时不能打开入口；提供 `canOpen(action)` 后还须明确返回 `true`。数量不决定权限。
- `busyAction` 只锁定对应入口。`error` 保留已授权入口，出错时提供 `onRetry()` 才能手动重试。`loading` 或 `disabled` 锁定全部操作，包括重试。

在「添加物品 → 出行补给 → 会员中心」点「设置」打开[资料卡片](/blocks/profile-edit#profile-card-react)，再点「编辑资料」进入[编辑表单](/blocks/profile-edit#profile-edit-react)。这两个 Block 需[另行安装](/guide/installation#weapp-react-profile)。取消或保存都会返回资料卡片，只有保存会更新示例资料。

会员中心还可查看积分和优惠券，按状态打开[示例订单](/components/order-card#retail-order-list)。进入「收货地址」，在[地址列表](/components/address-list)中选择首选地址，或用[编辑表单](/components/address-edit)新增、修改配送地址。示例配送费为 3 元，自提点固定。只有新增的地址可在确认后删除。

关闭抽屉后，首选地址仍会在[核对配送](/components/address-card#retail-checkout)时预选；临时换址不会覆盖首选项。退出「出行补给」后重置。示例只使用内存数据。实际接入时，应用负责提供当前会员的数据、处理跳转并校验访问权限。
