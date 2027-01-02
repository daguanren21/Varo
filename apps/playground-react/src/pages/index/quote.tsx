import type { CountDownInstance } from '@varo-ui/react'
import { VButton, VCountDown, VInputNumber, VNavbar, VPrice, VSegmented } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useRef, useState } from 'react'

const sizes = [
  { name: '小柜', hourly: 300, offer: 250 },
  { name: '大柜', hourly: 500, offer: 450 },
]
const sizeOptions = sizes.map(({ name }, value) => ({ value, label: name }))
const labels = { ready: '开始倒计时', running: '暂停', paused: '继续', ended: '重新试算' }

export function LockerQuote({ onBack }: { onBack: () => void }) {
  const [size, setSize] = useState(0)
  const [hours, setHours] = useState(3)
  const [phase, setPhase] = useState<keyof typeof labels>('ready')
  const clock = useRef<CountDownInstance>(null)
  const rate = sizes[size]
  const expired = phase === 'ended'
  const original = rate.hourly * hours
  const total = expired ? original : rate.offer * hours

  function reset() {
    clock.current?.reset()
    setPhase('ready')
  }

  function toggle() {
    if (expired) { return reset() }
    if (phase === 'running') {
      setPhase('paused')
      clock.current?.pause()
    }
    else {
      setPhase('running')
      clock.current?.start()
    }
  }

  return (
    <>
      <VNavbar title="寄存费用试算" leftArrow leftText="返回" onClickLeft={onBack} />
      <VSegmented className="quote-sizes" block options={sizeOptions} value={size} onChange={setSize} />
      <View className="quote-panel">
        <View className="quote-row">
          <Text>每小时</Text>
          <VPrice className="quote-rate" cents={expired ? rate.hourly : rate.offer} />
        </View>
        <View className="quote-row">
          <Text>时长（小时）</Text>
          <VInputNumber min={1} max={24} precision={0} value={hours} onChange={setHours} />
        </View>
        <View className="quote-total">
          <Text className="trip-title">{expired ? '原价合计' : '优惠合计'}</Text>
          {!expired && <VPrice className="quote-original" cents={original} line size="sm" />}
          <VPrice className="quote-amount" cents={total} size="lg" />
        </View>
      </View>
      <View className="quote-row quote-clock">
        <Text>{expired ? '优惠已结束' : phase === 'paused' ? '演练已暂停' : '优惠倒计时'}</Text>
        <VCountDown ref={clock} time={15000} autoStart={false} format="mm:ss" onEnd={() => setPhase('ended')} />
      </View>
      <View className="quote-actions">
        <VButton className="quote-toggle" block onClick={toggle}>{labels[phase]}</VButton>
        {(phase === 'running' || phase === 'paused') && (
          <VButton className="quote-reset" variant="outline" onClick={reset}>重置</VButton>
        )}
      </View>
      <Text className="trip-note">仅作本地演练，不会下单或扣费。倒计时结束后按原价试算。</Text>
    </>
  )
}
