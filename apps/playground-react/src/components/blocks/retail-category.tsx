// Generated from registry/blocks/retail-category/react.tsx; edit the Registry source.
import type { ReactNode } from 'react'
import type { RetailProduct } from '../../lib/retail'
import { Text, View } from '@weapp-vite/react'
import { VButton } from '@varo-ui/react'
import { VCheckbox } from '@varo-ui/react'
import { VEmpty } from '@varo-ui/react'
import { ProductListItem } from './product-list-item'

export interface RetailCategoryOption {
  id: string
  label: string
  disabled?: boolean
}

export interface RetailCategoryProps {
  products: readonly RetailProduct[]
  categories?: readonly RetailCategoryOption[]
  activeIds?: readonly string[]
  onActiveIdsChange?: (next: string[]) => void
  onView?: (id: string) => void
  canView?: (id: string) => boolean
  onAddToCart?: (id: string) => void
  canAddToCart?: (id: string) => boolean
  busyId?: string
  loading?: boolean
  disabled?: boolean
  error?: string
  onRetry?: () => void
  title?: ReactNode
  renderToolbar?: (visibleCount: number) => ReactNode
  renderAction?: (id: string) => ReactNode
  emptyText?: string
  emptyAction?: ReactNode
}

const layout = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '12px', lineHeight: 1.5, overflowWrap: 'anywhere' }
const choices = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 14px' }

export function RetailCategory({
  products,
  categories = [],
  activeIds = [],
  onActiveIdsChange,
  onView,
  canView,
  onAddToCart,
  canAddToCart,
  busyId,
  loading,
  disabled,
  error,
  onRetry,
  title = '商品分类',
  renderToolbar,
  renderAction,
  emptyText = '暂无商品',
  emptyAction,
}: RetailCategoryProps) {
  const active = new Set(activeIds)
  const options = new Set<string>()
  for (const { id, label } of categories) {
    if (!id.trim() || options.has(id) || !label.trim()) { throw new TypeError('RetailCategory requires unique category IDs and non-empty labels') }
    options.add(id)
  }
  if (active.size !== activeIds.length || activeIds.some(id => !options.has(id))) {
    throw new TypeError('RetailCategory requires unique, known activeIds')
  }

  const locked = Boolean(disabled || loading)
  const editable = !locked && !!onActiveIdsChange
  const ids = new Set<string>()
  const cards = []
  for (const { id, category, name, price, stock, image, description, tags } of products) {
    if (!id.trim() || ids.has(id) || !name.trim()) { throw new TypeError('RetailCategory requires unique product IDs and non-empty names') }
    ids.add(id)
    if (!Number.isSafeInteger(price) || price < 0 || !Number.isSafeInteger(stock) || stock < 0) {
      throw new RangeError('RetailCategory requires non-negative safe integer prices in cents and stock')
    }
    if (active.size && !active.has(category)) { continue }
    const busy = id === busyId
    const available = !locked && !busy
    const viewable = available && onView && (canView === undefined || canView(id) === true)
    const purchasable = available && !error && stock > 0 && onAddToCart && (canAddToCart === undefined || canAddToCart(id) === true)
    cards.push(
      <ProductListItem
        key={JSON.stringify([id, category, name, price, stock])}
        item={{ id, name, price, inventory: stock, image, description, badge: tags.join(' · ') }}
        loading={busy}
        extra={renderAction?.(id)}
        cartDisabled={!purchasable}
        onSelect={viewable ? () => onView(id) : undefined}
        onAddToCart={onAddToCart && (() => onAddToCart(id))}
      />,
    )
  }

  return (
    <View className="varo-retail-category" style={layout} onTap={event => event.stopPropagation()}>
      {title != null && <View style={{ fontSize: '18px', fontWeight: 600 }}>{title}</View>}
      {categories.length > 0 && (
        <View key={JSON.stringify([activeIds, editable])} className="varo-retail-category__choices" style={choices}>
          {categories.map(({ id, label, disabled }) => (
            <VCheckbox
              key={JSON.stringify([id, label, disabled])}
              className="varo-retail-category__option"
              label={label}
              checked={active.has(id)}
              disabled={!editable || disabled}
              value={id}
              onChange={checked => onActiveIdsChange?.(checked ? [...activeIds, id] : activeIds.filter(value => value !== id))}
            />
          ))}
          {active.size > 0 && onActiveIdsChange && (
            <VButton
              className="varo-retail-category__clear"
              variant="text"
              style={{ padding: 0, fontSize: '14px' }}
              disabled={locked}
              onClick={() => onActiveIdsChange([])}
            >
              清除分类
            </VButton>
          )}
        </View>
      )}
      {renderToolbar?.(cards.length)}
      {loading && <Text>正在加载商品…</Text>}
      {error && (
        <View>
          <View style={{ color: 'var(--varo-ui-danger-text)' }}>{error}</View>
          {onRetry && (
            <VButton key={`${error}:${locked}`} className="varo-retail-category__retry" variant="outline" disabled={locked} onClick={() => onRetry()}>
              重新加载
            </VButton>
          )}
        </View>
      )}
      {!cards.length && !loading && !error && <VEmpty size="sm" description={emptyText}>{emptyAction}</VEmpty>}
      {cards}
    </View>
  )
}
