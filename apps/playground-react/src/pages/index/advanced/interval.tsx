import { VButton, VRange } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

export function IntervalDemo() {
  const [price, setPrice] = useState<[number, number]>([100, 400])
  const unlimited = price[0] === 0 && price[1] === 500
  return (
    <>
      <Text>拖动两端设置价格区间（元）</Text>
      <VRange range trackWidth={220} max={500} step={10} showValue value={price} onChange={setPrice} />
      <VButton block size="md" variant="outline" onClick={() => setPrice(unlimited ? [100, 400] : [0, 500])}>
        {unlimited ? '恢复推荐区间' : '不限价格'}
      </VButton>
    </>
  )
}
