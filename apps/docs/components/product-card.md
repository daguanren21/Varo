# ProductCard 商品卡片

`VProductCard` 只支持微信小程序 `weapp-react`。它展示单件商品，列表、库存和购物车状态由应用提供。通用内容容器仍用 [Card](/components/card)。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)加载全局样式。使用图片时需要[原生宿主插件](/guide/installation#weapp-react-hosts)。安装可编辑源码时执行 `varo add --target weapp-react product-card`，从 `src/components/ui/product-card` 导入。下例使用 npm：

```tsx
import { VButton, VPrice, VProductCard } from '@varo-ui/react'

export function DayPack({ view, add }: { view: () => void, add: () => void }) {
  return (
    <VProductCard
      title="轻量双肩包"
      description="12 L，带防雨罩"
      price="129.90"
      priceTag={<VPrice price="159.00" size="sm" line />}
      onClick={view}
      extra={<VButton size="sm" onClick={add}>加购</VButton>}
    />
  )
}
```

- `title` 必填。`src` 为商品图片地址，省略时不占图片位置。点击图片、标题、`tag` 或 `description` 会触发 `onClick`。价格和 `extra` 操作区不触发该回调。
- `price` 为元，`cents` 为整数分。两者不传时隐藏金额，传 `0` 仍展示。`symbol`、`digits` 和 `thousands` 沿用 [VPrice](/components/price) 的规则。
- `tag`、`description`、`priceTag` 和 `extra` 接受 React 节点。`id`、`className`、`style` 作用于根节点。

## 商品列表 Block {#product-list}

需要可独立复用的商品行、库存、加购和空状态时，直接安装整个 Block，命令会一并安装卡片和依赖：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/product-list
```

使用源码项目的 `src/lib/varo-react-weapp-vite.ts` 入口，将已有插件配置为 [`varoReactHosts({ maxDepth: 8 })`](/guide/installation#weapp-react-depth)，加载全部安装的 CSS。列表是项目内的源码，不从 `@varo-ui/react` 导入。以下文件位于 `src/`：

```tsx
import { useState } from 'react'
import { ProductList } from './components/blocks/product-list'

export function Supplies() {
  const [stock, setStock] = useState(2)
  return (
    <ProductList
      items={[{ id: 'pack', name: '轻量双肩包', price: 12990, inventory: stock }]}
      onAddToCart={() => setStock(n => Math.max(0, n - 1))}
    />
  )
}
```

- `items` 使用 `product-list.types.ts` 中的 `ProductListItemData`。`id` 必须非空且唯一，`price` **固定为整数分**，`currency` 默认为 `¥`。`inventory` 不传时不限制加购；小于等于零时允许查看，但不能加购。
- `onSelect` 和 `onAddToCart` 接收 `{ item, index }`，`index` 为当前数组中的位置。不传 `onAddToCart` 时隐藏按钮。将 `loadingId` 设为操作中的商品 ID 可同时锁定该行的查看和加购。价格、库存和下单资格由业务端核验。
- `title`、`description` 和 `action` 定制表头，`emptyText` 和 `emptyAction` 定制空状态。独立使用 `product-list-item.tsx` 中的 `ProductListItem` 时，两个回调直接接收 `item`，可通过 `viewDisabled`、`cartDisabled` 分别限制操作，或用 `loading` 锁定两者。
- `cartDisabled({ item, index })` 返回 `true` 时只禁用该行加购，不改变 `inventory`。例如已加购数量达到上限时，仍应展示实际库存。
- `renderAction({ item, index })` 在加购按钮前渲染独立操作，例如[收藏按钮](/components/favorite)。单独使用 `ProductListItem` 时传 `extra`。扩展操作由调用方独立控制可用性，不会因为商品售罄而自动禁用。

## 零售分类 Block {#retail-category}

只需要分类多选和商品行时安装 `RetailCategory`。如果还要搜索和购物车入口，直接安装[零售首页](#retail-home)，它已包含分类和商品列表。

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-category
```

两个 Block 都只提供可编辑源码，不从 `@varo-ui/react` 导入。安装 CLI 列出的依赖，按[微信 React 接入说明](/guide/installation#weapp-react)启用动态渲染并加载全部安装的全局样式。在 `weapp-vite.config.ts` 中从 `./src/lib/varo-react-weapp-vite.ts` 导入 `varoReactHosts`，只注册一次 [`varoReactHosts({ maxDepth: 8 })`](/guide/installation#weapp-react-depth)。

把示例放在 `src/retail-category-demo.tsx`。只选「帽子」时结果为 0，再勾选「背包」显示 1 件，清空分类恢复 2 件。点售罄的随行杯仍可查看商品 ID。

```tsx
import type { RetailCategoryOption } from './components/blocks/retail-category'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { RetailCategory } from './components/blocks/retail-category'
import { normalizeRetailProduct } from './lib/retail'

const categories: readonly RetailCategoryOption[] = [
  { id: 'bags', label: '背包' },
  { id: 'cups', label: '水杯' },
  { id: 'hats', label: '帽子' },
]
const products = [
  normalizeRetailProduct({ id: 'pack', category: 'bags', name: '轻量背包', price: 12990, stock: 3 }),
  normalizeRetailProduct({ id: 'cup', category: 'cups', name: '随行杯', price: 1299, stock: 0 }),
]

export function RetailCategoryDemo() {
  const [activeIds, setActiveIds] = useState<string[]>([])
  const [title, setTitle] = useState('出行补给')
  return (
    <RetailCategory
      title={title}
      products={products}
      categories={categories}
      activeIds={activeIds}
      onActiveIdsChange={setActiveIds}
      renderToolbar={count => <Text>{`共 ${count} 件`}</Text>}
      emptyText="所选分类暂无商品"
      onView={id => setTitle(`商品 ID：${id}`)}
    />
  )
}
```

从 `src/components/blocks/retail-category` 导入 `RetailCategory`、`RetailCategoryProps` 和 `RetailCategoryOption`。以下约定也适用于零售首页：

- `products` 必传，类型为 `readonly RetailProduct[]`，来自 `src/lib/retail`。商品 `id` 唯一，`id` 和 `name` 不能为空白。`price`（整数分）和 `stock` 须为非负安全整数。无效数据会抛错。
- `categories` 中每项为 `{ id, label, disabled? }`。分类 ID 必须唯一，ID 和标签不能为空白。`activeIds` 是受控的分类 ID 数组，省略或传 `[]` 表示全部；重复或未知的选中 ID 会抛错。商品的 `category` 匹配任一选中 ID 即可显示。零匹配时显示 `emptyText` 和 `emptyAction`，不会退回全部商品。
- 勾选分类会请求 `onActiveIdsChange(next)`，应用回传新值后才更新结果。禁用项不能切换。有选中项且提供回调时，清空按钮请求 `[]`。`renderToolbar(visibleCount)` 接收筛选后的商品数；`renderAction(id)` 可插入由应用控制的[收藏按钮](/components/favorite)等独立操作。
- 查看和加购分别需要 `onView(id)` 和 `onAddToCart(id)`。若传入 `canView(id)` 或 `canAddToCart(id)`，对应判断必须返回 `true`。库存为零只阻止加购。`busyId` 只锁定该商品的查看和加购。
- `error` 阻止加购，仍可查看商品，提供 `onRetry()` 才能手动重试。`disabled` 或 `loading` 锁定全部内置操作，包括重试。应用负责核验权限、库存和价格并更新购物车。

## 零售首页 Block {#retail-home}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-home
```

按[零售分类](#retail-category)的源码方式加载样式并配置 `varoReactHosts({ maxDepth: 8 })`。从 `src/components/blocks/retail-home` 导入 `RetailHome` 和 `RetailHomeProps`，无需另装分类或商品列表。

在 `src/retail-home-demo.tsx` 中试用：搜索「背包」后选择「水杯」，结果为 0。清空输入只撤销搜索，「重置筛选」同时清空搜索和分类。每种商品限加一件，点购物车可查看已加购的商品名。

```tsx
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { RetailHome } from './components/blocks/retail-home'
import { VButton } from './components/ui/button'
import { normalizeRetailProduct } from './lib/retail'

const categories = [{ id: 'bags', label: '背包' }, { id: 'cups', label: '水杯' }]
const products = [
  normalizeRetailProduct({ id: 'pack', category: 'bags', name: '轻量背包', price: 12990, stock: 3 }),
  normalizeRetailProduct({ id: 'cup', category: 'cups', name: '随行杯', price: 1299, stock: 2 }),
]

export function RetailHomeDemo() {
  const [keyword, setKeyword] = useState('')
  const [query, setQuery] = useState('')
  const [activeIds, setActiveIds] = useState<string[]>([])
  const [cart, setCart] = useState<string[]>([])
  const [showCart, setShowCart] = useState(false)

  function edit(next: string) {
    setKeyword(next)
    if (next === '') { setQuery('') }
  }
  function reset() {
    edit('')
    setActiveIds([])
  }

  return (
    <>
      <RetailHome
        title="出行补给"
        placeholder="搜索商品名"
        keyword={keyword}
        onKeywordChange={edit}
        onSearch={setQuery}
        products={query ? products.filter(item => item.name.includes(query)) : products}
        categories={categories}
        activeIds={activeIds}
        onActiveIdsChange={setActiveIds}
        renderToolbar={count => <Text>{`共 ${count} 件`}</Text>}
        emptyAction={<VButton onClick={reset}>重置筛选</VButton>}
        cartCount={cart.length}
        onCart={() => setShowCart(open => !open)}
        canAddToCart={id => !cart.includes(id)}
        onAddToCart={id => setCart(ids => ids.includes(id) ? ids : [...ids, id])}
      />
      {showCart && (
        <Text>{products.filter(item => cart.includes(item.id)).map(item => item.name).join('、') || '购物车为空'}</Text>
      )}
    </>
  )
}
```

- 传入 `onSearch(query)` 才显示 [VSearchbar](/components/searchbar#weapp-react)。搜索栏在点击搜索按钮或键盘确认时调用 `onSearch`，传入已接受且去除首尾空白的值。受控时同时传 `keyword` 和 `onKeywordChange`，后者收到原样草稿，清空时为 `''`。省略 `keyword` 则由搜索栏维护草稿。
- 用 `onSearchFocus()` 在聚焦时打开面板，通过 `searchPanel` 传入 React 节点，例如另行安装的 [VSearchSuggestions](/components/search-suggestions)。仅提供 `onSearch` 且未被 `loading` 或 `disabled` 锁定时才渲染面板。应用在 `onSelect` 中回填 `keyword` 并提交，在 `onClose` 中隐藏面板。
- 应用决定如何匹配商品、何时撤销已提交的搜索。Block 只对传入的 `products` 做分类筛选，不自动搜索或截取前几件。`title` 设置标题，`banner` 和 `bannerAlt` 提供横幅地址和替代文本。
- `onCart()` 处理购物车入口。`cartCount` 默认为 `0`，必须是非负安全整数，否则抛错；超过 99 显示 `99+`。

在「添加物品 → 出行补给」聚焦搜索框或输入关键词，按名称、标签或描述预览候选商品。候选来自符合当前[筛选条件](/blocks/retail-tools#retail-filters)的原始商品目录，不受上次搜索结果限制。提交或点选前，列表保持不变；关闭面板不提交，清空输入则撤销已应用的搜索。

输入为空时显示最近提交的最多 3 个关键词。点选候选词或历史词会回填并提交。删除单条或清空历史不影响分类和购物车。切换到其他标签页会丢弃历史。首页和筛选抽屉共用已应用的分类，商品详情、收藏和购物车均使用本地数据。
