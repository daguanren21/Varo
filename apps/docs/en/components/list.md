# List

`VList` supports loading more items at the bottom of a list. Use [PullRefresh](/en/components/pull-refresh) for pull-to-refresh at the top.

## Demo

<ComponentPlatformDemo component="list" locale="en">
  <ListDemo locale="en" />
</ComponentPlatformDemo>

## Props

| Prop             | Type      | Default        | Description            |
| ---------------- | --------- | -------------- | ---------------------- |
| `loading`        | `boolean` | `false`        | Loading the next page  |
| `finished`       | `boolean` | `false`        | All records loaded     |
| `disabled`       | `boolean` | `false`        | Disable loading        |
| `immediate`      | `boolean` | `true`         | Request once on mount  |
| `lowerThreshold` | `number`  | `80`           | Early trigger distance |
| `loadingText`    | `string`  | `'加载中'`     | Loading label          |
| `finishedText`   | `string`  | `'没有更多了'` | Completion label       |
| `errorText`      | `string`  | `undefined`    | Retryable error label  |

## Events

| Event   | Payload | Description       |
| ------- | ------- | ----------------- |
| `load`  | `void`  | Request next page |
| `retry` | `void`  | Retry failed load |

## WeChat React {#weapp-react}

Load styles using [React setup](/en/guide/installation#weapp-react). `varo add --target weapp-react list` includes `utils/react-page`. Use the same npm package or local source for both the list and the page adapter.

For page scrolling, set `{"enablePullDownRefresh": true, "onReachBottomDistance": 80}` in the page JSON. This view displays ten rows at a time and resets to the first batch on pull-down. The native distance is in px, defaults to 50 and accepts `0`. Only pull-down requires `enablePullDownRefresh`.

```tsx
// view.tsx
import { VList } from '@varo-ui/react'
import { usePullDownRefresh } from '@varo-ui/react/page'
import { View } from '@weapp-vite/react'
import { useState } from 'react'

export function Checklist() {
  const [count, setCount] = useState(10)
  usePullDownRefresh(() => setCount(10))
  return (
    <VList
      autoLoad="page"
      immediate={false}
      dataLength={count}
      finished={count >= 30}
      onLoad={() => setCount(count + 10)}
    >
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ padding: '16px' }}>
          Item
          {i + 1}
        </View>
      ))}
    </VList>
  )
}
```

```ts
// index.ts
import { createReactPage } from '@varo-ui/react/page'
import { Checklist } from './view'

Page(createReactPage(Checklist, { reachBottom: true, pullDownRefresh: true }))
```

- `autoLoad="page"` uses `onReachBottom` without a viewport observer. The load button works even when a short list cannot scroll. `true` (default) uses an observer and is the only mode that uses `lowerThreshold`. `false` disables automatic end detection. `immediate` separately controls the initial request.
- Taps and automatic requests share one loading gate. For asynchronous data, toggle `loading` from `true` back to `false`. For synchronous batches, pass the changing `dataLength`. `finished`, `disabled` and `errorText` block further loads. The retry button calls `onRetry` or, if omitted, `onLoad`.
- For custom lists, import `useReachBottom(handler)` from the page adapter. Only one owner per event can mount on a page; do not register an extra bottom hook alongside a page-mode `VList`. Enable each event independently of `pageScroll`. Hidden and unloaded pages receive no new events.
- Return a Promise from async hook handlers. Duplicate events of the same kind are ignored until it settles. The page adapter calls `wx.stopPullDownRefresh()` on success or failure, deferring it until the same page is visible again if hidden. The app owns error display, cancellation and coordination between refreshing and loading. For a nested `scroll-view`, use [PullRefresh](/en/components/pull-refresh).
