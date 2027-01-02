# CartItem 购物车商品行

`VCartItem` 是微信小程序 `weapp-react` 的受控商品行。父组件保存勾选状态和数量，商品行显示单价、行金额和库存提示。需要全选和结算时，直接安装[购物车 Block](#retail-cart)。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)启用动态渲染。带图的单行放在页面根部时，在 `weapp-vite.config.ts` 中注册一次[宿主插件](/guide/installation#weapp-react-hosts) `varoReactHosts()`，默认深度 4 即可。选择一种安装方式：

- **npm**：执行 `pnpm add @varo-ui/react`，在 `src/app.css` 中导入 `@varo-ui/react/style.css`。从 `@varo-ui/react/weapp-vite` 导入插件。
- **可编辑源码**：执行 `pnpm dlx @varo-ui/cli add --target weapp-react cart-item`，安装 CLI 列出的依赖。从 `src/components/ui/cart-item` 导入组件，从 `./src/lib/varo-react-weapp-vite.ts` 导入插件。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入全部已安装的 `./styles/varo-*.css`，不要同时加载包样式。

以下 npm 示例中，勾选框和数量都由页面控制。单价为 1299 分，数量从 2 改为 3 时，行金额从 ¥25.98 变为 ¥38.97。

```tsx
import { VCartItem } from '@varo-ui/react'
import { useState } from 'react'

export function CartItemDemo() {
  const [selected, setSelected] = useState(true)
  const [quantity, setQuantity] = useState(2)
  return (
    <VCartItem
      productId="cup"
      title="随行杯"
      cents={1299}
      stock={3}
      selected={selected}
      onSelect={setSelected}
      quantity={quantity}
      onQuantityChange={setQuantity}
    />
  )
}
```

## 商品行与库存

`VCartItemProps` 必传 `productId`、`title`、`cents`、`stock`、`quantity` 和 `selected`。`src`、`description` 分别提供商品图和说明。`id`、`className`、`style` 用于外层容器。

- `productId` 不能是空白字符串。单价 `cents`（分）和库存 `stock` 必须是非负安全整数，`quantity` 必须是正安全整数。参数不符合这些约束或行金额 `cents × quantity` 超出安全整数范围时抛错。
- `quantity <= stock` 时商品可选。[VInputNumber](/components/input-number) 将输入值限制在 1 至 `stock`，并四舍五入到整数。行金额不能超出安全整数范围，因此数量上限可能低于库存。`onSelect(selected)` 和 `onQuantityChange(quantity)` 只请求变更，父组件回传新值后才生效。缺少哪个回调，就禁用对应操作。
- 库存降到 `0` 时显示「已售罄」；仍有库存但数量超出库存时显示「库存不足」。两种情况都保留原行和数量，隐藏数量输入框，允许取消勾选但不能新勾选。库存不足时点「改为 N 件」会请求 `onQuantityChange(stock)`，不会自动减量。
- `onView()` 响应商品图或标题区域的点击；省略时仅展示。省略 `onRemove()` 时隐藏移除按钮。行内各操作互不触发，点击不会冒泡到外层。`disabled` 或 `busy` 锁定全部操作，解锁或更换 `productId` 后不会补发之前的点击或编辑。

## 购物车 Block {#retail-cart}

`RetailCart` 只提供可编辑源码，不从 `@varo-ui/react` 导入。以下命令已包含商品行和零售工具：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-cart
```

安装 CLI 列出的依赖，按上方源码方式加载全局样式。将 `./src/lib/varo-react-weapp-vite.ts` 的插件配置为 [`varoReactHosts({ maxDepth: 8 })`](/guide/installation#weapp-react-depth)，不要重复注册。

将下面的示例放在 `src/` 下。茶包选了 2 件，但只剩 1 件。先取消勾选茶包，点「试算」得到 1299 分；也可以直接修正为 1 件，连同随行杯一起试算得到 1799 分。

```tsx
import { useState } from 'react'
import { RetailCart } from './components/blocks/retail-cart'
import { normalizeRetailProduct } from './lib/retail'

const cup = normalizeRetailProduct({ id: 'cup', name: '随行杯', price: 1299, stock: 3 })
const tea = normalizeRetailProduct({ id: 'tea', name: '茶包', price: 500, stock: 1 })
const initialItems = [
  { product: cup, quantity: 1, selected: true },
  { product: tea, quantity: 2, selected: true },
]

export function RetailCartDemo() {
  const [items, setItems] = useState(initialItems)
  const [estimate, setEstimate] = useState('')
  function select(ids: string[], selected: boolean) {
    setItems(lines => lines.map(line =>
      ids.includes(line.product.id) ? { ...line, selected } : line))
  }
  return (
    <RetailCart
      items={items}
      onSelect={({ productId, selected }) => select([productId], selected)}
      onSelectAll={({ productIds, selected }) => select(productIds, selected)}
      onQuantityChange={({ productId, quantity }) => setItems(lines => lines.map(line =>
        line.product.id === productId ? { ...line, quantity } : line))}
      buttonText="试算"
      tip={estimate}
      onCheckout={({ quantity, total }) => setEstimate(`上次试算：${quantity} 件，${total} 分`)}
    />
  )
}
```

### 受控列表与事件

- 从 `src/components/blocks/retail-cart` 导入 `RetailCart`、`RetailCartProps` 和 `RetailCartCheckout`。必传 `items: readonly RetailCartLine[]`。`src/lib/retail` 的 `RetailCartLine` 为 `{ product: RetailProduct, quantity: number, selected: boolean }`。用 `normalizeRetailProduct` 补全商品字段。`product.id` 必须唯一且非空白，`product.price` 为整数分；重复 ID 或违反上方商品行的数值约束会抛错。
- 所有回调可选。`onSelect({ productId, selected })` 和 `onQuantityChange({ productId, quantity })` 请求修改一行。`onSelectAll({ productIds, selected })` 按显示顺序提供**所有可选商品**的 ID，而非仅传状态变化的行。全选和全不选都不改变库存不足或已售罄的行。
- `onView(productId)`、`onRemove(productId)` 分别请求查看和移除商品。空购物车可用 `onContinue()` 请求继续选购。空列表仍显示全选、合计和结算按钮。`buttonText`、`tip` 和 `children` 分别提供按钮文字、提示和自定义内容。
- `disabled`、`loading` 或 `busy` 锁定内置操作，包括查看和继续选购。`error` 显示错误并只阻止结算，仍可编辑商品。应用自行控制 `children` 中的操作。

### 金额与结算

1. 只统计**已勾选且库存足够**的行。`quantity` 是总件数，不是行数；`subtotal` 是这些行的 `product.price × quantity` 之和。已勾选的失效行不计入小计，但会阻止结算，需先修正数量、取消勾选或移除。
2. 传抵扣额 `discount`（默认 `0`），不传合计。金额均为非负安全整数分。传入非法抵扣额、已选小计或购物车总件数溢出时抛错。组件会限制可能溢出的加量和勾选，不影响安全的分批结算。`discount > subtotal` 时显示警告并禁止结算；两者相等时 `total` 为 `0`，仍可结算。
3. 至少勾选一行可选商品、没有已勾选的失效行、抵扣有效且没有锁定或错误时，提供 `onCheckout` 才能结算。回调收到 `RetailCartCheckout` 快照 `{ items, quantity, subtotal, discount, total }`，其中 `total = subtotal - discount`。`items` 只包含勾选的商品行，商品对象和 `tags` 数组也已复制。

示例「添加物品 → 出行补给 → 购物车」只操作本地数据。Block 不修改传入的列表、不请求网络、不下单或付款。实际下单前由应用重新核对库存、价格和优惠资格。
