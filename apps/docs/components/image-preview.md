# ImagePreview 图片预览

`VImagePreview` 是微信小程序 `weapp-react` 的页内全屏图集。它组合原生 `swiper` 和 `image`，支持滑动、按钮翻页、双指缩放、说明文字和单图重试。它不打开 `wx.previewImage` 系统窗口，也不提供系统菜单。

## 接入

先完成[微信 React 接入](/guide/installation#weapp-react)，注册 [varoReactHosts()](/guide/installation#weapp-react-hosts)，再加载全部安装的全局样式。安装可编辑源码：

```bash
pnpm dlx @varo-ui/cli add --target weapp-react image-preview
```

本地源码从 `src/components/ui/image-preview` 和 `src/components/ui/image` 导入。以下 npm 示例使用项目内两张图片。把预览放在页面根部，与缩略图同级，避免滚动容器裁剪或超过动态模板深度。

```tsx
import { VImage, VImagePreview } from '@varo-ui/react'
import { useState } from 'react'

const images = [
  { id: 'lake', src: '/assets/lake.jpg', alt: '湖面', caption: '清晨的西湖' },
  { id: 'bridge', src: '/assets/bridge.jpg', alt: '石桥' },
]

export function Album() {
  const [index, setIndex] = useState<number | null>(null)
  return (
    <>
      {images.map(({ id, src, alt }, i) => (
        <VImage key={id} src={src} alt={alt} width={96} height={96} fit="cover" onClick={() => setIndex(i)} />
      ))}
      <VImagePreview
        zoomable
        images={images}
        visible={index !== null}
        current={index ?? 0}
        onChange={setIndex}
        onClose={() => setIndex(null)}
      />
    </>
  )
}
```

## 图片缩放

传入 `zoomable` 开启双指缩放、双击和带百分比的放大/缩小按钮，默认关闭。以图片中心为基准，倍率为 1 到 `maxZoom`（默认 4，须为不小于 1 的有限数）。双击切换原图和 2 倍，受上限约束；开启 `closeOnClickImage` 时单击立即关闭，优先于双击。可用 `zoomInText`、`zoomOutText` 自定义按钮文案。

双指操作期间和放大后不接收滑动翻页，仍可点翻页按钮。缩回 100% 后用新的单指手势翻页。`onZoomChange(zoom, index)` 只报告用户改变的倍率。关闭、切换图片、替换当前来源或修改缩放上限时静默复位。请在真机上验证双指操作与原生轮播的配合；这里不提供图片平移。

## 状态与事件

- `images` 接受只读数组，元素为非空图片路径或 `{ src, id?, alt?, caption? }`。`caption` 默认使用 `alt`。列表会排序或替换时提供稳定、唯一的 `id`，更新时替换数组。未设置 `id` 时按位置识别。
- `visible` 由父组件控制，或用 `defaultVisible` 设置初始状态。隐藏或空列表不挂载图集。关闭请求依次触发 `onVisibleChange(false)`、`onClose(index)`；受控时由父组件决定是否关闭。
- `current` 是从 0 开始的受控索引。未传时每次打开从 `defaultCurrent`（默认 0）开始。超出范围的整数收敛到首尾，列表缩短不触发 `onChange`。滑动或按钮请求切换时触发 `onChange(index, source)`，来源分别为 `touch` 和 `api`。
- `loop` 默认关闭。单图不显示翻页按钮。`duration` 控制原生切换时长，单位 ms；传 `0` 可立即切换。`showIndex={false}` 隐藏页码。`closeOnClickImage` 默认为 `false`，开启后点当前图片也可关闭。
- 仅挂载当前图片和相邻图片。`onLoad(index, event)`、`onError(index, event)` 传入对应索引和微信宿主事件。失败时可点重试，只重新加载该图。离开预加载范围后再返回会重新挂载。
- `ariaLabel`、`closeText`、`prevText`、`nextText`、`loadingText`、`retryText` 可自定义文案。`id`、`className`、`style` 和 `zIndex` 作用于全屏层。

在示例「杭州漫步」中点击插画或「查看大图」。预览页码与路线选择独立；打开时移除可能遮挡图片的原生地图和文本域，关闭后恢复。请在真机检查滑动、触摸穿透和原生组件层级。
