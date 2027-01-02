# AddressCard 收货地址卡

`VAddressCard` 在微信小程序 `weapp-react` 中展示一条收货地址。应用决定是否允许选择或编辑。多地址选择用[收货地址列表](/components/address-list)，新增或修改地址用[地址编辑表单](/components/address-edit)。需要一起核对商品、运费和优惠时，直接安装[结算确认 Block](#retail-checkout)。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)启用动态渲染。地址卡放在页面根部时，内置宿主和默认深度 4 即可，无需插件。选择一种安装方式：

- **npm**：执行 `pnpm add @varo-ui/react`，在 `src/app.css` 中导入 `@varo-ui/react/style.css`。
- **可编辑源码**：执行 `pnpm dlx @varo-ui/cli add --target weapp-react address-card`，安装 CLI 列出的依赖。从 `src/components/ui/address-card` 导入组件。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要同时加载包样式。

以下 npm 示例使用虚构地址。点「选择收货地址」后，电话显示为 `****0042`。点「换柜」只切换柜号，点卡片主体则清除选择。

```tsx
import { VAddressCard } from '@varo-ui/react'
import { useState } from 'react'

export function AddressCardDemo() {
  const [chosen, setChosen] = useState(false)
  const [locker, setLocker] = useState('A')
  if (!chosen) {
    return <VAddressCard onSelect={() => setChosen(true)} />
  }
  return (
    <VAddressCard
      name="示例旅客"
      phone="000-000-0042"
      detail={`虚构驿站 ${locker} 柜`}
      isDefault
      selected
      actionText="清除选择"
      editText="换柜"
      onSelect={() => setChosen(false)}
      onEdit={() => setLocker(value => value === 'A' ? 'B' : 'A')}
    />
  )
}
```

## 展示与授权

`VAddressCardProps` 的字段均可选。直接传 `name`、`phone`、`detail`，不传地址对象。`isDefault` 标记默认地址，`selected` 标记当前选择。用 `placeholder`、`actionText`、`editText` 自定义空态、选择和编辑文案，`id`、`className`、`style` 用于外层容器。

- `maskPhone` 默认为 `true`。电话中有超过 4 位数字时，宿主节点只收到 `****` 加末 4 位数字；不超过 4 位数字时只显示 `****`。只有明确传 `maskPhone={false}` 才展示原文。**掩码只影响展示**，不修改原始数据，也不隐藏姓名或详细地址。应用应先确认用户有权查看相应信息。
- 不传 `onSelect()` 时主体只读；单独传 `onEdit()` 才提供编辑操作。两者不互相触发，也不把点击传给外层。组件不读通讯录、不申请微信授权，也不自行更新地址。
- `disabled` 或 `busy` 锁定两项操作。更换地址、撤销操作权限或进入锁定后，旧点击不会在恢复时补发。

## 结算确认 Block {#retail-checkout}

`RetailCheckout` 只提供可编辑源码，不从 `@varo-ui/react` 导入。以下命令已包含地址卡和零售工具：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-checkout
```

安装 CLI 列出的依赖，按上方源码方式加载全局样式。商品图和嵌套内容需要[宿主插件](/guide/installation#weapp-react-hosts)。在 `weapp-vite.config.ts` 中从 `./src/lib/varo-react-weapp-vite.ts` 导入 `varoReactHosts`，只注册一次 [`varoReactHosts({ maxDepth: 8 })`](/guide/installation#weapp-react-depth)。

将示例放在 `src/` 下。点地址卡选择虚构驿站，再点「核对金额」。只计算已勾选的两个随行杯：`1299 × 2 + 500 - 300 = 2798` 分。再次点地址卡会换柜并清除上次结果。

```tsx
import type { RetailAddressSummary } from './lib/retail'
import { useState } from 'react'
import { RetailCheckout } from './components/blocks/retail-checkout'
import { normalizeRetailProduct } from './lib/retail'

const cup = normalizeRetailProduct({ id: 'cup', name: '随行杯', price: 1299, stock: 3 })
const tea = normalizeRetailProduct({ id: 'tea', name: '茶包', price: 500, stock: 1 })
const items = [
  { product: cup, quantity: 2, selected: true },
  { product: tea, quantity: 1, selected: false },
]
const lockerA = { name: '示例旅客', phone: '000-000-0042', detail: '虚构驿站 A 柜' }
const lockerB = { ...lockerA, detail: '虚构驿站 B 柜' }

export function RetailCheckoutDemo() {
  const [address, setAddress] = useState<RetailAddressSummary | null>(null)
  const [estimate, setEstimate] = useState('')
  function chooseAddress() {
    setAddress(current => current === lockerA ? lockerB : lockerA)
    setEstimate('')
  }
  return (
    <RetailCheckout
      items={items}
      address={address}
      onAddress={chooseAddress}
      subtotal={2598}
      shipping={500}
      discount={300}
      buttonText="核对金额"
      tip={estimate}
      onSubmit={({ quantity, total }) => setEstimate(`本地试算：${quantity} 件，${total} 分`)}
    />
  )
}
```

### 提交条件与金额

从 `src/components/blocks/retail-checkout` 导入 `RetailCheckout`、`RetailCheckoutProps` 和 `RetailCheckoutRequest`。`RetailCartLine` 和 `RetailAddressSummary` 来自 `src/lib/retail`。

1. 必传 `items: readonly RetailCartLine[]`，可直接传入[购物车](/components/cart-item#retail-cart)的商品行。所有 `product.id` 都必须非空白且唯一，否则抛错。只有 `selected` 为真的行会展示并计入结算。
2. `address` 可省略或传 `null`。提交前必须提供 `{ name, phone, detail, isDefault? }`，前三项均不能是空白字符串。Block 不猜测电话格式。至少选中一行；每行的 `quantity` 须为正安全整数，且不超过非负安全整数 `product.stock`。
3. 金额均为非负安全整数分。商品小计是已选行 `product.price × quantity` 之和。可传 `subtotal` 核对折扣前、不含运费的商品小计，不能用它覆盖计算结果。`shipping` 和 `discount` 默认均为 `0`。`total = subtotal + shipping - discount`，允许应付为 `0`。
4. 地址不完整、未选商品、已选行数量或库存无效、金额非法、件数或金额溢出、小计不符或抵扣超过小计加运费时，均阻止提交，不会抛错。

### 操作与数据边界

- 所有回调均可选。按权限提供 `onAddress()`、`onCoupon()`、`onInvoice()` 和 `onView(productId)`。应用处理变更并回传新值。`couponCount`、`discountLabel`、`invoice` 分别展示优惠券数量、抵扣说明和发票文案；`title`、`tip`、`buttonText` 自定义标题、提示与按钮文字。
- `disabled`、`loading` 或 `submitting` 锁定所有操作。`error` 阻止提交，但未锁定时仍可修改选择；只有出错且提供 `onRetry()` 时才能主动重试。地址（即便电话尾号相同）、商品、报价、发票或锁定状态变化后，旧点击不再提交。
- 提供 `onSubmit(request)` 才能提交。`RetailCheckoutRequest` 快照包含 `{ address, items, quantity, subtotal, shipping, discount, total, invoice? }`。`quantity` 是总件数。`items` 只含已选行，商品和 `tags` 数组也已复制。**`address` 是含原始电话的地址副本**，不要将请求写入日志或直接展示。
- 应用负责授权和异步请求。请求开始时设置 `submitting` 防止重复点击，结束后复位，失败时传 `error`。服务端仍须防止重复下单、校验权限和库存，并按最新价格、运费和优惠资格重新计算应付金额，不能信任客户端试算。

示例「添加物品 → 出行补给 → 购物车 → 试算 → 核对配送」只使用本地数据。Block 不保存地址、不请求网络、不下单或付款。
