import { VInputNumber, VRate } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'

const stock = 4

export function FieldsDemo() {
  const [score, setScore] = useState(3.5)
  const [quantity, setQuantity] = useState(2)
  const [rejected, setRejected] = useState<number>()

  return (
    <>
      <Text style={{ fontWeight: 600 }}>桂花酥 · 试吃评分</Text>
      <VRate className="adv-fields-score" allowHalf swipeable value={score} onChange={setScore} />
      <Text>{`${score ? `${score} 分` : '未评分'} · 横滑或点半星，再点可清除`}</Text>
      <Text style={{ fontWeight: 600 }}>试吃团均分 · 4.25 分</Text>
      <VRate readOnly value={4.25} />
      <View style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <Text style={{ fontWeight: 600 }}>带回家（盒）</Text>
        <VInputNumber
          className="adv-fields-quantity"
          longPress
          min={1}
          max={9}
          precision={0}
          value={quantity}
          beforeChange={async next => next <= stock}
          onReject={setRejected}
          onChange={(next) => { setQuantity(next); setRejected(undefined) }}
        />
      </View>
      {rejected === undefined
        ? <Text>{`已选 ${quantity} 盒，还可选 ${stock - quantity} 盒。长按加减可连续调整。`}</Text>
        : <Text style={{ color: 'var(--varo-ui-danger-text)' }}>{`只剩 ${stock} 盒，不能选 ${rejected} 盒。请减少数量。`}</Text>}
    </>
  )
}
