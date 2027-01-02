import type { MetricCategory } from '../../components/blocks/metrics-chart-actions'
import type { RetailOrderFilter } from '../../components/blocks/retail-order-list'
import type { RetailOrderSummary } from '../../lib/retail'
import { VButton } from '@varo-ui/react'
import { View } from '@weapp-vite/react'
import { useState } from 'react'
import { MetricsChart } from '../../components/blocks/metrics-chart'
import { retailOrderFilters } from '../../components/blocks/retail-order-list'
import { SummaryDashboard } from '../../components/blocks/summary-dashboard'
import { formatRetailMoney } from '../../lib/retail'

const periods = retailOrderFilters.map(({ label, value }) => ({ id: value, label }))

interface OrderStatisticsProps {
  orders: readonly RetailOrderSummary[]
  status: RetailOrderFilter
  summary: string
  onStatusChange?: (status: RetailOrderFilter) => void
  onBack: () => void
}

export function OrderStatistics({ orders, status, summary, onStatusChange, onBack }: OrderStatisticsProps) {
  const [selected, setSelected] = useState<string>()
  const categories: MetricCategory[] = []
  let total = 0
  let count = 0
  for (const order of orders) {
    if (status !== 'all' && order.status !== status) { continue }
    total += order.total
    count += order.itemCount
    categories.push({
      id: order.id,
      label: `${order.id} · ${order.preview.name}`,
      value: order.itemCount,
      detail: `${order.createdAt} · 订单金额 ¥${formatRetailMoney(order.total)}`,
    })
  }
  return (
    <View className="trip-panel supply-order-statistics">
      <VButton className="supply-statistics-back" variant="outline" onClick={onBack}>返回示例订单</VButton>
      {summary && <View className="supply-order-summary">{summary}</View>}
      <SummaryDashboard
        title="订单统计"
        periods={onStatusChange ? periods : []}
        period={status}
        metrics={[
          { id: 'count', label: '订单数量', value: `${categories.length} 笔`, context: `共 ${count} 件商品` },
          { id: 'total', label: '订单金额', value: `¥${formatRetailMoney(total)}`, context: '非实付或退款金额' },
        ]}
        summaries={[]}
        onIntent={(intent) => {
          if (intent.action !== 'period') { return }
          const next = periods.find(option => option.id === intent.id)
          if (next && next.id !== status) { onStatusChange?.(next.id) }
        }}
      />
      {categories.length
        ? (
            <MetricsChart
              title="各订单商品件数"
              unit="件"
              items={categories}
              selectedId={selected}
              onIntent={({ id }) => setSelected(id)}
            />
          )
        : <View className="supply-order-note">{summary ? '没有符合条件的订单，请返回调整筛选。' : '当前状态没有示例订单，切换状态可查看其他记录。'}</View>}
    </View>
  )
}
