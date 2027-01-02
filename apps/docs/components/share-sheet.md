# ShareSheet 分享面板

微信小程序 `weapp-react` 专用。源码安装 `varo add --target weapp-react share-sheet button utils/react-page`，组件从 `src/components/ui/share-sheet` 导入。先按[接入指南](/guide/installation#weapp-react)加载样式。包含 `openType: 'share'` 的选项必须注册一次 [varoReactHosts()](/guide/installation#weapp-react-hosts)。页面根部使用默认深度即可。

```tsx
import { VButton, VShareSheet } from '@varo-ui/react'
import { useState } from 'react'

export function TravelGuide() {
  const [visible, setVisible] = useState(false)
  const [preview, setPreview] = useState(false)
  return (
    <>
      <VButton onClick={() => setVisible(true)}>分享</VButton>
      {preview && '分享内容：出行指南'}
      <VShareSheet
        visible={visible}
        onVisibleChange={setVisible}
        options={[{ id: 'preview', label: '预览' }, { id: 'friend', label: '转发给朋友', openType: 'share' }]}
        onSelect={id => setPreview(id === 'preview')}
      />
    </>
  )
}
```

页面入口由应用提供公开的标题和路径：

```ts
import { createReactPage } from '@varo-ui/react/page'
import { TravelGuide } from './view'

Page({
  ...createReactPage(TravelGuide),
  onShareAppMessage() { return { title: '出行指南', path: '/pages/index/index' } },
})
```

- `options` 必填，每项有唯一非空 `id`、非空 `label`，可设 `icon`、`disabled`、`openType: 'share'`。只有启用的原生转发按钮携带 `open-type="share"`；普通项只通知 `onSelect(id)`，无回调时禁用。`disabled` 锁定全部操作，仍可取消。
- `visible` 由应用控制，或用 `defaultVisible` 初始化。`title`、`description`、`cancelText` 可自定义。选中和点击遮罩默认请求关闭，分别用 `closeOnSelect`、`closeOnClickOverlay` 关闭该行为。`onClose(reason)` 的原因是 `select`、`cancel` 或 `overlay`。
- `onSelect` 只表示点击，不代表发送成功。不要把私人清单、授权令牌或本地文件路径写进分享参数。实际转发需在微信客户端验证。
