// Generated from registry/blocks/retail-coupons/react.tsx; edit the Registry source.
import type { VSpaceProps } from '@varo-ui/react'
import type { RetailCoupon } from './retail-coupons.types'
import { Text } from '@weapp-vite/react'
import { VCoupon } from '@varo-ui/react'
import { VEmpty } from '@varo-ui/react'
import { VSpace } from '@varo-ui/react'

export interface RetailCouponsProps {
  busy?: boolean
  className?: VSpaceProps['className']
  disabled?: boolean
  error?: string
  items: readonly RetailCoupon[]
  loading?: boolean
  onClaim?: (id: string) => void
  onSelect?: (id: string) => void
  selectedId?: string | null
}

export function RetailCoupons({ busy, className, disabled, error, items, loading, onClaim, onSelect, selectedId }: RetailCouponsProps) {
  const ids = new Set<string>()
  return (
    <VSpace className={['varo-retail-coupons', className]} direction="vertical" align="stretch" gap={12}>
      {loading && <Text>正在加载优惠券…</Text>}
      {busy && <Text>正在处理优惠券请求…</Text>}
      {error && <Text style={{ color: 'var(--varo-ui-danger-text)' }}>{error}</Text>}
      {!loading && !items.length && <VEmpty size="sm" title="暂无优惠券" description="优惠资格及领取结果由应用提供" />}
      {items.map((item) => {
        if (ids.has(item.id)) { throw new Error('RetailCoupons requires unique coupon IDs') }
        ids.add(item.id)
        return (
          <VCoupon
            key={item.id}
            couponId={item.id}
            title={item.title}
            cents={item.amount}
            description={item.description}
            validity={item.validity}
            status={item.status}
            reason={item.reason || (!item.eligible ? '当前不可用' : undefined)}
            selected={item.id === selectedId}
            loading={item.busy}
            disabled={disabled || loading || busy || item.disabled || !item.eligible}
            onClaim={item.canClaim ? onClaim : undefined}
            onSelect={item.canSelect ? onSelect : undefined}
          />
        )
      })}
    </VSpace>
  )
}
