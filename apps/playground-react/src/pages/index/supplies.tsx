import type { Dispatch, SetStateAction } from 'react'
import type { RetailCartCheckout } from '../../components/blocks/retail-cart'
import type { RetailCartLine, RetailProduct } from '../../lib/retail'
import type { SupplyPreferences } from './member'
import type { ReviewSession } from './reviews'
import type { SupplyDestination } from './supply-data'
import {
  useSearchHistory,
  VButton,
  VCheckboxGroup,
  VCompareBar,
  VDrawer,
  VFavorite,
  VPrice,
  VPriceBreakdown,
  VSearchSuggestions,
  VSpace,
} from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { RetailCart } from '../../components/blocks/retail-cart'
import { RetailComparison } from '../../components/blocks/retail-comparison'
import { RETAIL_COMPARISON_LIMIT } from '../../components/blocks/retail-comparison.types'
import { RetailCoupons } from '../../components/blocks/retail-coupons'
import { RetailHome } from '../../components/blocks/retail-home'
import { RetailProductDetail } from '../../components/blocks/retail-product-detail'
import { RetailWishlist } from '../../components/blocks/retail-wishlist'
import { normalizeRetailProduct } from '../../lib/retail'
import { SupplyCheckout } from './checkout'
import { SupplyMember } from './member'
import { createSupplyOrders, SupplyOrders } from './orders'
import { ProductReviews } from './reviews'
import { initialDestinations, offers } from './supply-data'
import { categories, defaultFilters, selectSupplies, SupplyFilters } from './supply-filters'

function illustration(background: string, art: string) {
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<rect width="100" height="100" fill="${background}"/><ellipse cx="50" cy="86" rx="28" ry="4" fill="#193c42" opacity=".12"/>${art}</svg>`)}`
}

const products = [
  {
    id: 'lime',
    name: '青柠气泡水',
    category: 'drink',
    badge: '无糖',
    price: 650,
    inventory: 2,
    description: '330 mL / 罐',
    detail: '铝罐开封后不能再密封，适合在休息站喝完再上车。',
    closeup: illustration('#dcf5e8', `<circle cx="50" cy="49" r="36" fill="#669c91"/>
<circle cx="50" cy="48" r="33" fill="#cbdfda" stroke="#f6fffb" stroke-width="2"/>
<ellipse cx="50" cy="62" rx="15" ry="12" fill="#184e44"/>
<rect x="41" y="26" width="18" height="34" rx="9" fill="#f6fffb" stroke="#669c91" stroke-width="2"/>
<circle cx="50" cy="36" r="5" fill="#87afa8"/><circle cx="50" cy="49" r="3" fill="#669c91"/>`),
    caption: '易拉罐开口 · 开封后不能再密封',
    image: illustration('#dcf5e8', `<rect x="30" y="17" width="40" height="69" rx="8" fill="#19997a"/>
<path d="M34 17h32M34 85h32" stroke="#407475" stroke-width="4" stroke-linecap="round"/>
<circle cx="50" cy="52" r="16" fill="#fffdd5"/><circle cx="50" cy="52" r="13" fill="#c4df52"/>
<path d="M50 38v28M38 45l24 14m0-14L38 59" stroke="#fffdd5" stroke-width="2"/>
<g fill="#fff"><circle cx="40" cy="28" r="3"/><circle cx="59" cy="32" r="2"/><circle cx="55" cy="75" r="3"/></g>`),
  },
  {
    id: 'nuts',
    name: '山野坚果包',
    category: 'snack',
    badge: '独立装',
    price: 880,
    inventory: 4,
    description: '45 g / 袋',
    detail: '内含腰果、扁桃仁和蔓越莓干。对坚果过敏请勿食用。',
    closeup: illustration('#fff1d4', `<circle cx="50" cy="49" r="37" fill="#fffcf4" stroke="#ffd499" stroke-width="4"/>
<path d="M25 58Q21 38 43 27Q53 55 25 58M47 78Q39 60 57 48Q67 64 47 78" fill="#ae622e"/>
<path d="M60 28q18 2 9 15l-5 3" stroke="#e9ae60" stroke-width="11" stroke-linecap="round" fill="none"/>
<g fill="#ac4050"><circle cx="33" cy="66" r="7"/><circle cx="50" cy="39" r="6"/><circle cx="70" cy="60" r="8"/></g>`),
    caption: '腰果、扁桃仁和蔓越莓干',
    image: illustration('#fff1d4', `<path d="M22 19h56l-4 31 4 34H22l4-34z" fill="#f2a34b"/>
<path d="M23 26h54M23 78h54" stroke="#bd5534" stroke-width="4"/>
<circle cx="50" cy="52" r="21" fill="#fff9df"/><path d="M40 66q-14-14 5-27 12 17-5 27" fill="#bd6337"/>
<path d="M54 45q14 0 6 14l-5 3" stroke="#e9ae60" stroke-width="9" stroke-linecap="round" fill="none"/>
<circle cx="52" cy="53" r="4" fill="#b44144"/>`),
  },
  {
    id: 'umbrella',
    name: '口袋晴雨伞',
    category: 'gear',
    badge: '轻量',
    price: 3990,
    inventory: 0,
    description: '190 g / 把',
    detail: '收起后长 17 厘米，附防水伞套，可放进背包侧袋。',
    closeup: illustration('#e1efff', `<g transform="rotate(28 50 50)"><path d="M50 28V15c0-11 15-10 14 0" fill="none" stroke="#274d6a" stroke-width="5" stroke-linecap="round"/>
<rect x="37" y="23" width="26" height="63" rx="9" fill="#3982bf"/><rect x="42" y="27" width="6" height="54" rx="3" fill="#84c9ec"/>
<rect x="35" y="43" width="30" height="12" rx="3" fill="#274d6a"/><circle cx="57" cy="49" r="3" fill="#fff"/></g>`),
    caption: '收纳长 17 厘米 · 附防水伞套',
    image: illustration('#e1efff', `<path d="M50 15v58a9 9 0 0 0 18 0" stroke="#274d6a" stroke-width="5" stroke-linecap="round" fill="none"/>
<path d="M12 56a38 36 0 0 1 76 0q-12-11-24 0H36q-12-11-24 0" fill="#3982bf"/>
<path d="M36 56q0-26 14-36 14 10 14 36-14-11-28 0" fill="#84c9ec"/>`),
  },
]

function productIndex(id: string) {
  return products.findIndex(product => product.id === id)
}

const comparisonFields = [
  { id: 'spec', label: '规格' },
  { id: 'stock', label: '库存' },
  { id: 'detail', label: '使用提示' },
]

interface ComparisonProps {
  ids: readonly string[]
  onChange: (ids: string[]) => void
  onView: (id: string) => void
}

function SupplyComparison({ ids, onChange, onView }: ComparisonProps) {
  const [showResults, setShowResults] = useState(false)
  const selected = ids.map(id => products[productIndex(id)])
  const remove = (id: string) => onChange(ids.filter(value => value !== id))

  if (showResults) {
    return (
      <>
        <VButton className="supply-compare-edit" variant="text" onClick={() => setShowResults(false)}>重新选择</VButton>
        <RetailComparison
          items={selected.map(item => ({
            product: normalizeRetailProduct({ ...item, stock: item.inventory }),
            values: { spec: item.description, stock: item.inventory ? `${item.inventory} 件` : '已售罄', detail: item.detail },
            canView: true,
            canRemove: true,
          }))}
          fields={comparisonFields}
          onView={onView}
          onRemove={remove}
        />
      </>
    )
  }

  return (
    <>
      <Text className="trip-title">选择比较商品</Text>
      <Text className="trip-note">{`请选择 2 至 ${RETAIL_COMPARISON_LIMIT} 件商品，售罄商品也能比较。`}</Text>
      <VCheckboxGroup<string>
        className="supply-compare-options"
        value={ids}
        max={RETAIL_COMPARISON_LIMIT}
        onChange={onChange}
        options={products.map(item => ({
          value: item.id,
          label: (
            <View className="supply-compare-label">
              <Text>{item.name}</Text>
              <VPrice cents={item.price} size="sm" />
            </View>
          ),
        }))}
      />
      <VCompareBar
        items={selected.map(item => ({ id: item.id, label: item.name }))}
        max={RETAIL_COMPARISON_LIMIT}
        onRemove={remove}
        onClear={() => onChange([])}
        onCompare={() => setShowResults(true)}
      />
    </>
  )
}

interface CartLine {
  quantity: number
  checked: boolean
}

export type SupplyCart = Record<string, CartLine>

interface SuppliesProps {
  cart: SupplyCart
  setCart: Dispatch<SetStateAction<SupplyCart>>
}

const cartProducts = products.map(item => normalizeRetailProduct({ ...item, stock: item.inventory, tags: [item.badge] }))

interface CartPanelProps extends SuppliesProps {
  addresses: readonly SupplyDestination[]
  onContinue: () => void
  onView: (productId: string) => void
}

function CartPanel({ cart, setCart, addresses, onContinue, onView }: CartPanelProps) {
  const [review, setReview] = useState<RetailCartCheckout>()
  const [delivery, setDelivery] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const [coupons, setCoupons] = useState(offers)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  function update(id: string, change: Partial<CartLine>) {
    setCart(current => ({ ...current, [id]: { ...current[id], ...change } }))
  }

  function remove(id: string) {
    setCart((current) => {
      const next = { ...current }
      delete next[id]
      return next
    })
  }

  function selectAll(productIds: string[], checked: boolean) {
    setCart((current) => {
      const next = { ...current }
      for (const id of productIds) {
        const line = current[id]
        if (line.checked !== checked) { next[id] = { ...line, checked } }
      }
      return next
    })
  }

  if (review) {
    const coupon = coupons.find(item => item.id === selectedId)
    if (delivery) {
      return <SupplyCheckout review={review} addresses={addresses} discountLabel={coupon?.title} onBack={() => setDelivery(false)} />
    }
    const amounts = review.items.map(({ product, quantity }) => ({
      id: product.id,
      label: `${product.name} × ${quantity}`,
      amount: product.price * quantity,
    }))
    if (coupon) { amounts.push({ id: `coupon:${coupon.id}`, label: coupon.title, amount: -review.discount }) }
    return (
      <View className="trip-panel supply-review">
        <VPriceBreakdown
          title="补给试算明细"
          collapsible
          items={amounts}
          totalLabel={`合计 ${review.quantity} 件`}
          totalCents={review.total}
        />
        <Text>仅在本机试算，不会下单或扣费。</Text>
        <VButton className="supply-checkout-open" block onClick={() => setDelivery(true)}>核对配送</VButton>
        <VButton className="supply-edit" block variant="outline" onClick={() => setReview(undefined)}>返回购物车</VButton>
      </View>
    )
  }

  let subtotal = 0
  const items: RetailCartLine[] = []
  for (const product of cartProducts) {
    const line = cart[product.id]
    if (!line) { continue }
    if (!choosing) { items.push({ product, quantity: line.quantity, selected: line.checked }) }
    if ((choosing || selectedId !== null) && line.checked && line.quantity <= product.stock) {
      subtotal += line.quantity * product.price
    }
  }

  const applied = coupons.find(item => item.id === selectedId && item.owned && subtotal >= item.minimum)
  // Once a cart edit invalidates a coupon, raising the subtotal must not silently reapply it.
  if (selectedId !== null && !applied) { setSelectedId(null) }

  if (choosing) {
    return (
      <>
        <VSpace align="baseline" justify="space-between" wrap>
          <Text className="trip-title">选择优惠券</Text>
          <VPrice cents={subtotal} />
        </VSpace>
        <Text className="supply-coupon-note">按勾选商品金额试算，限用一张。关闭购物车后重置。</Text>
        <RetailCoupons
          items={coupons.map(item => ({
            id: item.id,
            title: item.title,
            description: `满 ${item.minimum / 100} 元可用`,
            validity: '仅本次试算',
            amount: item.amount,
            eligible: subtotal >= item.minimum,
            reason: subtotal < item.minimum ? '未达到门槛' : undefined,
            status: item.owned ? 'owned' : 'available',
            canClaim: !item.owned,
            canSelect: item.owned,
          }))}
          selectedId={selectedId}
          onClaim={id => setCoupons(current => current.map(item =>
            item.id === id && !item.owned && subtotal >= item.minimum ? { ...item, owned: true } : item,
          ))}
          onSelect={(id) => {
            setSelectedId(id)
            setChoosing(false)
          }}
        />
        <View className="supply-coupon-actions">
          <VButton className="supply-coupon-back" variant="outline" onClick={() => setChoosing(false)}>返回购物车</VButton>
          {applied && (
            <VButton
              className="supply-coupon-reset"
              variant="text"
              onClick={() => {
                setSelectedId(null)
                setChoosing(false)
              }}
            >
              不使用优惠券
            </VButton>
          )}
        </View>
      </>
    )
  }

  return (
    <RetailCart
      items={items}
      discount={applied?.amount}
      buttonText="试算"
      tip="不会下单或扣费"
      onSelect={({ productId, selected }) => update(productId, { checked: selected })}
      onSelectAll={({ productIds, selected }) => selectAll(productIds, selected)}
      onQuantityChange={({ productId, quantity }) => update(productId, { quantity })}
      onRemove={remove}
      onContinue={onContinue}
      onView={onView}
      onCheckout={setReview}
    >
      {items.length > 0 && (
        <VSpace className="supply-coupon-row" align="center" justify="space-between" wrap>
          <Text>{applied?.title ?? '优惠券'}</Text>
          {applied && <VPrice className="supply-discount" cents={-applied.amount} size="sm" />}
          <VButton className="supply-coupon-open" variant="text" size="sm" onClick={() => setChoosing(true)}>
            {applied ? '更换或取消' : '选择优惠券'}
          </VButton>
        </VSpace>
      )}
    </RetailCart>
  )
}

interface TravelSuppliesProps extends SuppliesProps {
  favoriteIds: readonly string[]
  setFavoriteIds: Dispatch<SetStateAction<readonly string[]>>
}

export function TravelSupplies({ cart, setCart, favoriteIds, setFavoriteIds }: TravelSuppliesProps) {
  const [panel, setPanel] = useState<number | 'cart' | 'member' | 'orders' | 'receipt' | 'wishlist' | 'compare' | 'filters' | { reviews: number }>()
  const [preferences, setPreferences] = useState<SupplyPreferences>(() => ({
    profile: { name: '示例旅客', phone: '00000000000', city: 0, bio: '' },
    addresses: initialDestinations,
  }))
  const [orders, setOrders] = useState(() => createSupplyOrders(cartProducts))
  const [filters, setFilters] = useState(defaultFilters)
  const [keyword, setKeyword] = useState('')
  const [query, setQuery] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const history = useSearchHistory(3)
  const [detailQuantity, setDetailQuantity] = useState(1)
  const [compared, setCompared] = useState<string[]>([])
  const [reviews, setReviews] = useState<Record<string, ReviewSession>>({})
  let count = 0
  let total = 0
  for (const product of cartProducts) {
    const quantity = cart[product.id]?.quantity ?? 0
    count += quantity
    total += quantity * product.price
  }

  const catalogLocked = panel !== undefined
  if (catalogLocked && showSuggestions) { setShowSuggestions(false) }
  const draft = showSuggestions && !catalogLocked ? keyword.trim() : undefined
  const { visible, summary, filtered, suggestions } = selectSupplies(cartProducts, filters, query, draft)
  const canClear = !catalogLocked && count > 0

  function submitSearch(term: string) {
    setKeyword(term)
    setQuery(term)
    history.record(term)
    setShowSuggestions(false)
  }

  function withCartQuantity(product: RetailProduct) {
    const quantity = cart[product.id]?.quantity
    return quantity ? { ...product, description: `${product.description} · 已加购 ${quantity} 件` } : product
  }

  function remaining(index: number) {
    const { id, inventory } = products[index]
    return inventory - (cart[id]?.quantity ?? 0)
  }

  function add(index: number, amount = 1) {
    const { id, inventory } = products[index]
    setCart((current) => {
      const line = current[id]
      const quantity = (line?.quantity ?? 0) + amount
      if (!Number.isSafeInteger(amount) || amount < 1 || quantity > inventory) { return current }
      return { ...current, [id]: { quantity, checked: line?.checked ?? true } }
    })
  }

  function openDetail(id: string) {
    setDetailQuantity(1)
    setPanel(productIndex(id))
  }

  function openCart() { setPanel('cart') }

  function updateFavorite(id: string, next: boolean) {
    setFavoriteIds((current) => {
      if (current.includes(id) === next) { return current }
      return next ? [...current, id] : current.filter(member => member !== id)
    })
  }

  function favorite(id: string, disabled = false) {
    return <VFavorite key={id} checked={favoriteIds.includes(id)} disabled={disabled} onChange={checked => updateFavorite(id, checked)} />
  }

  function renderWishlist() {
    return (
      <RetailWishlist
        title={(
          <VSpace align="center" justify="space-between" wrap>
            <Text className="trip-title">{`我的收藏 ${favoriteIds.length} 件`}</Text>
            <VButton className="supply-wishlist-cart" size="sm" variant="outline" onClick={openCart}>{`购物车 ${count} 件`}</VButton>
          </VSpace>
        )}
        items={favoriteIds.map((id) => {
          const index = productIndex(id)
          const item = withCartQuantity(cartProducts[index])
          const canAdd = remaining(index) > 0
          return {
            product: item,
            canView: true,
            canRemove: true,
            canAddToCart: canAdd,
            reason: item.stock > 0 && !canAdd ? '购物车数量已达库存上限' : undefined,
          }
        })}
        onView={openDetail}
        onRemove={id => updateFavorite(id, false)}
        onAddToCart={id => add(productIndex(id))}
        emptyAction={<VButton className="supply-wishlist-browse" variant="outline" onClick={() => setPanel(undefined)}>去选补给</VButton>}
      />
    )
  }

  function renderDetail(index: number) {
    const item = withCartQuantity(cartProducts[index])
    const { detail, closeup, caption } = products[index]
    return (
      <RetailProductDetail
        product={{ ...item, description: `${item.description}\n${detail}` }}
        images={[
          { id: 'product', src: item.image, alt: item.name, caption: item.name },
          { id: 'detail', src: closeup, alt: caption, caption },
        ]}
        inCart={cart[item.id]?.quantity}
        cartCount={count}
        quantity={detailQuantity}
        onQuantityChange={setDetailQuantity}
        titleAction={favorite(item.id)}
        onCart={openCart}
        buyText="加入并查看"
        onAdd={({ quantity }) => {
          add(index, quantity)
          setDetailQuantity(1)
        }}
        onBuy={({ quantity }) => {
          add(index, quantity)
          openCart()
        }}
      >
        <VButton className="supply-reviews-open" variant="outline" block onClick={() => setPanel({ reviews: index })}>查看与撰写评价</VButton>
      </RetailProductDetail>
    )
  }

  return (
    <>
      <RetailHome
        title={(
          <>
            <VButton className="supply-wishlist-entry" variant="outline" size="sm" disabled={catalogLocked} onClick={() => setPanel('wishlist')}>
              {`收藏夹 ${favoriteIds.length}`}
            </VButton>
            <VPrice className="supply-total" cents={total} />
          </>
        )}
        disabled={catalogLocked}
        cartCount={count}
        onCart={openCart}
        keyword={keyword}
        placeholder="搜索商品、规格或标签"
        onSearchFocus={() => setShowSuggestions(true)}
        onKeywordChange={(value) => {
          setKeyword(value)
          setShowSuggestions(true)
          if (!value) { setQuery('') }
        }}
        onSearch={submitSearch}
        searchPanel={suggestions && (
          <VSearchSuggestions
            key={draft}
            items={suggestions}
            highlight={draft}
            history={draft ? undefined : history.items}
            emptyText="当前筛选下没有匹配的补给"
            onSelect={submitSearch}
            onRemove={history.remove}
            onClear={history.clear}
            onClose={() => setShowSuggestions(false)}
          />
        )}
        categories={categories}
        activeIds={filters.categories}
        onActiveIdsChange={next => setFilters({ ...filters, categories: next })}
        products={count ? visible.map(withCartQuantity) : visible}
        renderToolbar={visibleCount => (
          <View>
            <VSpace align="center" justify="space-between" wrap>
              <VButton className="supply-filter-open" variant="text" size="sm" disabled={catalogLocked} onClick={() => setPanel('filters')}>
                {filtered ? '已筛选' : '筛选'}
              </VButton>
              <VButton className="supply-compare-open" variant="text" size="sm" disabled={catalogLocked} onClick={() => setPanel('compare')}>商品比较</VButton>
              <VButton key={canClear ? 'clear' : 'locked'} className="supply-clear" variant="text" size="sm" disabled={!canClear} onClick={() => setCart({})}>
                清空购物车
              </VButton>
            </VSpace>
            <Text className="supply-filter-summary">{`${summary ? `${summary} · ` : ''}共 ${visibleCount} 件 · 仅试算，不扣费`}</Text>
          </View>
        )}
        emptyText="没有符合条件的商品"
        emptyAction={(
          <VButton
            className="supply-show-all"
            variant="outline"
            disabled={catalogLocked}
            onClick={() => { submitSearch(''); setFilters(defaultFilters) }}
          >
            查看全部商品
          </VButton>
        )}
        canAddToCart={id => remaining(productIndex(id)) > 0}
        renderAction={id => favorite(id, catalogLocked)}
        onView={openDetail}
        onAddToCart={id => add(productIndex(id))}
      />
      <VSpace className="supply-history" wrap>
        <VButton className="supply-member-open" variant="outline" onClick={() => setPanel('member')}>会员中心</VButton>
        <VButton className="supply-orders-open" variant="outline" onClick={() => setPanel('orders')}>示例订单</VButton>
        <VButton className="supply-receipt-open" variant="outline" onClick={() => setPanel('receipt')}>查看历史凭证示例</VButton>
      </VSpace>
      {panel === 'filters'
        ? (
            <SupplyFilters
              value={filters}
              onCancel={() => setPanel(undefined)}
              onApply={(next) => {
                setFilters(next)
                setPanel(undefined)
              }}
            />
          )
        : typeof panel === 'object'
          ? (
              <ProductReviews
                key={products[panel.reviews].id}
                productId={products[panel.reviews].id}
                title={products[panel.reviews].name}
                initial={reviews[products[panel.reviews].id]}
                onExit={(session, backToDetail) => {
                  setReviews(current => ({ ...current, [products[panel.reviews].id]: session }))
                  setPanel(backToDetail ? panel.reviews : undefined)
                }}
              />
            )
          : panel !== undefined && (
            <VDrawer open placement="bottom" round safeAreaInsetBottom closeable onClose={() => setPanel(undefined)}>
              {typeof panel === 'number' && renderDetail(panel)}
              {panel === 'member' && (
                <SupplyMember
                  preferences={preferences}
                  onChange={setPreferences}
                  orders={orders}
                  onOrdersChange={setOrders}
                  onRebuy={openDetail}
                  onCart={openCart}
                />
              )}
              {(panel === 'orders' || panel === 'receipt') && (
                <SupplyOrders key={panel} orders={orders} initialReceipt={panel === 'receipt'} onChange={setOrders} onRebuy={openDetail} />
              )}
              {panel === 'wishlist' && renderWishlist()}
              {panel === 'compare' && (
                <SupplyComparison ids={compared} onChange={setCompared} onView={openDetail} />
              )}
              {panel === 'cart' && (
                <CartPanel
                  cart={cart}
                  setCart={setCart}
                  addresses={preferences.addresses}
                  onView={openDetail}
                  onContinue={() => setPanel(undefined)}
                />
              )}
            </VDrawer>
          )}
    </>
  )
}
