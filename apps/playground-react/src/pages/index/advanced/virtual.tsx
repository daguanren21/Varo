import { VButton, VVirtualList } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useCallback, useState } from 'react'

const gear = ['睡袋', '帐篷', '地垫', '营灯']

export function VirtualDemo() {
  const [items] = useState(() => Array.from({ length: 10000 }, (_, i) => ({ id: i + 1 })))
  const [anchor, setAnchor] = useState(0)
  const [notes, setNotes] = useState(true)
  const itemHeight = useCallback(({ id }: { id: number }) => notes && id % 4 === 1 ? 68 : 44, [notes])
  return (
    <>
      <Text className="adv-virtual-anchor">{`当前首行：${anchor + 1} / ${items.length}`}</Text>
      <View style={{ display: 'flex', gap: 8 }}>
        <VButton style={{ flex: 1, minHeight: 44 }} onClick={() => setAnchor(anchor === 8000 ? 0 : 8000)}>
          {anchor === 8000 ? '回到首行' : '跳到第 8001 行'}
        </VButton>
        <VButton style={{ minHeight: 44 }} variant="outline" onClick={() => setNotes(!notes)}>
          {notes ? '收起备注' : '展开备注'}
        </VButton>
      </View>
      <VVirtualList
        items={items}
        height={244}
        itemHeight={itemHeight}
        scrollToIndex={anchor}
        onIndexChange={setAnchor}
        renderItem={({ id }) => (
          <View style={{ padding: '0 12px', height: '100%', boxSizing: 'border-box', borderBottom: '1px solid var(--varo-ui-border-lighter)' }}>
            <View style={{ lineHeight: '43px' }}>{`货位 ${id} · ${gear[id % 4]}`}</View>
            {notes && id % 4 === 1 && <Text style={{ fontSize: 12, color: 'var(--varo-ui-text-regular)' }}>出库前请核对支架数量</Text>}
          </View>
        )}
      />
    </>
  )
}
