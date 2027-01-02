import type { MobileOperationsProps, OperationFilters, OperationRecord, OperationsIntent } from '../../components/blocks/mobile-operations-actions'
import type { RetailOrderSummary } from '../../lib/retail'
import { VButton } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { MobileOperations } from '../../components/blocks/mobile-operations'
import { operationsIntentAllowed } from '../../components/blocks/mobile-operations-actions'
import { retailOrderFilters } from '../../components/blocks/retail-order-list'
import { formatRetailMoney } from '../../lib/retail'

const pageSize = 2
const statuses = [
  { id: '', label: '全部状态' },
  { id: 'pending-delivery', label: '待发货' },
  { id: 'pending-receipt', label: '待收货' },
]
const categories = [{ id: '', label: '全部件数' }, { id: 'single', label: '单件' }, { id: 'multiple', label: '多件' }]
const statusLabels = new Map(retailOrderFilters.map(option => [option.value, option.label]))

type Review = 'required' | 'checked' | 'shipped'
const revisions = { required: 1, checked: 2, shipped: 3 }

function quantity(order: RetailOrderSummary) {
  return order.itemCount === 1 ? 'single' : 'multiple'
}

function shipment(order: RetailOrderSummary, review?: Review): OperationRecord {
  const pending = order.status === 'pending-delivery'
  const checked = review === 'checked' || review === 'shipped'
  return {
    id: order.id,
    revision: review ? revisions[review] : 0,
    canView: true,
    title: `${order.id} · ${order.preview.name}`,
    summary: `${order.itemCount} 件 · ¥${formatRetailMoney(order.total)}`,
    status: order.status,
    statusLabel: statusLabels.get(order.status)!,
    category: quantity(order),
    detail: pending ? '请核对商品和数量。模拟发货只会更新本地示例订单。' : '此订单无需发货。',
    fields: [
      { id: 'time', label: '下单时间', value: order.createdAt },
      { id: 'goods', label: '商品', value: `${order.preview.name} × ${order.itemCount}` },
    ],
    error: review === 'required' ? '请先核对商品，再模拟发货。' : undefined,
    actions: [
      { id: 'check', kind: 'mutate', label: checked ? '商品已核对' : '核对商品', allowed: pending, completed: checked },
      {
        id: 'ship',
        kind: 'approve',
        label: '模拟发货',
        allowed: pending,
        completed: review === 'shipped',
        reason: pending ? undefined : '仅待发货订单可操作。',
      },
    ],
  }
}

interface OrderOperationsProps {
  orders: readonly RetailOrderSummary[]
  scope: string
  onShip: (order: RetailOrderSummary) => void
  onBack: () => void
}

export function OrderOperations({ orders, scope, onShip, onBack }: OrderOperationsProps) {
  const [filters, setFilters] = useState<OperationFilters>({ search: '', status: '', category: '' })
  const [selected, setSelected] = useState('')
  const [page, setPage] = useState(1)
  const [reviews, setReviews] = useState(() => new Map<string, Review>())
  const [notice, setNotice] = useState('')
  const search = filters.search.trim().toLowerCase()
  const matches = orders.filter(order => (!filters.status || order.status === filters.status)
    && (!filters.category || quantity(order) === filters.category)
    && (!search || `${order.id} ${order.preview.name}`.toLowerCase().includes(search)))
  const current = Math.min(page, Math.max(1, Math.ceil(matches.length / pageSize)))
  const slice = matches.slice((current - 1) * pageSize, current * pageSize)
  const workspace: MobileOperationsProps = {
    items: slice.map(order => shipment(order, reviews.get(order.id))),
    statuses,
    categories,
    filters,
    page: current,
    total: matches.length,
    pageSize,
    selectedId: slice.some(order => order.id === selected) ? selected : '',
  }

  function decide(intent: OperationsIntent) {
    if (!operationsIntentAllowed(workspace, intent)) { return }
    switch (intent.type) {
      case 'close': setSelected(''); return
      case 'select': setSelected(intent.id); setNotice(''); return
      case 'filter': setFilters(intent.filters); setPage(1); setSelected(''); setNotice(''); return
      case 'page': setPage(intent.page); setSelected(''); setNotice(''); return
    }
    const order = slice.find(item => item.id === intent.id)
    if (!order || order.status !== 'pending-delivery') { return }
    const state = reviews.get(order.id)
    if (intent.actionId === 'check') {
      setReviews(new Map(reviews).set(order.id, 'checked'))
      return
    }
    if (intent.actionId !== 'ship' || intent.kind !== 'approve') { return }
    if (state !== 'checked') {
      if (state !== 'required') { setReviews(new Map(reviews).set(order.id, 'required')) }
      return
    }
    onShip(order)
    setReviews(new Map(reviews).set(order.id, 'shipped'))
    setNotice(`${order.id} 已模拟发货，状态变为待收货。`)
  }

  return (
    <View className="trip-panel supply-operations">
      <VButton className="supply-operations-back" variant="outline" onClick={onBack}>返回示例订单</VButton>
      <Text className="trip-title">发货工作台</Text>
      <Text className="supply-order-note">{`范围：${scope}。仅本地演练，不会实际发货或扣款。`}</Text>
      {notice && <Text className="supply-order-notice">{notice}</Text>}
      <MobileOperations {...workspace} title="" onIntent={decide} />
    </View>
  )
}
