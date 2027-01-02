import type { PriceBreakdownItem } from '@varo-ui/react'
import type { RetailCheckoutRequest } from '../../components/blocks/retail-checkout'
import type { TimelineEntry } from '../../components/blocks/status-timeline-actions'
import { VButton, VPrice, VPriceBreakdown, VResult, VSpace } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { StatusTimeline } from '../../components/blocks/status-timeline'
import { formatRetailMoney } from '../../lib/retail'

export interface Estimate extends Pick<RetailCheckoutRequest, 'quantity' | 'subtotal' | 'shipping' | 'discount' | 'total'> {
  destination: string
  invoice: string
  discountLabel?: string
  lines: readonly PriceBreakdownItem[]
}

// Keep the accepted amounts and display fields, not the full address or product records.
export function summarizeEstimate(request: RetailCheckoutRequest, discountLabel?: string): Estimate {
  const { address, items, quantity, subtotal, shipping, discount, total, invoice } = request
  return {
    destination: address.detail,
    quantity,
    subtotal,
    shipping,
    discount,
    total,
    invoice: invoice || '暂不开具',
    discountLabel,
    lines: items.map(({ product, quantity }) => ({ id: product.id, label: `${product.name} × ${quantity}`, amount: product.price * quantity })),
  }
}

export function EstimateResult({ estimate, onBack }: { estimate: Estimate, onBack: () => void }) {
  const [screen, setScreen] = useState<'result' | 'process' | 'items'>('result')
  const { quantity, destination, invoice, lines, subtotal, shipping, discount, discountLabel, total } = estimate
  if (screen === 'items') {
    return (
      <VSpace key={screen} direction="vertical" align="stretch" gap={12}>
        <VPriceBreakdown title="已选商品" items={lines} totalLabel={`商品小计 · ${quantity} 件`} totalCents={subtotal} />
        <VButton className="supply-process-back" variant="outline" onClick={() => setScreen('process')}>返回试算过程</VButton>
      </VSpace>
    )
  }
  if (screen === 'process') {
    const entries: TimelineEntry[] = [
      {
        id: 'items',
        title: `商品小计 ¥${formatRetailMoney(subtotal)}`,
        detail: `共 ${quantity} 件商品`,
        status: 'complete',
        statusLabel: '已核对',
        timeLabel: '',
        canDetail: true,
      },
      {
        id: 'delivery',
        title: `运费 ¥${formatRetailMoney(shipping)}`,
        detail: `${destination}\n发票：${invoice}`,
        status: 'complete',
        statusLabel: '已确认',
        timeLabel: '',
      },
      {
        id: 'total',
        title: `试算合计 ¥${formatRetailMoney(total)}`,
        detail: discount ? `${discountLabel || '优惠券'}抵扣 ¥${formatRetailMoney(discount)}` : '未使用优惠券',
        status: 'complete',
        statusLabel: '仅试算',
        timeLabel: '',
      },
    ]
    return (
      <VSpace key={screen} direction="vertical" align="stretch" gap={12}>
        <StatusTimeline
          title="试算过程"
          entries={entries}
          onIntent={({ action, id }) => {
            if (action === 'detail' && id === 'items') { setScreen('items') }
          }}
        />
        <VButton className="supply-result-back" variant="outline" onClick={() => setScreen('result')}>返回试算结果</VButton>
      </VSpace>
    )
  }
  return (
    <VResult
      className="supply-checkout-result"
      status="success"
      title="已确认本地试算"
      description="未下单或扣费，购物车保持不变。"
      primary={{ text: '返回试算明细', onClick: onBack }}
      secondary={{ text: '查看试算过程', onClick: () => setScreen('process') }}
    >
      <Text>{destination}</Text>
      <Text>{`发票：${invoice}`}</Text>
      <Text>{`合计 ${quantity} 件`}</Text>
      <VPrice size="lg" cents={total} />
    </VResult>
  )
}
