import { VCell, VCellGroup, VNavbar } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { ConfigDemo } from './config'
import { DatesDemo } from './dates'
import { FeedbackDemo } from './feedback'
import { FieldsDemo } from './fields'
import { FloatingDemo } from './floating'
import { IntervalDemo } from './interval'
import { MediaDemo } from './media'
import { SelectionDemo } from './selection'
import { ShareDemo } from './share'
import { VirtualDemo } from './virtual'

const examples = [
  { id: 'config', title: '语言与外观', caption: '跟随设置的文案和控件尺寸', Demo: ConfigDemo },
  { id: 'feedback', title: '消息与动效', caption: '顶部通知、长文展开与过渡', Demo: FeedbackDemo },
  { id: 'interval', title: '价格区间', caption: '拖动上下限，松手后应用', Demo: IntervalDemo },
  { id: 'dates', title: '日期与时间', caption: '跨月、起止时间与组合选择', Demo: DatesDemo },
  { id: 'selection', title: '分类与地区', caption: '双栏多选、搜索与逐级加载', Demo: SelectionDemo },
  { id: 'fields', title: '评分与数量', caption: '半星、长按和库存校验', Demo: FieldsDemo },
  { id: 'virtual', title: '仓库货位', caption: '一万行变高列表与快速定位', Demo: VirtualDemo },
  { id: 'floating', title: '拖动与吸附', caption: '悬浮球、导航和分段面板', Demo: FloatingDemo },
  { id: 'media', title: '文件与图片', caption: '文件选择与缩放预览', Demo: MediaDemo },
  { id: 'share', title: '分享面板', caption: '先预览再选择转发对象', Demo: ShareDemo },
]

export function AdvancedExamples({ onBack }: { onBack: () => void }) {
  const [active, setActive] = useState<typeof examples[number]>()
  if (active) {
    const { title, Demo } = active
    return (
      <>
        <VNavbar title={title} leftArrow leftText="目录" onClickLeft={() => setActive(undefined)} />
        <View className="adv-example"><Demo /></View>
      </>
    )
  }
  return (
    <>
      <VNavbar title="组件体验" leftArrow leftText="返回" onClickLeft={onBack} />
      <Text className="adv-intro">选择一个场景试用。返回目录会重置该场景。</Text>
      <VCellGroup className="adv-menu">
        {examples.map(entry => (
          <VCell
            key={entry.id}
            className={`adv-open-${entry.id}`}
            center
            isLink
            title={entry.title}
            subTitle={entry.caption}
            onClick={() => setActive(entry)}
          />
        ))}
      </VCellGroup>
    </>
  )
}
