import type { OrderFilterValue } from '../../components/blocks/order-filter'
import type { RetailOrderFilter, RetailOrderIntent } from '../../components/blocks/retail-order-list'
import type { RetailReceipt } from '../../components/blocks/retail-receipt.types'
import type { RetailOrderSummary, RetailProduct } from '../../lib/retail'
import { VButton, VPrice, VSpace, VSteps } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { OrderFilter } from '../../components/blocks/order-filter'
import { retailOrderFilters, RetailOrderList } from '../../components/blocks/retail-order-list'
import { RetailReceiptBlock } from '../../components/blocks/retail-receipt'
import { formatRetailMoney } from '../../lib/retail'
import { OrderOperations } from './order-operations'
import { OrderStatistics } from './order-statistics'

const receiptOrderId = 'DEMO-01'

export function createSupplyOrders([drink, nuts, umbrella]: readonly RetailProduct[]): RetailOrderSummary[] {
  return [
    { id: 'DEMO-04', createdAt: '6 月 15 日 08:20', preview: drink, total: drink.price, itemCount: 1, status: 'pending-payment' },
    { id: 'DEMO-03', createdAt: '6 月 14 日 14:30', preview: umbrella, total: umbrella.price, itemCount: 1, status: 'pending-delivery' },
    { id: 'DEMO-02', createdAt: '6 月 13 日 16:00', preview: nuts, total: nuts.price * 2, itemCount: 2, status: 'pending-receipt' },
    { id: receiptOrderId, createdAt: '6 月 12 日 10:00', preview: drink, total: drink.price * 2 + 300 - 200, itemCount: 2, status: 'completed' },
  ]
}

interface ReceiptProps {
  order: RetailOrderSummary
  onRegister: () => void
  onBack: () => void
}

function ReceiptExample({ order, onRegister, onBack }: ReceiptProps) {
  const [confirming, setConfirming] = useState(false)
  const registered = order.status === 'after-sale'
  const goods = order.preview.price * order.itemCount
  const receipt: RetailReceipt = {
    id: 'DEMO-R01',
    orderId: order.id,
    orderStatus: order.status,
    paymentStatus: 'paid',
    issuedAt: `示例记录 · ${order.createdAt}`,
    lines: [{ id: order.preview.id, product: order.preview, quantity: order.itemCount, total: goods }],
    totals: [
      { id: 'goods', label: '商品金额', amount: goods },
      { id: 'delivery', label: '配送费', amount: 300 },
      { id: 'coupon', label: '轻装补给券', amount: -200 },
    ],
    paidTotal: order.total,
    details: [{ id: 'method', label: '支付来源', value: '本地历史示例，不关联当前购物车。' }],
    grants: { refund: !registered, contact: false, download: false },
    actionReason: registered ? '已在本机登记售后，不代表退款成功。' : '仅演示售后申请，不会退款。商家联系和下载未授权。',
  }
  if (confirming && !registered) {
    return (
      <View className="trip-panel supply-receipt">
        <Text className="trip-title">确认登记模拟售后？</Text>
        <VSpace align="baseline" justify="space-between" wrap>
          <Text>{`示例订单 ${receipt.orderId} · 实付`}</Text>
          <VPrice cents={receipt.paidTotal} />
        </VSpace>
        <Text>只更新本机示例的订单状态，不会提交退款或改变实付金额。</Text>
        <View className="trip-confirm">
          <VButton variant="outline" className="supply-refund-cancel" onClick={() => setConfirming(false)}>取消</VButton>
          <VButton className="supply-refund-confirm" onClick={onRegister}>登记模拟售后</VButton>
        </View>
      </View>
    )
  }
  return (
    <View className="trip-panel supply-receipt">
      <Text className="supply-receipt-note">历史凭证示例 · 不涉及真实交易</Text>
      <RetailReceiptBlock
        receipt={receipt}
        onAction={({ action, receiptId, orderId }) => {
          if (receipt.grants[action] && action === 'refund' && receiptId === receipt.id && orderId === receipt.orderId) {
            setConfirming(true)
          }
        }}
      />
      <VButton className="supply-orders-back" variant="outline" block onClick={onBack}>返回示例订单</VButton>
    </View>
  )
}

interface SupplyOrdersProps {
  orders: readonly RetailOrderSummary[]
  initialReceipt: boolean
  initialStatus?: RetailOrderFilter
  onChange: (orders: RetailOrderSummary[]) => void
  onRebuy: (productId: string) => void
}

const progress = ['待付款', '待发货', '待收货', '已完成']
const stages = { 'pending-payment': 0, 'pending-delivery': 1, 'pending-receipt': 2, 'completed': 3, 'after-sale': 3 }

const statusOptions = retailOrderFilters.filter(option => option.value !== 'all')

function orderScope(orders: readonly RetailOrderSummary[], { statuses, minPrice, maxPrice }: OrderFilterValue) {
  const min = Math.round(minPrice * 100)
  const max = Math.round(maxPrice * 100)
  return orders.filter(order => order.total >= min && order.total <= max
    && (!statuses.length || statuses.includes(order.status)))
}

function filterSummary({ statuses, minPrice, maxPrice }: OrderFilterValue) {
  const parts: string[] = []
  if (statuses.length > 1) {
    parts.push(statusOptions.filter(item => statuses.includes(item.value)).map(item => item.label).join('、'))
  }
  if (minPrice > 0 || maxPrice < 9999) {
    parts.push(`¥${formatRetailMoney(Math.round(minPrice * 100))} 至 ¥${formatRetailMoney(Math.round(maxPrice * 100))}`)
  }
  return parts.join(' · ')
}

export function SupplyOrders({ orders, initialReceipt, initialStatus = 'all', onChange, onRebuy }: SupplyOrdersProps) {
  const [filters, setFilters] = useState<OrderFilterValue>(() => ({
    minPrice: 0,
    maxPrice: 9999,
    statuses: initialStatus === 'all' ? [] : [initialStatus],
  }))
  const [route, setRoute] = useState<'operations' | 'statistics' | 'filters' | { id: string, confirm?: boolean } | undefined>(initialReceipt ? { id: receiptOrderId } : undefined)
  const [notice, setNotice] = useState('')

  function back() { setRoute(undefined) }

  function changeStatus(next: RetailOrderFilter) {
    setFilters({ ...filters, statuses: next === 'all' ? [] : [next] })
    setNotice('')
  }

  function act({ action, order }: RetailOrderIntent) {
    if (action === 'pay') { return }
    if (action === 'rebuy') { onRebuy(order.preview.id); return }
    setRoute({ id: order.id, confirm: action === 'confirm-receipt' })
  }

  if (route === 'filters') {
    return (
      <OrderFilter
        rangeSlider
        statuses={statusOptions}
        initialValue={filters}
        resultCount={draft => orderScope(orders, draft).length}
        onCancel={back}
        onApply={(value) => {
          setFilters(value)
          setNotice('')
          back()
        }}
      />
    )
  }

  const detail = typeof route === 'object' ? route : undefined
  const current = detail && orders.find(order => order.id === detail.id)
  if (current?.id === receiptOrderId) {
    return (
      <ReceiptExample
        order={current}
        onBack={back}
        onRegister={() => {
          onChange(orders.map(order => order === current ? { ...order, status: 'after-sale' } : order))
          setNotice(`${current.id} 已登记模拟售后`)
        }}
      />
    )
  }
  if (current) {
    const confirm = detail?.confirm && current.status === 'pending-receipt'
    return (
      <View className="trip-panel supply-order-detail">
        <Text className="trip-title">{confirm ? '确认模拟收货？' : `示例订单 ${current.id}`}</Text>
        <Text>{confirm ? `订单 ${current.id}` : current.createdAt}</Text>
        <VSpace align="baseline" justify="space-between" wrap>
          <Text>{`${current.preview.name} × ${current.itemCount}`}</Text>
          <VPrice cents={current.total} />
        </VSpace>
        <VSteps items={progress} current={stages[current.status]} />
        <Text>{confirm ? '仅将这条示例订单改为已完成，不影响实际物流。' : '仅展示本地示例，不支持付款或真实物流查询。'}</Text>
        {confirm && (
          <VButton
            className="supply-order-confirm"
            block
            onClick={() => {
              onChange(orders.map(order => order === current ? { ...order, status: 'completed' } : order))
              setNotice(`${current.id} 已确认模拟收货`)
              back()
            }}
          >
            确认模拟收货
          </VButton>
        )}
        <VButton className="supply-orders-back" variant="outline" block onClick={back}>{confirm ? '取消' : '返回示例订单'}</VButton>
      </View>
    )
  }
  const multiple = filters.statuses.length > 1
  const status = multiple ? 'all' : statusOptions.find(item => item.value === filters.statuses[0])?.value ?? 'all'
  const summary = filterSummary(filters)
  const scope = orderScope(orders, filters)
  const onStatusChange = multiple ? undefined : changeStatus
  if (route === 'operations') {
    const label = status === 'all' ? '' : statusOptions.find(option => option.value === status)?.label
    return (
      <OrderOperations
        orders={scope}
        scope={[label, summary].filter(Boolean).join(' · ') || '全部示例订单'}
        onBack={back}
        onShip={(target) => {
          if (target.status !== 'pending-delivery' || !scope.includes(target)) { return }
          onChange(orders.map(order => order === target ? { ...order, status: 'pending-receipt' } : order))
          setNotice(`${target.id} 已模拟发货`)
        }}
      />
    )
  }
  if (route === 'statistics') {
    return (
      <OrderStatistics
        key={status}
        orders={scope}
        status={status}
        summary={summary}
        onStatusChange={onStatusChange}
        onBack={back}
      />
    )
  }
  return (
    <>
      <View className="supply-order-note">仅供演示，不提供付款。离开出行补给后重置。</View>
      <VSpace className="supply-order-tools" justify="space-between" align="center" wrap>
        <VButton className="supply-order-filter-open" variant="outline" size="sm" onClick={() => setRoute('filters')}>筛选订单</VButton>
        <VButton className="supply-statistics-open" variant="outline" size="sm" onClick={() => setRoute('statistics')}>订单统计</VButton>
        <VButton className="supply-operations-open" variant="outline" size="sm" onClick={() => setRoute('operations')}>发货工作台</VButton>
      </VSpace>
      {summary && <View className="supply-order-summary">{summary}</View>}
      {notice && <View className="supply-order-notice">{notice}</View>}
      <RetailOrderList
        title="示例订单"
        orders={scope}
        status={status}
        onStatusChange={onStatusChange}
        onView={order => setRoute({ id: order.id })}
        onAction={act}
        canAct={(_, action) => action !== 'pay'}
      />
    </>
  )
}
