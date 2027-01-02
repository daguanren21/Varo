# GoodsNav 商品导航

`VGoodsNav` 将购物车等快捷入口与加购等商品操作分开。仅支持微信小程序 `weapp-react`，不负责页面跳转、库存扣减或支付。

按[微信 React 接入说明](/guide/installation#weapp-react)加载全局样式。可编辑源码用 `varo add --target weapp-react goods-nav`，从 `src/components/ui/goods-nav` 导入。单独使用不需要宿主插件。npm 示例：

```tsx
import { VGoodsNav } from '@varo-ui/react'
import { useState } from 'react'

export function ProductActions({ openCart }: { openCart: () => void }) {
  const [count, setCount] = useState(0)
  return (
    <VGoodsNav
      fill
      options={[{ id: 'cart', text: '购物车', icon: 'cart', badge: count }]}
      actions={[
        { id: 'add', text: '加入购物车', disabled: count >= 2, variant: 'outline' },
        { id: 'review', text: '查看清单', disabled: !count },
      ]}
      onSelect={openCart}
      onAction={({ item }) => {
        if (item.id === 'add') { setCount(n => Math.min(n + 1, 2)) }
        else { openCart() }
      }}
    />
  )
}
```

## 入口与操作

- `options` 通过 `onSelect` 回传 `{ item, index }`。`icon` 使用 [VIcon](/components/icon) 名称。`badge` 为数字 `0` 时默认隐藏，`showZero` 可显示零，`dot` 显示圆点。
- `actions` 通过 `onAction` 回传 `{ item, index }`。用 `tone`、`variant` 调整按钮外观，`loading`、`loadingText` 表示处理中。`fill` 让操作按钮相邻拼接。
- 每项需要 `text` 和稳定的 `id`（字符串或数字）。组内重复的 `id` 会抛错，数字 `1` 与字符串 `'1'` 是不同的 ID。`index` 从对应数组的 0 开始。两组都为空时不渲染。
- 可禁用单项或给整栏传 `disabled`。禁用或加载中的按钮不触发回调。

## 布局

默认随内容排版。`fixed` 固定到视口底部，页面需预留空间，避免遮挡内容或与底部导航重叠。`safeAreaInsetBottom` 追加安全区内边距。`className`、`style`、`id` 作用于根节点。

在示例「添加物品 → 出行补给」中点击商品图片，体验从详情进入购物车，再用[结算栏](/components/submit-bar)核对已选商品。
