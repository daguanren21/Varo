import { VButton, VNotify, VTextEllipsis, VTransition } from '@varo-ui/react'
import { View } from '@weapp-vite/react'
import { useState } from 'react'

export function FeedbackDemo() {
  const [notice, setNotice] = useState<'info' | 'warning'>()
  const [visible, setVisible] = useState(true)
  const [expanded, setExpanded] = useState(false)
  return (
    <>
      <VNotify
        visible={notice != null}
        type={notice}
        message={notice === 'warning' ? '雨天请绕开木栈道，从东门返回。' : '周六 8:30 在湖滨公园南门集合。'}
        onClose={() => setNotice(undefined)}
      />
      <View style="display:flex;gap:8px;flex-wrap:wrap">
        <VButton style="flex:1;min-height:44px" onClick={() => setNotice('info')}>集合提醒</VButton>
        <VButton style="flex:1;min-height:44px" tone="warning" variant="outline" onClick={() => setNotice('warning')}>雨天提醒</VButton>
      </View>
      <VButton block variant="outline" style="min-height:44px" onClick={() => setVisible(!visible)}>
        {visible ? '隐藏路线' : '显示路线'}
      </VButton>
      <VTransition visible={visible}>
        <VTextEllipsis
          expanded={expanded}
          onExpandedChange={setExpanded}
          expandText="展开全文"
          collapseText="收起全文"
          text="环湖步道全程约六公里。从南门出发，沿湖向东走过芦苇荡，到观鸟台休息十分钟。继续沿木栈道前往北岸，在游客中心补水后，穿过香樟林返回南门。沿途没有商店，请自备饮用水。"
        />
      </VTransition>
    </>
  )
}
