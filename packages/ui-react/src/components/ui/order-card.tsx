// Generated from registry/components/order-card/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import type { VTagProps } from './tag'
import { Button, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { VButton } from './button'
import { VImage } from './image'
import { VPrice } from './price'
import { VTag } from './tag'

export interface VOrderCardProps {
  actionDisabled?: boolean
  actionText?: string
  busy?: boolean
  className?: ClassValue
  createdAt: string
  description?: string
  detailText?: string
  disabled?: boolean
  id?: string
  itemCount: number
  onAction?: (orderId: string) => void
  onView?: (orderId: string) => void
  orderId: string
  src?: string
  statusLabel: string
  style?: MiniProgramHostProps['style']
  title: string
  tone?: VTagProps['tone']
  totalCents: number
  viewDisabled?: boolean
}

export function VOrderCard(props: VOrderCardProps) {
  const { orderId, createdAt, statusLabel, title, description, src, itemCount, totalCents, onView, onAction } = props
  if (typeof orderId !== 'string' || !orderId.trim()) { throw new TypeError('VOrderCard requires a non-empty orderId') }
  if (!Number.isSafeInteger(itemCount) || itemCount < 1) { throw new RangeError('VOrderCard itemCount must be a positive safe integer') }
  if (!Number.isSafeInteger(totalCents) || totalCents < 0) { throw new RangeError('VOrderCard totalCents must be a non-negative safe integer') }

  const { detailText = '订单详情', actionText = '处理订单' } = props
  const locked = Boolean(props.disabled || props.busy)
  const viewDisabled = locked || !!props.viewDisabled
  const actionDisabled = locked || !!props.actionDisabled
  const view = onView && !viewDisabled ? () => onView(orderId) : undefined
  // Retire the whole snapshot on replacement, but only the affected targets on a grant change.
  const orderKey = onView || onAction
    ? JSON.stringify([orderId, createdAt, statusLabel, title, description, src, itemCount, totalCents])
    : undefined
  const summary = (
    <>
      {src && <VImage src={src} alt="" width={56} height={56} radius={8} fit="cover" lazyLoad errorText="暂无图片" />}
      <View className="varo-order-card__info">
        <Text className="varo-order-card__title">{title}</Text>
        {description && <Text className="varo-order-card__description">{description}</Text>}
      </View>
    </>
  )
  return (
    <View
      key={orderKey}
      id={props.id}
      className={cn('varo-order-card', props.className)}
      style={props.style}
      onTap={event => event.stopPropagation()}
    >
      <View className="varo-order-card__header">
        <View className="varo-order-card__meta">
          <Text className="varo-order-card__id">{`订单号 ${orderId}`}</Text>
          <Text className="varo-order-card__date">{createdAt}</Text>
        </View>
        <VTag className="varo-order-card__status" variant="solid" tone={props.tone} label={statusLabel} />
      </View>
      {onView
        ? (
            <Button key={`view:${viewDisabled}`} className="varo-order-card__summary" disabled={viewDisabled} onTap={view}>
              {summary}
            </Button>
          )
        : <View className="varo-order-card__summary">{summary}</View>}
      <View className="varo-order-card__amount">
        <Text className="varo-order-card__count">{`共 ${itemCount} 件`}</Text>
        <Text>合计</Text>
        <VPrice className="varo-order-card__total" cents={totalCents} />
      </View>
      {(onView || onAction) && (
        <View className="varo-order-card__actions">
          {onView && (
            <VButton
              key={`detail:${viewDisabled}:${detailText}`}
              className="varo-order-card__detail"
              size="sm"
              variant="outline"
              disabled={viewDisabled}
              onClick={view}
            >
              {detailText}
            </VButton>
          )}
          {onAction && (
            <VButton
              key={`action:${actionDisabled}:${actionText}`}
              className="varo-order-card__action"
              size="sm"
              disabled={actionDisabled}
              onClick={() => onAction(orderId)}
            >
              {actionText}
            </VButton>
          )}
        </View>
      )}
    </View>
  )
}
