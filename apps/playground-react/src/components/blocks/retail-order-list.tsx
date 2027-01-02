// Generated from registry/blocks/retail-order-list/react.tsx; edit the Registry source.
import type { RetailOrderSummary } from '../../lib/retail'
import type { VOrderCardProps } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { VButton } from '@varo-ui/react'
import { VEmpty } from '@varo-ui/react'
import { VOrderCard } from '@varo-ui/react'
import { VSegmented } from '@varo-ui/react'

type OrderStatus = RetailOrderSummary['status']
export type RetailOrderFilter = 'all' | OrderStatus
export type RetailOrderAction = 'pay' | 'track' | 'confirm-receipt' | 'rebuy' | 'after-sale'

export interface RetailOrderIntent {
  order: RetailOrderSummary
  action: RetailOrderAction
}

export interface RetailOrderListProps {
  orders: readonly RetailOrderSummary[]
  status?: RetailOrderFilter
  title?: string
  disabled?: boolean
  loading?: boolean
  busyId?: string
  error?: string
  onStatusChange?: (status: RetailOrderFilter) => void
  onView?: (order: RetailOrderSummary) => void
  onAction?: (intent: RetailOrderIntent) => void
  canView?: (order: RetailOrderSummary) => boolean
  canAct?: (order: RetailOrderSummary, action: RetailOrderAction) => boolean
  onRetry?: () => void
}

const hasOwn = Object.prototype.hasOwnProperty
const statuses = {
  'pending-payment': { label: '待付款', tone: 'warning', action: 'pay', text: '立即付款' },
  'pending-delivery': { label: '待发货', tone: 'default', action: 'track', text: '查看进度' },
  'pending-receipt': { label: '待收货', tone: 'primary', action: 'confirm-receipt', text: '确认收货' },
  'completed': { label: '已完成', tone: 'success', action: 'rebuy', text: '再次购买' },
  'after-sale': { label: '售后中', tone: 'warning', action: 'after-sale', text: '查看售后' },
} as const satisfies Record<OrderStatus, { label: string, tone: VOrderCardProps['tone'], action: RetailOrderAction, text: string }>

export const retailOrderFilters = [
  { label: '全部', value: 'all' },
  ...(Object.keys(statuses) as OrderStatus[]).map(value => ({ value, label: statuses[value].label })),
] as const

function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === 'string' && hasOwn.call(statuses, value)
}

function snapshot(order: RetailOrderSummary): RetailOrderSummary {
  return { ...order, preview: { ...order.preview, tags: order.preview.tags.slice() } }
}

export function RetailOrderList({
  orders,
  status = 'all',
  title = '我的订单',
  loading,
  disabled,
  busyId,
  error,
  onStatusChange,
  onView,
  onAction,
  canView,
  canAct,
  onRetry,
}: RetailOrderListProps) {
  if (status !== 'all' && !isOrderStatus(status)) {
    throw new TypeError('RetailOrderList requires a known status filter')
  }
  const locked = Boolean(loading || disabled)
  const ids = new Set<string>()
  const cards = []
  for (const order of orders) {
    const { id, createdAt, itemCount, preview, total } = order
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) { throw new TypeError('RetailOrderList requires unique, non-empty order IDs') }
    ids.add(id)
    if (!isOrderStatus(order.status)) { throw new TypeError('RetailOrderList requires a known order status') }
    if (!Number.isSafeInteger(itemCount) || itemCount < 1) { throw new RangeError('RetailOrderList itemCount must be a positive safe integer') }
    if (!Number.isSafeInteger(total) || total < 0) { throw new RangeError('RetailOrderList total must be non-negative safe integer cents') }
    if (status !== 'all' && order.status !== status) { continue }

    const { label, tone, action, text } = statuses[order.status]
    const busy = busyId === id
    const viewable = !locked && !busy && !!onView && (!canView || canView(order) === true)
    const actionable = !locked && !busy && !error && !!onAction && canAct?.(order, action) === true
    cards.push(
      <VOrderCard
        key={JSON.stringify(order)}
        orderId={id}
        createdAt={createdAt}
        itemCount={itemCount}
        totalCents={total}
        title={preview.name}
        src={preview.image}
        description={preview.description}
        statusLabel={label}
        tone={tone}
        disabled={locked}
        busy={busy}
        actionText={text}
        viewDisabled={!viewable}
        actionDisabled={!actionable}
        onView={onView && (() => { if (viewable) { onView(snapshot(order)) } })}
        onAction={onAction && (() => { if (actionable) { onAction({ action, order: snapshot(order) }) } })}
      />,
    )
  }

  return (
    <View
      className="varo-retail-order-list"
      onTap={event => event.stopPropagation()}
      style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '12px', lineHeight: 1.5, overflowWrap: 'anywhere' }}
    >
      {title && <Text style={{ fontSize: '20px', fontWeight: 600 }}>{title}</Text>}
      {onStatusChange && (
        <VSegmented<RetailOrderFilter>
          key={`${status}:${locked}`}
          className="varo-retail-order-list__filter"
          disabled={locked}
          value={status}
          options={retailOrderFilters}
          onChange={next => onStatusChange(next)}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}
        />
      )}
      {loading && <Text>正在加载订单…</Text>}
      {error && (
        <View>
          <View style={{ color: 'var(--varo-ui-danger-text)' }}>{error}</View>
          {onRetry && (
            <VButton
              key={`${locked}:${error}`}
              className="varo-retail-order-list__retry"
              variant="outline"
              disabled={locked}
              onClick={() => onRetry()}
            >
              重新加载
            </VButton>
          )}
        </View>
      )}
      {!cards.length && !loading && !error && <VEmpty size="sm" title="暂无相关订单" description="订单状态变化后会自动出现在这里" />}
      {cards}
    </View>
  )
}
