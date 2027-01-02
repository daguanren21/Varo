// Generated from registry/blocks/retail-product-detail/react.tsx; edit the Registry source.
import type { ReactNode } from 'react'
import type { RetailProduct } from '../../lib/retail'
import type { VGoodsNavAction } from '@varo-ui/react'
import type { ProductGalleryImage } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { VButton } from '@varo-ui/react'
import { VGoodsNav } from '@varo-ui/react'
import { VInputNumber } from '@varo-ui/react'
import { VPrice } from '@varo-ui/react'
import { VProductGallery } from '@varo-ui/react'

export interface RetailProductAction {
  product: RetailProduct
  quantity: number
}

export interface RetailProductDetailProps {
  product: RetailProduct
  quantity: number
  inCart?: number
  cartCount?: number
  images?: readonly ProductGalleryImage[]
  titleAction?: ReactNode
  children?: ReactNode
  buyText?: string
  loading?: boolean
  busy?: boolean
  disabled?: boolean
  error?: string
  onBack?: () => void
  onCart?: () => void
  onQuantityChange?: (quantity: number) => void
  onAdd?: (action: RetailProductAction) => void
  onBuy?: (action: RetailProductAction) => void
}

const row = { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', justifyContent: 'space-between' }
const warning = { color: 'var(--varo-ui-danger-text)' }

function checkCount(name: string, value: number) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`RetailProductDetail requires a non-negative safe integer for ${name}`)
  }
}

export function RetailProductDetail({
  product,
  quantity,
  inCart = 0,
  cartCount = 0,
  images,
  titleAction,
  children,
  buyText = '立即购买',
  loading,
  busy,
  disabled,
  error,
  onBack,
  onCart,
  onQuantityChange,
  onAdd,
  onBuy,
}: RetailProductDetailProps) {
  const { id, name, description, image, price, linePrice, tags, stock } = product
  if (!id.trim()) { throw new TypeError('RetailProductDetail requires a non-empty product ID') }
  checkCount('price', price)
  checkCount('linePrice', linePrice)
  checkCount('stock', stock)
  checkCount('inCart', inCart)
  checkCount('cartCount', cartCount)
  const remaining = Math.max(0, stock - inCart)
  const valid = Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= remaining
  const correction = Number.isSafeInteger(quantity) && quantity > remaining ? remaining : 1
  const locked = Boolean(disabled || loading || busy)
  const editable = !locked && !!onQuantityChange
  const blocked = locked || !valid
  // Only purchase intents depend on the current quote; cart navigation stays live.
  const offer = blocked ? 'blocked' : JSON.stringify([product, inCart, quantity])
  const addId = `add:${offer}`
  const actions: VGoodsNavAction[] = []
  if (onAdd) { actions.push({ id: addId, text: '加入购物车', variant: 'outline', disabled: blocked }) }
  if (onBuy) { actions.push({ id: `buy:${offer}:${buyText}`, text: buyText, disabled: blocked }) }

  function change(next: number) {
    if (editable && Number.isSafeInteger(next) && next >= 1 && next <= remaining && next !== quantity) {
      onQuantityChange(next)
    }
  }

  return (
    <View
      key={id}
      className="varo-retail-product-detail"
      onTap={event => event.stopPropagation()}
      style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '10px', wordBreak: 'break-all', lineHeight: 1.5 }}
    >
      {onBack && (
        <VButton className="varo-retail-product-detail__back" variant="text" style={{ justifySelf: 'start' }} onClick={() => onBack()}>
          返回
        </VButton>
      )}
      <VProductGallery height={168} images={images ?? (image ? [{ id, src: image, alt: name }] : [])} />
      <View style={row}>
        <Text style={{ fontWeight: 600, fontSize: '20px', minWidth: 0 }}>{name}</Text>
        {titleAction}
      </View>
      <View style={{ ...row, justifyContent: 'flex-start', alignItems: 'baseline' }}>
        <VPrice cents={price} size="lg" />
        {linePrice > price && <VPrice cents={linePrice} size="sm" line />}
        {tags.length > 0 && <Text style={{ fontSize: '13px', color: 'var(--varo-ui-text-regular)' }}>{tags.join(' · ')}</Text>}
      </View>
      {description && <Text style={{ whiteSpace: 'pre-wrap', color: 'var(--varo-ui-text-regular)' }}>{description}</Text>}
      {remaining === 0
        ? (
            <Text>{stock === 0 ? '已售罄' : '已达库存上限，可在购物车调整数量'}</Text>
          )
        : (
            <View style={row}>
              <Text>{`还可加购 ${remaining} 件`}</Text>
              {valid
                ? (
                    <VInputNumber
                      className="varo-retail-product-detail__quantity"
                      value={quantity}
                      min={1}
                      max={remaining}
                      disabled={!editable}
                      onChange={change}
                    />
                  )
                : (
                    <>
                      <Text style={warning}>{`购买数量 ${quantity} 无效，请选择 1 至 ${remaining} 件`}</Text>
                      {onQuantityChange && (
                        <VButton
                          key={`${quantity}:${correction}:${editable}`}
                          className="varo-retail-product-detail__correct"
                          variant="outline"
                          disabled={!editable}
                          onClick={() => change(correction)}
                        >
                          {`改为 ${correction} 件`}
                        </VButton>
                      )}
                    </>
                  )}
            </View>
          )}
      {children}
      {loading && <Text>正在加载商品…</Text>}
      {busy && <Text>正在处理请求…</Text>}
      {error && <Text style={warning}>{error}</Text>}
      <VGoodsNav
        options={onCart && [{ id: 'cart', text: '购物车', icon: 'cart', badge: cartCount, showZero: true }]}
        actions={actions}
        onSelect={() => onCart?.()}
        onAction={({ item }) => {
          if (blocked) { return }
          const request = item.id === addId ? onAdd : onBuy
          request?.({ product: { ...product, tags: tags.slice() }, quantity })
        }}
      />
    </View>
  )
}
