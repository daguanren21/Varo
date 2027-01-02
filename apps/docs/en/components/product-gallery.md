# ProductGallery

`VProductGallery` is available only on WeChat mini programs (`weapp-react`). The main image and full-screen preview share one index. Swipe to the second image in the preview and close it to see the same image on the page. For pricing, stock and cart actions, install the [product detail Block](#retail-product-detail) directly.

## Setup

Enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react). For a gallery at the page root, register the [host plugin](/en/guide/installation#weapp-react-hosts) once with `varoReactHosts()` in `weapp-vite.config.ts`. Choose one installation method:

- **npm**: run `pnpm add @varo-ui/react` and import `@varo-ui/react/style.css` in `src/app.css`. Import the gallery from `@varo-ui/react` and the plugin from `@varo-ui/react/weapp-vite`.
- **Editable source**: run `pnpm dlx @varo-ui/cli add --target weapp-react product-gallery` and install the dependencies the CLI reports. Import the gallery from `src/components/ui/product-gallery` and the plugin from `./src/lib/varo-react-weapp-vite.ts`. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. Do not also load the package stylesheet.

This npm example uses two local images. Replace the paths with your own assets:

```tsx
import { VProductGallery } from '@varo-ui/react'
import { useState } from 'react'

const images = [
  { id: 'front', src: '/assets/pack-front.jpg', alt: 'Front of the day pack' },
  { id: 'inside', src: '/assets/pack-inside.jpg', alt: 'Inside the pack', caption: 'Separate bottle pocket' },
]

export function ProductGalleryDemo() {
  const [current, setCurrent] = useState(0)
  return <VProductGallery images={images} current={current} onChange={setCurrent} />
}
```

- `images` is required and takes `readonly ProductGalleryImage[]`. Each item is `{ id: string, src: string, alt?: string, caption?: string }`. Both `id` and `src` must be nonblank. Use unique, stable IDs. An empty array renders nothing.
- Indices start at 0. Pass `current` to control selection. Out-of-range indices display the nearest valid image. Otherwise, selection starts at `defaultCurrent` (default `0`). Adding, removing or reordering images changes the ID sequence, closes the preview and resets uncontrolled selection to `defaultCurrent`.
- `onChange(index: number, source: SwiperChangeSource)` reports requests from either view. Swipes use `touch` and preview navigation buttons use `api`. In controlled mode, the parent updates `current`. Prop changes, resets and index clamping do not trigger callbacks.
- `height` sets the main image height in px (default `300`) or accepts a CSS length string. `duration` sets the transition time in milliseconds (default `500`). Use `id`, `className` and `style` on the gallery container.
- `preview` defaults to `true`. Tap the active image or the 查看大图 button to open the [full-screen preview](/en/components/image-preview). Set `previewText` to change the button label or `preview={false}` to turn off previewing.

## Product detail Block {#retail-product-detail}

`RetailProductDetail` is editable source only, not an export of `@varo-ui/react`. This command includes the gallery and retail utilities. You do not need to install the gallery separately:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-product-detail
```

Load global styles as described for editable source above. Change the existing plugin from `./src/lib/varo-react-weapp-vite.ts` to [`varoReactHosts({ maxDepth: 8 })`](/en/guide/installation#weapp-react-depth) instead of registering it twice. This file lives under `src/`. The example has one product, so the cart total equals the number of units of that product in the cart. Tap the cart to show the local count.

```tsx
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { RetailProductDetail } from './components/blocks/retail-product-detail'
import { normalizeRetailProduct } from './lib/retail'

const product = normalizeRetailProduct({
  id: 'pack',
  name: 'Lightweight day pack',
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
      {showCart && <Text>{`Cart: ${product.name} × ${inCart}`}</Text>}
    </RetailProductDetail>
  )
}
```

- `RetailProductDetailProps` requires `product: RetailProduct` and a controlled `quantity: number`. Use `normalizeRetailProduct` from `src/lib/retail` to fill missing product fields. Supply `price` and `linePrice` in **integer cents** and `stock` as a nonnegative integer.
- Omit `images` to display `product.image` as a single image when present. Pass `readonly ProductGalleryImage[]` to replace the gallery or `[]` to hide it. `titleAction` and `children` accept separate React nodes, such as a [favorite toggle](/en/components/favorite) beside the title and a [reviews link](/en/components/review-card) below.
- `cartCount` sets only the total cart badge. `inCart` counts units of this product already in the cart and defaults to `0`. Adding and buying both require a positive safe integer `quantity` no greater than `stock - inCart`. No quantity editor appears when none remain.
- `onQuantityChange(quantity)` asks the parent to update the quantity. Omit it to disable editing. If units remain but the supplied quantity is invalid, a correction button proposes the nearest valid integer (`1` for fractional or unsafe values). Purchases stay disabled until the parent accepts a valid quantity.
- `onAdd(action)` and `onBuy(action)` receive a `RetailProductAction`: `{ product: RetailProduct, quantity: number }`. `buyText` defaults to 立即购买. `onCart()` and `onBack()` request cart and back navigation. Omit a callback to hide its action.
- `busy`, `disabled` or `loading` locks quantity changes and purchases, but not back or cart navigation. Use `error` to display an error message. The application must recheck stock, prices and permissions.

Under 添加物品 → 出行补给, tap a product title, adjust the quantity and select 加入并查看. This updates and shows the local cart only. It makes no network request, places no order and takes no payment.
