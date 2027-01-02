import type { ShareSheetOption } from '@varo-ui/react'
import { VButton, VShareSheet } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

export const shareMessage = { title: 'Varo · 微信小程序组件体验', path: '/pages/index/index?screen=advanced' }
const options: ShareSheetOption[] = [
  { id: 'preview', label: '预览内容', icon: 'menu' },
  { id: 'friend', label: '转发给朋友', icon: 'share', openType: 'share' },
]

export function ShareDemo() {
  const [visible, setVisible] = useState(false)
  const [preview, setPreview] = useState(false)
  return (
    <>
      <Text>只分享组件体验入口，不包含个人清单、订单或附件。转发由微信处理。</Text>
      <VButton className="adv-share-open" block onClick={() => setVisible(true)}>选择分享方式</VButton>
      {preview && <Text className="adv-share-preview">{`${shareMessage.title}\n${shareMessage.path}`}</Text>}
      <VShareSheet
        visible={visible}
        onVisibleChange={setVisible}
        title="分享组件体验"
        options={options}
        onSelect={id => setPreview(id === 'preview')}
      />
    </>
  )
}
