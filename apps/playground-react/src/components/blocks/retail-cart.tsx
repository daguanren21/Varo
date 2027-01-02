// Generated from registry/blocks/retail-cart/react.tsx; edit the Registry source.
import type { ReactNode } from 'react'
import type { RetailCartLine } from '../../lib/retail'
import { Text, View } from '@weapp-vite/react'
import { VButton } from '@varo-ui/react'
import { VCartItem } from '@varo-ui/react'
import { VCheckbox } from '@varo-ui/react'
import { VEmpty } from '@varo-ui/react'
import { VSubmitBar } from '@varo-ui/react'

export interface RetailCartCheckout {
  items: RetailCartLine[]
  quantity: number
  subtotal: number
  discount: number
  total: number
}

export interface RetailCartProps {
  items: readonly RetailCartLine[]
  discount?: number
  buttonText?: string
  tip?: string
  children?: ReactNode
  disabled?: boolean
  loading?: boolean
  busy?: boolean
  error?: string
  onSelect?: (change: { productId: string, selected: boolean }) => void
  onSelectAll?: (change: { productIds: string[], selected: boolean }) => void
  onQuantityChange?: (change: { productId: string, quantity: number }) => void
  onRemove?: (productId: string) => void
  onView?: (productId: string) => void
  onCheckout?: (checkout: RetailCartCheckout) => void
  onContinue?: () => void
}

const warning = { color: 'var(--varo-ui-danger-text)', overflowWrap: 'anywhere' }

export function RetailCart({
  items,
  discount = 0,
  buttonText = '去结算',
  tip,
  children,
  disabled,
  loading,
  busy,
  error,
  onSelect,
  onSelectAll,
  onQuantityChange,
  onRemove,
  onView,
  onCheckout,
  onContinue,
}: RetailCartProps) {
  if (!Number.isSafeInteger(discount) || discount < 0) { throw new RangeError('RetailCart requires a non-negative safe integer discount in cents') }
  const ids = new Set<string>()
  const eligible: string[] = []
  const selected: RetailCartLine[] = []
  let unavailable = false
  let count = 0
  let subtotal = 0
  let eligibleSubtotal = 0
  let quantity = 0
  for (const line of items) {
    const { id, price, stock } = line.product
    if (!id.trim() || ids.has(id)) { throw new TypeError('RetailCart requires unique, non-empty product IDs') }
    if (!Number.isSafeInteger(stock) || stock < 0) { throw new RangeError('RetailCart stock must be a non-negative safe integer') }
    ids.add(id)
    count += line.quantity
    if (line.quantity > stock) {
      if (line.selected) { unavailable = true }
      continue
    }
    eligible.push(id)
    const amount = line.quantity * price
    eligibleSubtotal += amount
    if (!line.selected) { continue }
    selected.push(line)
    quantity += line.quantity
    subtotal += amount
  }
  if (!Number.isSafeInteger(count) || !Number.isSafeInteger(subtotal)) {
    throw new RangeError('RetailCart requires safe integer quantities and totals')
  }

  const locked = Boolean(loading || disabled || busy)
  const all = eligible.length > 0 && selected.length === eligible.length
  const bulkOverflow = !Number.isSafeInteger(eligibleSubtotal)
  const canSelectAll = !locked && eligible.length > 0 && !bulkOverflow && !!onSelectAll
  const remainingCents = Number.MAX_SAFE_INTEGER - subtotal
  const remainingUnits = Number.MAX_SAFE_INTEGER - count
  const invalidDiscount = discount > subtotal
  const total = invalidDiscount ? subtotal : subtotal - discount
  const canCheckout = !locked && !error && !invalidDiscount && !unavailable && selected.length > 0 && !!onCheckout
  // A tap for a different basket must not submit the current one, even at the same total.
  const checkoutKey = canCheckout ? JSON.stringify([discount, selected]) : 'locked'

  function checkout() {
    if (!canCheckout) { return }
    onCheckout({
      items: selected.map(({ product, quantity }) => ({ product: { ...product, tags: product.tags.slice() }, quantity, selected: true })),
      quantity,
      subtotal,
      discount,
      total,
    })
  }

  return (
    <View className="varo-retail-cart" onTap={event => event.stopPropagation()}>
      <View style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <Text style={{ fontSize: '20px', fontWeight: 600 }}>{`购物车 ${count} 件`}</Text>
        <VCheckbox
          key={canSelectAll ? JSON.stringify([eligible, selected.map(line => line.product.id)]) : 'locked'}
          className="varo-retail-cart__all"
          label="全选"
          checked={all}
          indeterminate={selected.length > 0 && !all}
          disabled={!canSelectAll}
          onChange={next => onSelectAll?.({ productIds: eligible.slice(), selected: next })}
        />
      </View>
      {loading && <View>正在加载购物车…</View>}
      {busy && <View>正在处理请求…</View>}
      {error && <View style={warning}>{error}</View>}
      {!loading && !items.length && (
        <VEmpty size="sm" description="购物车还是空的">
          {onContinue && (
            <VButton
              key={locked ? 'locked' : 'continue'}
              className="varo-retail-cart__continue"
              variant="outline"
              disabled={locked}
              onClick={() => onContinue()}
            >
              继续选购
            </VButton>
          )}
        </VEmpty>
      )}
      {items.map(({ product, quantity, selected }) => {
        const { id, name, image, price, stock, description } = product
        // Short rows aren't in the subtotal yet. Correcting one adds its entire new amount.
        const canCorrect = !selected || quantity <= stock || stock * price <= remainingCents
        const canSelect = selected || quantity * price <= remainingCents
        const extraUnits = selected && price ? Math.min(remainingUnits, Math.floor(remainingCents / price)) : remainingUnits
        const limit = Math.min(stock, quantity + extraUnits)
        return (
          <VCartItem
            key={id}
            productId={id}
            title={name}
            src={image}
            description={description}
            cents={price}
            stock={limit}
            quantity={quantity}
            selected={selected}
            disabled={locked}
            onSelect={canSelect && onSelect ? next => onSelect({ productId: id, selected: next }) : undefined}
            onQuantityChange={canCorrect && onQuantityChange ? next => onQuantityChange({ productId: id, quantity: next }) : undefined}
            onView={onView && (() => onView(id))}
            onRemove={onRemove && (() => onRemove(id))}
          />
        )
      })}
      {children}
      {unavailable && <View style={warning}>已选商品中有库存不足或售罄的商品，未计入合计。请调整数量、取消勾选或移除。</View>}
      {bulkOverflow && <View style={warning}>全部商品的金额超出安全范围，请减少数量或分开结算。</View>}
      {invalidDiscount && <View style={warning}>优惠金额超过商品小计，请调整优惠。</View>}
      <VSubmitBar
        key={checkoutKey}
        cents={total}
        label={invalidDiscount ? '商品小计' : '合计'}
        tip={`已选 ${quantity} 件${tip ? ` · ${tip}` : ''}`}
        buttonText={buttonText}
        disabled={!canCheckout}
        onSubmit={checkout}
      />
    </View>
  )
}
