import type { RetailCartCheckout } from '../../components/blocks/retail-cart'
import type { Estimate } from './estimate-result'
import type { SupplyDestination } from './supply-data'
import { VAddressList, VButton, VSpace } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { RetailCheckout } from '../../components/blocks/retail-checkout'
import { EstimateResult, summarizeEstimate } from './estimate-result'

interface SupplyCheckoutProps {
  review: RetailCartCheckout
  discountLabel?: string
  addresses: readonly SupplyDestination[]
  onBack: () => void
}

export function SupplyCheckout({ review, discountLabel, addresses, onBack }: SupplyCheckoutProps) {
  const [selectedId, setSelectedId] = useState(() => addresses.find(item => item.isDefault)?.id)
  const destination = addresses.find(item => item.id === selectedId)
  const [choosing, setChoosing] = useState(false)
  const [invoice, setInvoice] = useState(false)
  const [confirmed, setConfirmed] = useState<Estimate>()

  if (choosing) {
    return (
      <VSpace direction="vertical" align="stretch" gap={12} className="supply-addresses">
        <Text className="trip-title">选择示例地址</Text>
        <VAddressList
          items={addresses}
          selectedId={selectedId}
          onSelect={(id) => {
            setSelectedId(id)
            setChoosing(false)
          }}
        />
        <VButton className="supply-address-cancel" variant="outline" onClick={() => setChoosing(false)}>取消选择</VButton>
      </VSpace>
    )
  }

  if (confirmed) { return <EstimateResult estimate={confirmed} onBack={onBack} /> }

  return (
    <>
      <RetailCheckout
        title="核对配送"
        items={review.items}
        shipping={destination?.shipping}
        address={destination && {
          name: destination.name,
          phone: destination.phone,
          detail: destination.detail,
          isDefault: destination.isDefault,
        }}
        subtotal={review.subtotal}
        discount={review.discount}
        discountLabel={discountLabel}
        onAddress={() => setChoosing(true)}
        invoice={invoice ? '个人电子发票（演示）' : '暂不开具'}
        onInvoice={() => setInvoice(current => !current)}
        tip="仅在本机试算，不会下单或扣费。"
        buttonText="确认本地试算"
        onSubmit={request => setConfirmed(summarizeEstimate(request, discountLabel))}
      />
      <VButton className="supply-checkout-back" block variant="text" onClick={onBack}>返回试算明细</VButton>
    </>
  )
}
