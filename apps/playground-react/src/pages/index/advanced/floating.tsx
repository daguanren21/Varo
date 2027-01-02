import { VButton, VDrag, VFixedNav, VFloatingBubble, VFloatingPanel } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'

const stops = [{ text: '东门' }, { text: '西门' }, { text: '服务台' }]

export function FloatingDemo() {
  const [point, setPoint] = useState({ x: 0, y: 32 })
  const [mode, setMode] = useState('悬浮球')
  const [stop, setStop] = useState('东门')
  const select = (text: string) => {
    setStop(text)
    setMode('悬浮球')
  }
  return (
    <>
      <Text>拖动集合点，松手吸附到左右边缘；轻触换边。</Text>
      <View style={{ position: 'relative', width: '244px', height: '108px', margin: '12px auto', border: '1px dashed var(--varo-ui-border-strong)', background: 'var(--varo-ui-surface-muted)' }}>
        <VDrag
          id="adv-meeting-pin"
          bounds={{ left: 0, right: 180, top: 0, bottom: 64 }}
          position={point}
          onPositionChange={setPoint}
          onClick={() => setPoint({ ...point, x: point.x ? 0 : 180 })}
          snap="x"
          style={{ width: '64px', height: '44px', background: 'var(--varo-ui-primary-soft)', color: 'var(--varo-ui-primary-text)', borderRadius: '12px' }}
        >
          集合点
        </VDrag>
      </View>
      <Text>{`${stop} · ${point.x ? '右侧' : '左侧'} · 距顶部 ${Math.round(point.y)} px`}</Text>
      <View style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
        {['悬浮球', '导航', '面板'].map(name => (
          <VButton key={name} size="md" plain={mode !== name} onClick={() => setMode(name)}>{name}</VButton>
        ))}
      </View>
      {mode === '悬浮球' && <VFloatingBubble onClick={() => setMode('面板')}>选点</VFloatingBubble>}
      {mode === '导航' && <VFixedNav draggable activeText="选点" navList={stops} onSelect={item => select(item.text)} />}
      {mode === '面板' && (
        <VFloatingPanel detents={[104, 216]} handleText="拖动或轻触切换高度">
          {stops.map(({ text }) => <VButton key={text} size="md" block plain={text !== stop} onClick={() => select(text)}>{text}</VButton>)}
        </VFloatingPanel>
      )}
    </>
  )
}
