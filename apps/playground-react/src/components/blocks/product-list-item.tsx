// Generated from registry/blocks/product-list/product-list-item.react.tsx; edit the Registry source.
import type { ReactNode } from 'react'
import type { VProductCardProps } from '@varo-ui/react'
import type { ProductListItemData } from './product-list.types'
import { VButton } from '@varo-ui/react'
import { VProductCard } from '@varo-ui/react'
import { VSpace } from '@varo-ui/react'
import { VTag } from '@varo-ui/react'

export interface ProductListItemProps {
  cartDisabled?: boolean
  className?: VProductCardProps['className']
  currency?: string
  extra?: ReactNode
  item: ProductListItemData
  loading?: boolean
  onAddToCart?: (item: ProductListItemData) => void
  onSelect?: (item: ProductListItemData) => void
  viewDisabled?: boolean
}

export function ProductListItem({
  cartDisabled,
  className,
  currency,
  extra,
  item,
  loading,
  onAddToCart,
  onSelect,
  viewDisabled,
}: ProductListItemProps) {
  const soldOut = item.inventory != null && item.inventory <= 0
  const locked = !item.id || loading
  const canView = !locked && !viewDisabled && !!onSelect
  const cartLocked = Boolean(locked || cartDisabled || soldOut)
  const add = onAddToCart && (
    <VButton
      key={`cart:${item.price}:${item.inventory}:${cartLocked}`}
      className="varo-product-list-item__cart"
      size="sm"
      style={{ minHeight: 'var(--varo-ui-button-height-md)' }}
      disabled={cartLocked}
      loading={loading}
      loadingText="加购中…"
      onClick={() => onAddToCart(item)}
    >
      {soldOut ? '已售罄' : '加入购物车'}
    </VButton>
  )
  return (
    <VProductCard
      key={item.id}
      className={className}
      title={item.name}
      src={item.image}
      tag={item.badge ? <VTag tone="primary" size="sm">{item.badge}</VTag> : undefined}
      description={item.description}
      cents={item.price}
      symbol={currency}
      priceTag={item.inventory != null ? `库存 ${item.inventory}` : undefined}
      onClick={canView ? () => onSelect(item) : undefined}
      extra={extra == null
        ? add
        : (
            <VSpace align="center" justify="end" wrap>
              {extra}
              {add}
            </VSpace>
          )}
    />
  )
}
