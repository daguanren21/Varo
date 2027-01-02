# Favorite 收藏按钮

`VFavorite` 是微信小程序 `weapp-react` 的收藏开关。按钮只请求修改收藏状态，不加购、不导航、不写入本地存储。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)加载安装的全局样式。单独使用按钮不需要编译扩展。可编辑源码执行 `varo add --target weapp-react favorite`，从 `src/components/ui/favorite` 导入。npm 示例：

```tsx
import { VFavorite } from '@varo-ui/react'
import { useState } from 'react'

export function SaveProduct() {
  const [saved, setSaved] = useState(false)
  return <VFavorite checked={saved} onChange={setSaved} />
}
```

- `checked` 受控，传入 `false` 也生效。点按触发 `onChange(next)`，界面等待父组件更新。省略 `checked` 时由 `defaultChecked` 初始化本地状态，默认未收藏。列表中用稳定商品 ID 作为 React `key`。
- `FavoriteInstance` 的 `ref.current?.toggle(checked?)` 与点按共用[切换前确认](/components/switch#change-guard)。省略参数请求反转。`beforeChange(next, current)` 支持 `boolean` 或 `Promise<boolean>`；拒绝或报错时调用 `onReject(next, error?)`。
- `disabled`、`readOnly`、`loading` 阻止变更并使待确认的结果失效。若要锁定保存过程，请在 `onChange` 中设置 `loading`，不要在 `beforeChange` 内设置。点图标或文字不会同时触发外层的商品查看操作。
- `text`、`checkedText`、`loadingText` 分别设置未收藏、已收藏和处理中时的文案。`id`、`className`、`style` 作用于按钮。

## 收藏夹 Block {#retail-wishlist}

安装完整列表会同时安装 [ProductList 商品行](/components/product-card#product-list)、图片、价格和收藏按钮：

```sh
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-wishlist
```

在 `weapp-vite` 中使用本地 `src/lib/varo-react-weapp-vite.ts` 注册 [varoReactHosts({ maxDepth: 8 })](/guide/installation#weapp-react-depth)。`RetailWishlist` 是可编辑源码，不从 npm 根入口导入。以下示例位于 `src/`：

```tsx
import type { RetailWishlistEntry } from './components/blocks/retail-wishlist.types'
import { useState } from 'react'
import { RetailWishlist } from './components/blocks/retail-wishlist'

export function SavedProducts(props: {
  initial: readonly RetailWishlistEntry[]
  openProduct: (id: string) => void
  addToCart: (id: string) => void
}) {
  const [items, setItems] = useState(props.initial)
  return (
    <RetailWishlist
      items={items}
      onView={props.openProduct}
      onAddToCart={props.addToCart}
      onRemove={id => setItems(list => list.filter(entry => entry.product.id !== id))}
    />
  )
}
```

- `items` 是唯一的成员来源，使用 [RetailWishlistEntry](/blocks/retail-tools#retail-wishlist)。商品 ID 必须非空且唯一，`price` 单位为整数分。`title` 定制表头，传 `null` 可隐藏；`emptyAction` 定制空态操作。
- 查看、移出和加购分别要求 `canView`、`canRemove`、`canAddToCart` 显式为 `true` 且提供对应回调。三者只回传商品 ID。加购还要求 `stock > 0`；禁用加购不改变显示的真实库存。用 `reason` 解释限购等业务限制。
- `loading`、`busy`、`disabled` 锁定列表操作，单项 `busy`、`disabled` 只影响该商品。`error` 保留列表。应用应复核权限、购物车数量与库存，确认后再更新数据。

在「添加物品 → 出行补给」从列表或详情收藏，打开收藏夹查看、移除或加购。移除收藏不会移除购物车商品。切换物品库选项卡会保留收藏，离开「添加物品」后清空。
