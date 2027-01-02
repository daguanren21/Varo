# ProductGallery 商品图集

`VProductGallery` 仅支持微信小程序 `weapp-react`。商品主图与全屏预览共用同一个索引：在预览中翻到第二张，关闭后主图也显示第二张。需要价格、库存和加购操作时，直接安装[商品详情 Block](#retail-product-detail)。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)启用动态渲染。图集放在页面根部时，在 `weapp-vite.config.ts` 中注册一次[宿主插件](/guide/installation#weapp-react-hosts) `varoReactHosts()`。选择一种安装方式：

- **npm**：执行 `pnpm add @varo-ui/react`，在 `src/app.css` 中导入 `@varo-ui/react/style.css`。从 `@varo-ui/react` 导入图集，从 `@varo-ui/react/weapp-vite` 导入插件。
- **可编辑源码**：执行 `pnpm dlx @varo-ui/cli add --target weapp-react product-gallery`，安装 CLI 列出的依赖。从 `src/components/ui/product-gallery` 导入图集，从 `./src/lib/varo-react-weapp-vite.ts` 导入插件。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入全部已安装的 `./styles/varo-*.css`，不要同时加载包样式。

以下 npm 示例使用项目内的两张图片。将路径换成自己的本地资源：

```tsx
import { VProductGallery } from '@varo-ui/react'
import { useState } from 'react'

const images = [
  { id: 'front', src: '/assets/pack-front.jpg', alt: '双肩包正面' },
  { id: 'inside', src: '/assets/pack-inside.jpg', alt: '双肩包内部', caption: '带独立水壶袋' },
]

export function ProductGalleryDemo() {
  const [current, setCurrent] = useState(0)
  return <VProductGallery images={images} current={current} onChange={setCurrent} />
}
```

- `images` 必传，类型为 `readonly ProductGalleryImage[]`。每项为 `{ id: string, src: string, alt?: string, caption?: string }`。`id` 和 `src` 不能是空白字符串，`id` 必须稳定且唯一。空数组不渲染图集。
- 索引从 0 开始。传 `current` 时由父组件控制，超出范围时只显示最近的有效项。不传时从 `defaultCurrent`（默认 `0`）开始。增删或重排图片导致 ID 序列改变时关闭预览，非受控索引重置为 `defaultCurrent`。
- `onChange(index: number, source: SwiperChangeSource)` 报告主图或预览中的切换请求。滑动来源为 `touch`，预览翻页按钮为 `api`。受控时由父组件更新 `current`。直接修改属性、重置或索引收敛不会触发回调。
- `height` 为主图高度，数字按 px 计，默认 `300`，也可传 CSS 长度字符串。`duration` 为切换时长，默认 `500` 毫秒。`id`、`className`、`style` 用于定制图集容器。
- `preview` 默认 `true`。点击当前图片或「查看大图」打开[全屏预览](/components/image-preview)。用 `previewText` 替换按钮文字，或设 `preview={false}` 关闭预览功能。

## 商品详情 Block {#retail-product-detail}

`RetailProductDetail` 只提供可编辑源码，不从 `@varo-ui/react` 导入。以下命令已包含图集和零售工具，无需单独安装图集：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-product-detail
```

按上方源码方式加载全局样式，把 `./src/lib/varo-react-weapp-vite.ts` 的插件配置改为 [`varoReactHosts({ maxDepth: 8 })`](/guide/installation#weapp-react-depth)，不要重复注册。以下文件位于 `src/`。示例只有一种商品，购物车总件数等于该商品已加购数量。点击购物车可查看本地数量。

```tsx
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { RetailProductDetail } from './components/blocks/retail-product-detail'
import { normalizeRetailProduct } from './lib/retail'

const product = normalizeRetailProduct({
  id: 'pack',
  name: '轻量双肩包',
  image: '/assets/pack-front.jpg',
  price: 12990,
  linePrice: 15900,
  stock: 5,
})

export function RetailProductDetailDemo() {
  const [quantity, setQuantity] = useState(1)
  const [inCart, setInCart] = useState(0)
  const [showCart, setShowCart] = useState(false)
  return (
    <RetailProductDetail
      product={product}
      quantity={quantity}
      onQuantityChange={setQuantity}
      inCart={inCart}
      cartCount={inCart}
      onCart={() => setShowCart(open => !open)}
      onAdd={({ quantity: added }) => {
        setInCart(inCart + added)
        setQuantity(1)
      }}
    >
      {showCart && <Text>{`购物车：${product.name} × ${inCart}`}</Text>}
    </RetailProductDetail>
  )
}
```

- `RetailProductDetailProps` 必传 `product: RetailProduct` 和受控的 `quantity: number`。用 `src/lib/retail` 的 `normalizeRetailProduct` 补全商品字段。`price` 和 `linePrice` 传**整数分**，`stock` 为非负整数。
- 省略 `images` 时，有 `product.image` 就展示这一张图。传 `readonly ProductGalleryImage[]` 可替换图集，传 `[]` 则隐藏。`titleAction` 和 `children` 接受独立的 React 节点，例如标题旁的[收藏](/components/favorite)和下方的[评价入口](/components/review-card)。
- `cartCount` 只控制购物车总件数角标。`inCart` 是当前商品已加购数量，默认 `0`。加购和购买都要求 `quantity` 为正安全整数，且不超过 `stock - inCart`。没有余量时不显示编辑控件。
- `onQuantityChange(quantity)` 请求父组件更新数量，省略时不可编辑。还有余量但传入数量不合法时，修正按钮会建议最近的合法整数（小数或非安全整数建议 `1`）。父组件接受前不能加购或购买。
- `onAdd(action)`、`onBuy(action)` 收到 `RetailProductAction`，即 `{ product: RetailProduct, quantity: number }`。`buyText` 默认为「立即购买」。`onCart()`、`onBack()` 分别请求查看购物车和返回。省略对应回调即隐藏该操作。
- `busy`、`disabled` 或 `loading` 为真时锁定数量、加购和购买，不影响返回和购物车。用 `error` 显示错误消息。应用负责重新核验库存、价格和操作权限。

在示例「添加物品 → 出行补给」点商品标题，调整数量后点「加入并查看」。这里只更新并展示本地购物车，不请求网络、不下单、不付款。
