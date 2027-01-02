// Generated from registry/blocks/retail-comparison/react.tsx; edit the Registry source.
import type { RetailComparisonEntry, RetailComparisonField } from './retail-comparison.types'
import { Text, View } from '@weapp-vite/react'
import { Fragment } from 'react'
import { VButton } from '@varo-ui/react'
import { VEmpty } from '@varo-ui/react'
import { VPrice } from '@varo-ui/react'
import { VSpace } from '@varo-ui/react'
import { RETAIL_COMPARISON_LIMIT } from './retail-comparison.types'

export interface RetailComparisonProps {
  items: readonly RetailComparisonEntry[]
  fields: readonly RetailComparisonField[]
  onView?: (productId: string) => void
  onRemove?: (productId: string) => void
  loading?: boolean
  disabled?: boolean
  busy?: boolean
  error?: string
}

const hasOwn = Object.prototype.hasOwnProperty
const sectionStyle = { paddingBottom: '12px', borderBottom: '1px solid var(--varo-ui-border-lighter)' }

export function RetailComparison({ items, fields, onView, onRemove, loading, disabled, busy, error }: RetailComparisonProps) {
  const fieldIds = new Set<string>()
  for (const { id } of fields) {
    if (!id.trim() || fieldIds.has(id)) { throw new TypeError('RetailComparison requires unique, non-empty field IDs') }
    fieldIds.add(id)
  }
  const productIds = new Set<string>()
  const blocked = loading || disabled || busy
  const overLimit = items.length > RETAIL_COMPARISON_LIMIT

  return (
    <VSpace className="varo-retail-comparison" direction="vertical" align="stretch" gap={12} style={{ wordBreak: 'break-all' }}>
      <View style={{ fontSize: '20px', fontWeight: 600 }}>商品比较</View>
      {loading && <Text>正在加载比较…</Text>}
      {busy && <Text>正在处理比较请求…</Text>}
      {error && <Text style={{ color: 'var(--varo-ui-danger-text)' }}>{error}</Text>}
      {overLimit && (
        <Text className="varo-retail-comparison__overflow" style={{ color: 'var(--varo-ui-danger-text)' }}>
          {`已选 ${items.length} 件，最多比较 ${RETAIL_COMPARISON_LIMIT} 件。请移出 ${items.length - RETAIL_COMPARISON_LIMIT} 件后查看对比结果。`}
        </Text>
      )}
      {!loading && !items.length && (
        <VEmpty size="sm" title="暂无比较商品" description={`由应用选择最多 ${RETAIL_COMPARISON_LIMIT} 件商品`} />
      )}
      {items.map((item, index) => {
        const { id, name, price } = item.product
        if (!id.trim() || productIds.has(id)) { throw new TypeError('RetailComparison requires unique, non-empty product IDs') }
        productIds.add(id)
        const locked = blocked || item.disabled || item.busy
        const canView = !locked && item.canView === true && typeof onView === 'function'
        const canRemove = !locked && item.canRemove === true && typeof onRemove === 'function'
        return (
          <VSpace key={id} className="varo-retail-comparison__item" wrap align="center" gap={8} style={sectionStyle}>
            <Text style={{ flex: '1 1 60%', minWidth: 0, fontWeight: 600 }}>{name}</Text>
            <VPrice cents={price} style={{ minWidth: '32%', textAlign: 'right' }} />
            {item.reason && <Text className="varo-retail-comparison__reason" style={{ width: '100%' }}>{item.reason}</Text>}
            <Fragment key={JSON.stringify([index, name, price, canView, canRemove])}>
              <VButton
                className="varo-retail-comparison__view"
                size="sm"
                variant="outline"
                style={{ minHeight: '44px' }}
                disabled={!canView}
                onClick={(event) => {
                  event.stopPropagation()
                  if (canView) { onView(id) }
                }}
              >
                查看商品
              </VButton>
              <VButton
                className="varo-retail-comparison__remove"
                size="sm"
                variant="outline"
                style={{ minHeight: '44px' }}
                disabled={!canRemove}
                onClick={(event) => {
                  event.stopPropagation()
                  if (canRemove) { onRemove(id) }
                }}
              >
                移出比较
              </VButton>
            </Fragment>
          </VSpace>
        )
      })}
      {items.length > 0 && !overLimit && fields.map(field => (
        <VSpace key={field.id} className="varo-retail-comparison__field" direction="vertical" align="stretch" gap={8} style={sectionStyle}>
          <Text style={{ fontWeight: 600 }}>{field.label}</Text>
          {items.map(({ product, values }) => {
            const value = hasOwn.call(values, field.id) ? values[field.id] : undefined
            return (
              <VSpace key={product.id} direction="vertical" align="stretch" gap={4}>
                <Text style={{ color: 'var(--varo-ui-text-regular)' }}>{product.name}</Text>
                <Text className="varo-retail-comparison__value" style={{ whiteSpace: 'pre-wrap' }}>{value ?? '未提供'}</Text>
              </VSpace>
            )
          })}
        </VSpace>
      ))}
      {items.length > 0 && !fields.length && !loading && <Text>暂无比较字段</Text>}
    </VSpace>
  )
}
