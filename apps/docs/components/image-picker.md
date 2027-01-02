# ImagePicker 图片选择

`VImagePicker` 用于微信小程序 `weapp-react`。从相册、相机或微信会话选择临时图片，点缩略图进入[全屏预览](/components/image-preview)。组件不上传、不持久化，也不删除设备上的原文件。需要 PDF 等其他附件时用 [VUploader](/components/uploader)。

## 接入

完成[微信 React 接入](/guide/installation#weapp-react)，注册 [varoReactHosts()](/guide/installation#weapp-react-hosts)，加载安装的全部全局样式。将图片选择器放在页面根部，避免全屏预览被裁剪或超过动态模板深度。安装可编辑源码：

```sh
pnpm dlx @varo-ui/cli add --target weapp-react image-picker
```

本地源码从 `src/components/ui/image-picker` 导入。使用 npm 包：

```tsx
import type { ImagePickerItem } from '@varo-ui/react'
import { VImagePicker } from '@varo-ui/react'
import { useState } from 'react'

export function TripPhotos() {
  const [photos, setPhotos] = useState<ImagePickerItem[]>([])
  return <VImagePicker value={photos} onChange={setPhotos} maxCount={3} />
}
```

## 来源与数量

只有点添加按钮才会调用微信 API。组件不在来源之间自动回退。应用负责隐私声明、用户授权和临时文件的后续处理。

| `source`        | 微信 API                            | 单次上限 |
| --------------- | ----------------------------------- | -------- |
| `media`（默认） | `wx.chooseMedia` 相册或相机，仅图片 | 9        |
| `album`         | `wx.chooseMedia` 仅相册             | 9        |
| `camera`        | `wx.chooseMedia` 仅拍照             | 1        |
| `message`       | `wx.chooseMessageFile` 仅会话图片   | 100      |

`maxCount` 控制总数，默认 9，接受非负整数或 `Infinity`。达到上限后隐藏添加按钮，调小上限不会截断已有列表。单次请求不超过剩余名额。`multiple={false}` 每次只添加一张，不替换旧图。

## 列表与事件

- `ImagePickerItem` 为 `{ src: string, alt?: string, caption?: string, id?: string, size?: number }`。路径不能为空，显式 `id` 必须非空且唯一。`size` 单位为字节，会话图片默认使用文件名作为 `alt`。
- `value` 受控，父组件通过 `onChange(items)` 接收完整新列表并决定是否更新；省略 `value` 时用 `defaultValue` 初始化。移除先通知 `onDelete(item, index)`，索引从 0 开始。`deletable={false}` 隐藏移除按钮。`readOnly` 只允许预览，`disabled` 禁止全部交互。
- `chooseImages({ count, source })` 可替代原生选择器，返回 `Promise<readonly ImagePickerItem[] | null>`。超额结果只取前 `count` 张。取消、返回 `null` 或空数组触发 `onCancel()`；权限拒绝、API 不可用或选择失败触发 `onError(error)`，保留原列表，可重新点添加。
- 选择期间禁止重复操作。用新数组替换 `value` 会让未完成的选择失效并关闭预览；切换来源或选择策略、禁用、切换为只读、卸载也会丢弃迟到的选择结果。等待期间保持数组及自定义选择函数的引用稳定。
- `addText`、`pendingText`、`deleteText`、`errorText` 可自定义文案；`id`、`className`、`style` 作用于缩略图网格。

示例入口：行程设置 → 资料夹 → 照片。Web 预览中选「微信会话」会打开浏览器本地文件选择器，并非读取聊天记录。相册、拍照、隐私授权和临时路径有效期请在微信真机验证。
