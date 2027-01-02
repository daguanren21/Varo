// Generated from registry/blocks/retail-wishlist/react.tsx; edit the Registry source.
import type { ReactNode } from 'react'
import type { RetailWishlistEntry } from './retail-wishlist.types'
import { Text, View } from '@weapp-vite/react'
import { Fragment } from 'react'
import { VEmpty } from '@varo-ui/react'
import { VFavorite } from '@varo-ui/react'
import { VSpace } from '@varo-ui/react'
import { ProductListItem } from './product-list-item'

export interface RetailWishlistProps {
  readonly items: readonly RetailWishlistEntry[]
  onAddToCart?: (productId: string) => void
  onView?: (productId: string) => void
  onRemove?: (productId: string) => void
  disabled?: boolean
  loading?: boolean
  busy?: boolean
  error?: string
  title?: ReactNode
  emptyAction?: ReactNode
}

export function RetailWishlist({
  items,
  onAddToCart,
  onView,
  onRemove,
  disabled,
  loading,
  busy,
  error,
  title = '商品收藏',
  emptyAction,
}: RetailWishlistProps) {
  const ids = new Set<string>()
  const blocked = disabled || loading || busy
  return (
    <VSpace className="varo-retail-wishlist" direction="vertical" align="stretch" gap={12} style={{ wordBreak: 'break-all' }}>
      {title != null && <View style={{ fontSize: '20px', fontWeight: 600 }}>{title}</View>}
      {loading && <Text>正在加载收藏…</Text>}
      {busy && <Text>正在处理收藏请求…</Text>}
      {error && <Text style={{ color: 'var(--varo-ui-danger-text)' }}>{error}</Text>}
      {!loading && !items.length && (
        <VEmpty size="sm" title="暂无收藏" description="收藏的商品会显示在这里">{emptyAction}</VEmpty>
      )}
      {items.map((item) => {
        const { id, name, image, price, stock, description, tags } = item.product
        if (!id.trim() || ids.has(id)) { throw new TypeError('RetailWishlist requires unique, non-empty product IDs') }
        ids.add(id)
        const locked = blocked || item.disabled || item.busy
        const canView = !locked && item.canView === true && !!onView
        const canRemove = !locked && item.canRemove === true && !!onRemove
        const canAddToCart = !locked && item.canAddToCart === true && stock > 0 && !!onAddToCart
        return (
          <Fragment key={id}>
            <ProductListItem
              className="varo-retail-wishlist__item"
              item={{ id, name, image, price, inventory: stock, description, badge: tags.join(' · ') }}
              onSelect={canView ? () => onView(id) : undefined}
              cartDisabled={!canAddToCart}
              onAddToCart={() => { if (canAddToCart) { onAddToCart(id) } }}
              extra={(
                <VFavorite
                  className="varo-retail-wishlist__remove"
                  checked
                  checkedText="移出收藏"
                  disabled={!canRemove}
                  loading={item.busy}
                  onChange={canRemove ? () => onRemove(id) : undefined}
                />
              )}
            />
            {item.reason && <Text className="varo-retail-wishlist__reason">{item.reason}</Text>}
          </Fragment>
        )
      })}
    </VSpace>
  )
}
