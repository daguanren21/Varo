// Generated from registry/blocks/retail-receipt/react.tsx; edit the Registry source.
import type { RetailReceipt, RetailReceiptAction } from './retail-receipt.types'
import { Text } from '@weapp-vite/react'
import { VButton } from '@varo-ui/react'
import { VEmpty } from '@varo-ui/react'
import { VPrice } from '@varo-ui/react'
import { VPriceBreakdown } from '@varo-ui/react'
import { VSpace } from '@varo-ui/react'

export interface RetailReceiptIntent {
  receiptId: string
  orderId: string
  action: RetailReceiptAction
}

export interface RetailReceiptBlockProps {
  receipt?: RetailReceipt | null
  loading?: boolean
  disabled?: boolean
  busy?: boolean
  error?: string
  onAction?: (intent: RetailReceiptIntent) => void
}

const orderLabels = {
  'pending-payment': '待付款',
  'pending-delivery': '待发货',
  'pending-receipt': '待收货',
  'completed': '已完成',
  'after-sale': '售后中',
}
const paymentLabels = { unpaid: '未支付', pending: '支付处理中', paid: '已支付', failed: '支付失败', refunded: '已退款' }
const actions: readonly { action: RetailReceiptAction, label: string }[] = [
  { action: 'refund', label: '申请退款' },
  { action: 'contact', label: '联系商家' },
  { action: 'download', label: '下载凭证' },
]

export function RetailReceiptBlock({ receipt, loading, disabled, busy, error, onAction }: RetailReceiptBlockProps) {
  if (receipt && (!receipt.id.trim() || !receipt.orderId.trim())) {
    throw new TypeError('RetailReceiptBlock requires non-empty receipt and order IDs')
  }
  const blocked = loading || disabled || busy || !onAction
  return (
    <>
      <VSpace className="varo-retail-receipt" direction="vertical" align="stretch" gap={12} style={{ wordBreak: 'break-all' }}>
        <Text style={{ fontSize: '20px', fontWeight: 600 }}>订单凭证</Text>
        {loading && <Text>正在加载凭证…</Text>}
        {busy && <Text>正在处理凭证请求…</Text>}
        {error && <Text style={{ color: 'var(--varo-ui-danger-text)' }}>{error}</Text>}
        {!receipt && !loading && <VEmpty size="sm" title="暂无凭证" description="订单和支付状态由应用提供" />}
        {receipt && (
          <>
            <VSpace justify="space-between" wrap>
              <Text>{`订单 ${receipt.orderId}`}</Text>
              <Text>{`凭证 ${receipt.id}`}</Text>
            </VSpace>
            <Text className="varo-retail-receipt__status">
              {`${orderLabels[receipt.orderStatus]} · ${paymentLabels[receipt.paymentStatus]}`}
            </Text>
            <Text>{receipt.issuedAt}</Text>
            {!receipt.lines.length && <Text>暂无商品明细</Text>}
            {receipt.lines.map(line => (
              <VSpace key={line.id} className="varo-retail-receipt__line" align="baseline" justify="space-between" wrap>
                <Text>{`${line.product.name} × ${line.quantity}`}</Text>
                <VPrice cents={line.total} />
              </VSpace>
            ))}
          </>
        )}
      </VSpace>
      {receipt && (
        <>
          <VPriceBreakdown items={receipt.totals} totalCents={receipt.paidTotal} totalLabel="实付" />
          <VSpace direction="vertical" align="stretch" gap={12} style={{ wordBreak: 'break-all' }}>
            {receipt.details.map(detail => (
              <VSpace key={detail.id} direction="vertical" gap={4}>
                <Text style={{ color: 'var(--varo-ui-text-regular)' }}>{detail.label}</Text>
                <Text>{detail.value}</Text>
              </VSpace>
            ))}
            {receipt.actionReason && <Text>{receipt.actionReason}</Text>}
            <VSpace
              key={JSON.stringify([receipt.id, receipt.orderId, receipt.orderStatus, receipt.paymentStatus, receipt.paidTotal])}
              className="varo-retail-receipt__actions"
              wrap
            >
              {actions.map(({ action, label }) => {
                const enabled = !blocked && receipt.grants?.[action] === true
                return (
                  <VButton
                    key={`${action}:${enabled}`}
                    className={`varo-retail-receipt__${action}`}
                    disabled={!enabled}
                    size="sm"
                    variant="outline"
                    style={{ minHeight: '44px' }}
                    onClick={enabled ? () => onAction?.({ receiptId: receipt.id, orderId: receipt.orderId, action }) : undefined}
                  >
                    {label}
                  </VButton>
                )
              })}
            </VSpace>
          </VSpace>
        </>
      )}
    </>
  )
}
