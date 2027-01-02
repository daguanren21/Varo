# Swiper

`VSwiper` and `VSwiperItem` render the native WeChat `swiper` and `swiper-item`. They currently support `weapp-react` only. Use them for banners or small card collections, without DOM APIs or a third-party gesture library.

## Setup

Configure [React on WeChat](/en/guide/installation#weapp-react), register [varoReactHosts()](/en/guide/installation#weapp-react-hosts), and load global styles. To install editable source:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react swiper
```

Import from `src/components/ui/swiper` for editable source, or `@varo-ui/react` for npm. Native swipes and the button below update the same index:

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
        {['Lake', 'Canal', 'Old town'].map(name => (
          <VSwiperItem key={name}><Text>{name}</Text></VSwiperItem>
        ))}
      </VSwiper>
      <Button onTap={() => swiper.current?.next()}>Next district</Button>
    </>
  )
}
```

## Selection and events

- `current` controls the zero-based index. `defaultCurrent` sets the initial uncontrolled index. Declining a controlled request restores the prior slide. Updating `current` or clamping after items are removed does not emit `onChange`.
- `onChange(index, source)` only reports valid change requests. The source is `touch`, `autoplay`, or `api`. Empty-source WeChat echoes do not trigger another callback. `onAnimationFinish(index)` reports animation completion for the current slide.
- A React 19 `ref` receives a `SwiperInstance` with `prev()`, `next()`, and `to(index)`. Navigation stops at the ends unless looping. Invalid or repeated selections are ignored.

## Layout and playback

`direction` defaults to `horizontal` and also accepts `vertical`. `height` accepts a number or CSS length and defaults to 150px. `loop`, `indicator`, and `autoPlay` default to false. `interval` defaults to 5000ms and must be a positive integer. `duration` defaults to 500ms and must be a non-negative integer. A single slide disables looping, dots, and autoplay. An empty list renders no host.

Only `VSwiperItem` children are supported, optionally grouped in arrays or fragments. Items accept `onClick`. `itemId` defaults to the React key or position; supply stable unique identifiers for reorderable lists. Both components consume one dynamic template level each. Use `VList` for long collections. See [WeChat swiper](https://developers.weixin.qq.com/miniprogram/dev/component/swiper.html).
