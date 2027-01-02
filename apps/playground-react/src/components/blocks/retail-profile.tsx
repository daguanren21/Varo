// Generated from registry/blocks/retail-profile/react.tsx; edit the Registry source.
import type { RetailOrderSummary } from '../../lib/retail'
import { Text, View } from '@weapp-vite/react'
import { VButton } from '@varo-ui/react'
import { VMemberCard } from '@varo-ui/react'

type OrderStatus = RetailOrderSummary['status']
type MetricId = 'points' | 'addresses' | 'coupons'
export type RetailProfileAction = OrderStatus | MetricId | 'orders' | 'settings' | 'service'

export interface RetailProfileProps {
  memberId: string
  name: string
  level?: string
  avatar?: string
  description?: string
  points?: number
  addressCount?: number
  couponCount?: number
  orderCounts?: Readonly<Partial<Record<OrderStatus, number>>>
  busyAction?: RetailProfileAction
  loading?: boolean
  disabled?: boolean
  error?: string
  canOpen?: (action: RetailProfileAction) => boolean
  onAction?: (action: RetailProfileAction) => void
  onRetry?: () => void
}

const hasOwn = Object.prototype.hasOwnProperty
const orderLabels = {
  'pending-payment': '待付款',
  'pending-delivery': '待发货',
  'pending-receipt': '待收货',
  'completed': '已完成',
  'after-sale': '售后中',
} satisfies Record<OrderStatus, string>
const statuses = Object.keys(orderLabels) as OrderStatus[]
const routes = new Set<RetailProfileAction>(['settings', 'points', 'addresses', 'coupons', 'orders', ...statuses, 'service'])
const orderStyle = {
  flex: '1 0 auto',
  minWidth: 'calc(50% - 4px)',
  maxWidth: '100%',
  minHeight: '44px',
  padding: '8px',
  background: 'var(--varo-ui-fill-light)',
  whiteSpace: 'normal',
  overflowWrap: 'anywhere',
  fontSize: '14px',
}

function checkCount(field: string, value: number | undefined): asserts value is number {
  if (value === undefined || !Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`RetailProfile requires a non-negative safe integer for ${field}`)
  }
}

export function RetailProfile({
  memberId,
  name,
  level,
  avatar,
  description,
  points = 0,
  addressCount = 0,
  couponCount = 0,
  orderCounts = {},
  busyAction,
  loading,
  disabled,
  error,
  canOpen,
  onAction,
  onRetry,
}: RetailProfileProps) {
  if (busyAction !== undefined && !routes.has(busyAction)) { throw new TypeError('RetailProfile requires a known busyAction') }
  if (Object.prototype.toString.call(orderCounts) !== '[object Object]') {
    throw new TypeError('RetailProfile requires an orderCounts object')
  }
  for (const key of Object.keys(orderCounts)) {
    if (!hasOwn.call(orderLabels, key)) { throw new TypeError(`Unknown RetailProfile order status: ${key}`) }
  }
  const locked = Boolean(loading || disabled)
  function enabled(action: RetailProfileAction) {
    return !locked && !!onAction && action !== busyAction && (canOpen === undefined || canOpen(action) === true)
  }

  function metric(id: MetricId, label: string, value: number) {
    checkCount(id, value)
    return { id, label, value, disabled: !enabled(id) }
  }
  const summary = [metric('points', '会员积分', points), metric('addresses', '收货地址', addressCount), metric('coupons', '优惠券', couponCount)]

  function shortcut(action: RetailProfileAction, label: string, count?: number) {
    const allowed = enabled(action)
    return (
      <VButton
        key={`${action}:${count}:${allowed}`}
        className={`varo-retail-profile__${action}`}
        variant={count === undefined ? 'text' : 'ghost'}
        style={count === undefined ? undefined : orderStyle}
        disabled={!allowed}
        onClick={() => onAction?.(action)}
      >
        {count === undefined ? label : `${label} ${count}`}
      </VButton>
    )
  }

  let total = 0
  const orders = statuses.map((status) => {
    const count = hasOwn.call(orderCounts, status) ? orderCounts[status] : 0
    checkCount(status, count)
    total += count
    return shortcut(status, orderLabels[status], count)
  })
  checkCount('order total', total)

  return (
    <View
      key={memberId}
      className="varo-retail-profile"
      onTap={event => event.stopPropagation()}
      style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '12px', lineHeight: 1.5, overflowWrap: 'anywhere' }}
    >
      <VMemberCard
        memberId={memberId}
        name={name}
        avatar={avatar}
        level={level}
        description={description}
        metrics={summary}
        disabled={locked}
        settingsDisabled={!enabled('settings')}
        onSettings={onAction && (() => onAction('settings'))}
        onMetric={onAction && ((id) => {
          const metric = summary.find(item => item.id === id)
          if (metric && !metric.disabled) { onAction(metric.id) }
        })}
      />
      {loading && <Text>正在加载会员信息…</Text>}
      {error && (
        <View>
          <View style={{ color: 'var(--varo-ui-danger-text)' }}>{error}</View>
          {onRetry && (
            <VButton
              key={`${locked}:${error}`}
              className="varo-retail-profile__retry"
              variant="outline"
              disabled={locked}
              onClick={() => onRetry()}
            >
              重新加载
            </VButton>
          )}
        </View>
      )}
      <Text style={{ fontWeight: 600 }}>我的订单</Text>
      <View style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {shortcut('orders', '全部订单', total)}
        {orders}
      </View>
      {shortcut('service', '售后与帮助')}
    </View>
  )
}
