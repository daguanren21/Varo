// Generated from registry/blocks/retail-checkout/react.tsx; edit the Registry source.
import type { RetailAddressSummary, RetailCartLine } from '../../lib/retail'
import { Text, View } from '@weapp-vite/react'
import { VAddressCard } from '@varo-ui/react'
import { VButton } from '@varo-ui/react'
import { VImage } from '@varo-ui/react'
import { VPrice } from '@varo-ui/react'
import { VPriceBreakdown } from '@varo-ui/react'

interface CheckoutAmounts {
  quantity: number
  subtotal: number
  shipping: number
  discount: number
  total: number
}

export interface RetailCheckoutRequest extends CheckoutAmounts {
  address: RetailAddressSummary
  items: RetailCartLine[]
  invoice?: string
}

export interface RetailCheckoutProps {
  items: readonly RetailCartLine[]
  address?: RetailAddressSummary | null
  subtotal?: number
  shipping?: number
  discount?: number
  discountLabel?: string
  couponCount?: number
  invoice?: string
  title?: string
  tip?: string
  buttonText?: string
  loading?: boolean
  disabled?: boolean
  submitting?: boolean
  error?: string
  onAddress?: () => void
  onCoupon?: () => void
  onInvoice?: () => void
  onView?: (productId: string) => void
  onRetry?: () => void
  onSubmit?: (request: RetailCheckoutRequest) => void
}

const row = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }
const warning = { color: 'var(--varo-ui-danger-text)', fontSize: '14px' }
const optionStyle = { minHeight: '44px', maxWidth: '100%', whiteSpace: 'normal', flex: '1 1 180px' }

function nonnegative(value: number) {
  return Number.isSafeInteger(value) && value >= 0
}

function calculate(items: readonly RetailCartLine[], shipping: number, discount: number, expected?: number): CheckoutAmounts | string {
  if (!items.length) { return '暂无可结算商品' }
  let subtotal = 0
  let quantity = 0
  for (const line of items) {
    const { stock, price } = line.product
    if (!nonnegative(stock) || !Number.isSafeInteger(line.quantity) || line.quantity < 1 || line.quantity > stock) {
      return '商品数量或库存不可用，请返回购物车调整'
    }
    if (!nonnegative(price)) { return '商品价格不可用，请重新核对' }
    quantity += line.quantity
    subtotal += price * line.quantity
  }
  if (!Number.isSafeInteger(quantity) || !Number.isSafeInteger(subtotal)) { return '商品数量或金额超出安全范围' }
  if (expected !== undefined && subtotal !== expected) { return '商品金额已变化，请重新核对' }
  const gross = subtotal + shipping
  if (!nonnegative(shipping) || !nonnegative(discount) || !Number.isSafeInteger(gross) || discount > gross) {
    return '运费或优惠金额不可用，请重新核对'
  }
  return { quantity, subtotal, shipping, discount, total: gross - discount }
}

export function RetailCheckout({
  items,
  address,
  subtotal,
  shipping = 0,
  discount = 0,
  discountLabel = '优惠抵扣',
  couponCount = 0,
  invoice,
  title = '确认订单',
  tip,
  buttonText = '提交订单',
  loading,
  disabled,
  submitting,
  error,
  onAddress,
  onCoupon,
  onInvoice,
  onView,
  onRetry,
  onSubmit,
}: RetailCheckoutProps) {
  if (!nonnegative(couponCount)) { throw new RangeError('RetailCheckout requires a non-negative safe integer couponCount') }
  const ids = new Set<string>()
  const selected = items.filter(({ product, selected }) => {
    if (!product.id.trim() || ids.has(product.id)) { throw new TypeError('RetailCheckout requires unique, non-empty product IDs') }
    ids.add(product.id)
    return selected === true
  })
  const result = calculate(selected, shipping, discount, subtotal)
  const quote = typeof result === 'string' ? undefined : result
  const complete = address?.name?.trim() && address.phone?.trim() && address.detail?.trim()
  const issue = typeof result === 'string' ? result : !complete ? '请选择完整的收货地址' : ''
  const locked = Boolean(loading || submitting || disabled)
  const ready = !locked && !error && !issue && !!onSubmit
  // Old button events must never authorize a replacement address or a new quote.
  const submitKey = ready && address
    ? JSON.stringify([
        address.name,
        address.phone,
        address.detail,
        address.isDefault,
        shipping,
        discount,
        discountLabel,
        invoice,
        selected,
      ])
    : 'blocked'

  function submit() {
    if (!ready || !quote || !address) { return }
    onSubmit({
      ...quote,
      address: { ...address },
      invoice,
      items: selected.map(({ product, quantity }) => ({ product: { ...product, tags: product.tags.slice() }, quantity, selected: true })),
    })
  }

  return (
    <View
      className="varo-retail-checkout"
      onTap={event => event.stopPropagation()}
      style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '12px', lineHeight: 1.5, overflowWrap: 'anywhere' }}
    >
      <Text style={{ fontSize: '20px', fontWeight: 600 }}>{title}</Text>
      {loading && <Text>正在核对订单…</Text>}
      {error && (
        <View style={row}>
          <Text style={warning}>{error}</Text>
          {onRetry && (
            <VButton
              key={`${locked}:${error}`}
              className="varo-retail-checkout__retry"
              variant="outline"
              disabled={locked}
              onClick={() => onRetry()}
            >
              重新加载
            </VButton>
          )}
        </View>
      )}
      <VAddressCard
        name={address?.name}
        phone={address?.phone}
        detail={address?.detail}
        isDefault={address?.isDefault}
        disabled={locked}
        onSelect={onAddress}
        actionText={complete ? '更换地址' : undefined}
        placeholder={onAddress ? '选择收货地址' : '未选择收货地址'}
      />
      {selected.map(({ product, quantity }) => (
        <View key={product.id} className="varo-retail-checkout__item" style={row}>
          {product.image && <VImage src={product.image} alt="" width={52} height={52} radius={8} fit="cover" errorText="暂无图片" />}
          <View style={{ flex: '1 1 110px', minWidth: 0 }}>
            <View style={{ fontWeight: 600 }}>{product.name}</View>
            {nonnegative(product.price) && <VPrice cents={product.price} size="sm" />}
            <Text>{Number.isSafeInteger(quantity) && quantity > 0 ? ` × ${quantity}` : ' 数量无效'}</Text>
          </View>
          {onView && (
            <VButton
              key={locked ? 'locked' : 'view'}
              className="varo-retail-checkout__view"
              variant="text"
              disabled={locked}
              onClick={() => onView(product.id)}
            >
              查看商品
            </VButton>
          )}
        </View>
      ))}
      {(onCoupon || onInvoice || invoice) && (
        <View style={row}>
          {onCoupon && (
            <VButton
              key={`coupon:${locked}:${couponCount}`}
              className="varo-retail-checkout__coupon"
              variant="outline"
              style={optionStyle}
              disabled={locked}
              onClick={() => onCoupon()}
            >
              {`优惠券 · ${couponCount} 张可用`}
            </VButton>
          )}
          {onInvoice
            ? (
                <VButton
                  key={`invoice:${locked}:${invoice ?? ''}`}
                  className="varo-retail-checkout__invoice"
                  variant="outline"
                  style={optionStyle}
                  disabled={locked}
                  onClick={() => onInvoice()}
                >
                  {`发票 · ${invoice || '暂不开具'}`}
                </VButton>
              )
            : invoice && <Text>{`发票 · ${invoice}`}</Text>}
        </View>
      )}
      {quote && (
        <VPriceBreakdown
          title="金额明细"
          items={[
            { id: 'goods', label: `商品金额（${quote.quantity} 件）`, amount: quote.subtotal },
            { id: 'shipping', label: '运费', amount: shipping },
            { id: 'discount', label: discountLabel, amount: -discount },
          ]}
          totalLabel="应付金额"
          totalCents={quote.total}
        />
      )}
      {!loading && issue && <Text className="varo-retail-checkout__issue" style={warning}>{issue}</Text>}
      {tip && <Text style={{ fontSize: '13px', color: 'var(--varo-ui-text-regular)' }}>{tip}</Text>}
      <VButton
        key={submitKey}
        className="varo-retail-checkout__submit"
        block
        disabled={!ready}
        loading={submitting}
        loadingText="正在提交…"
        onClick={submit}
      >
        {buttonText}
      </VButton>
    </View>
  )
}
