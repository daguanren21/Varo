// Generated from registry/blocks/product-list/react.tsx; edit the Registry source.
import type { ReactNode } from 'react'
import type { VSpaceProps } from '@varo-ui/react'
import type { ProductListAction, ProductListItemData } from './product-list.types'
import { VCell } from '@varo-ui/react'
import { VEmpty } from '@varo-ui/react'
import { VSpace } from '@varo-ui/react'
import { ProductListItem } from './product-list-item'

export interface ProductListProps {
  action?: ReactNode
  cartDisabled?: (action: ProductListAction) => boolean
  className?: VSpaceProps['className']
  currency?: string
  description?: ReactNode
  emptyAction?: ReactNode
  emptyText?: string
  items?: readonly ProductListItemData[]
  loadingId?: string
  onAddToCart?: (action: ProductListAction) => void
  onSelect?: (action: ProductListAction) => void
  renderAction?: (action: ProductListAction) => ReactNode
  title?: ReactNode
}

export function ProductList({
  action,
  cartDisabled,
  className,
  currency,
  description,
  emptyAction,
  emptyText = '暂无商品',
  items,
  loadingId,
  onAddToCart,
  onSelect,
  renderAction,
  title = '推荐商品',
}: ProductListProps) {
  return (
    <VSpace className={['varo-product-list', className]} direction="vertical" align="stretch" gap={12}>
      {(title != null || description != null || action != null) && (
        <VCell center title={title} subTitle={description} desc={action} />
      )}
      {items?.length
        ? items.map((item, index) => (
            <ProductListItem
              key={item.id}
              item={item}
              cartDisabled={cartDisabled?.({ item, index })}
              currency={currency}
              extra={renderAction?.({ item, index })}
              loading={loadingId === item.id}
              onSelect={onSelect && (selected => onSelect({ index, item: selected }))}
              onAddToCart={onAddToCart && (added => onAddToCart({ index, item: added }))}
            />
          ))
        : <VEmpty size="sm" description={emptyText}>{emptyAction}</VEmpty>}
    </VSpace>
  )
}
