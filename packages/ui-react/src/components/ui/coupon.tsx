// Generated from registry/components/coupon/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { VButton } from './button'
import { VPrice } from './price'

export type CouponStatus = 'available' | 'owned' | 'used' | 'expired'

export interface VCouponProps {
  cents: number
  className?: ClassValue
  couponId: string
  description?: string
  disabled?: boolean
  id?: string
  labels?: Partial<Record<CouponStatus | 'selected' | 'loading', string>>
  loading?: boolean
  onClaim?: (id: string) => void
  onSelect?: (id: string) => void
  reason?: string
  selected?: boolean
  status: CouponStatus
  style?: MiniProgramHostProps['style']
  symbol?: string
  title: string
  validity?: string
}

const labels = { available: '领取', owned: '使用', selected: '已选用', used: '已使用', expired: '已过期', loading: '处理中' }

export function VCoupon(props: VCouponProps) {
  const { cents, couponId, disabled, loading, status } = props
  if (!couponId.trim()) { throw new TypeError('VCoupon requires a non-empty couponId') }
  if (!Number.isSafeInteger(cents) || cents < 0) { throw new RangeError('VCoupon cents must be a non-negative safe integer') }
  const inactive = status === 'used' || status === 'expired'
  if (!inactive && status !== 'available' && status !== 'owned') { throw new TypeError('Invalid VCoupon status') }
  const selected = status === 'owned' && props.selected
  const request = status === 'available' ? props.onClaim : props.onSelect
  const state = selected ? 'selected' : status
  const label = props.labels?.[state] ?? labels[state]
  const blocked = Boolean(disabled || loading || !request)
  return (
    <View
      id={props.id}
      style={props.style}
      className={cn('varo-coupon', `varo-status-${status}`, selected && 'varo-selected-true', props.className)}
    >
      <VPrice className="varo-coupon__amount" cents={cents} symbol={props.symbol} size="lg" />
      <View className="varo-coupon__info">
        <Text className="varo-coupon__title">{props.title}</Text>
        {props.description && <Text>{props.description}</Text>}
        {props.validity && <Text>{props.validity}</Text>}
        {props.reason && <Text className="varo-coupon__reason">{props.reason}</Text>}
      </View>
      {inactive || selected
        ? (
            <Text className="varo-coupon__state">{label}</Text>
          )
        : (
            <VButton
              key={`${couponId}:${cents}:${status}:${blocked}`}
              className="varo-coupon__action"
              size="sm"
              shape="round"
              variant={status === 'available' ? 'solid' : 'outline'}
              disabled={blocked}
              loading={loading}
              loadingText={props.labels?.loading ?? labels.loading}
              onClick={blocked ? undefined : () => request?.(couponId)}
            >
              {label}
            </VButton>
          )}
    </View>
  )
}
