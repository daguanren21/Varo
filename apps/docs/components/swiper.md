# Swiper 轮播

`VSwiper` 和 `VSwiperItem` 使用微信原生 `swiper` 和 `swiper-item`。目前只提供 `weapp-react` 源码，适合图片横幅和短卡片组，不依赖 DOM 或第三方滑动库。

## 接入

完成[微信 React 配置](/guide/installation#weapp-react)，注册 [varoReactHosts()](/guide/installation#weapp-react-hosts)，加载全局样式。可编辑源码安装：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react swiper
```

源码项目从 `src/components/ui/swiper` 导入；使用 npm 时从 `@varo-ui/react` 导入。以下示例通过原生滑动或按钮更新同一个页码：

```tsx
import type { SwiperInstance } from '@varo-ui/react'
import { VSwiper, VSwiperItem } from '@varo-ui/react'
import { Button, Text } from '@weapp-vite/react'
import { useRef, useState } from 'react'

export function Districts() {
  const [current, setCurrent] = useState(0)
  const swiper = useRef<SwiperInstance>(null)
  return (
    <>
      <VSwiper ref={swiper} current={current} onChange={setCurrent} height={160} loop indicator>
        {['西湖', '运河', '老城'].map(name => (
          <VSwiperItem key={name}><Text>{name}</Text></VSwiperItem>
        ))}
      </VSwiper>
      <Button onTap={() => swiper.current?.next()}>下一区域</Button>
    </>
  )
}
```

## 选择与事件

- `current` 为受控索引，`defaultCurrent` 为非受控初始值，均从 0 开始。受控模式下，父组件不接受更新时回到原页。切换 `current` 或列表缩短导致的索引收敛不会触发 `onChange`。
- `onChange(index, source)` 只报告有效切换请求。`source` 为 `touch`、`autoplay` 或 `api`。微信回写产生的空来源事件不会重复触发。`onAnimationFinish(index)` 报告当前页的动画结束。
- React 19 的 `ref` 接收 `SwiperInstance`：`prev()`、`next()`、`to(index)`。非循环模式下不会跨越首尾。无效索引与重复选择不会触发回调。

## 布局与播放

`direction` 默认 `horizontal`，可设为 `vertical`。`height` 默认为 150px，可用数字或 CSS 长度。`loop`、`indicator`、`autoPlay` 默认关闭；`interval` 默认为 5000 毫秒，必须是正整数；`duration` 默认为 500 毫秒，必须是非负整数。只有一项时自动关闭循环、指示点和自动播放。空列表不渲染宿主。

只把 `VSwiperItem` 放在轮播内，可以用数组或 Fragment 分组。每项可通过 `onClick` 响应点击，`itemId` 默认取 React `key` 或位置；列表顺序可变时提供唯一且稳定的标识。两层组件各占一层动态模板深度。长列表请使用 `VList`。参考[微信原生 swiper](https://developers.weixin.qq.com/miniprogram/dev/component/swiper.html)。
