// Generated from registry/components/price-breakdown/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'
import { VPrice } from './price'

export interface PriceBreakdownItem {
  id: string
  label: string
  /** Signed integer cents. */
  amount: number
}

export interface VPriceBreakdownProps {
  className?: ClassValue
  collapseText?: string
  collapsible?: boolean
  defaultExpanded?: boolean
  disabled?: boolean
  expanded?: boolean
  expandText?: string
  id?: string
  items: readonly PriceBreakdownItem[]
  onExpandedChange?: (expanded: boolean) => void
  style?: MiniProgramHostProps['style']
  symbol?: string
  thousands?: boolean
  title?: string
  totalCents: number
  totalLabel?: string
}

export function VPriceBreakdown(props: VPriceBreakdownProps) {
  const { disabled, items, symbol, thousands, title, totalCents } = props
  const disclosure = useControllableValue(props.expanded, props.defaultExpanded ?? true, props.onExpandedChange)
  const canToggle = props.collapsible && items.length > 0
  const expanded = !canToggle || disclosure.value.value
  if (!Number.isSafeInteger(totalCents)) { throw new RangeError('VPriceBreakdown totalCents must be safe integer cents') }

  // Reject ambiguous or invalid amounts even when the list is initially collapsed.
  const ids = new Set<string>()
  for (const item of items) {
    if (!item.id.trim() || ids.has(item.id)) { throw new TypeError('VPriceBreakdown requires unique, non-empty item IDs') }
    if (!Number.isSafeInteger(item.amount)) { throw new RangeError('VPriceBreakdown item amounts must be safe integer cents') }
    ids.add(item.id)
  }

  return (
    <View id={props.id} className={cn('varo-price-breakdown', props.className)} style={props.style}>
      {(title || canToggle) && (
        <View className="varo-price-breakdown__header">
          {title && <Text className="varo-price-breakdown__title">{title}</Text>}
          {canToggle && (
            <Button
              key={`${expanded}:${Boolean(disabled)}`}
              className="varo-price-breakdown__toggle"
              disabled={disabled}
              onTap={disabled ? undefined : () => disclosure.onUpdate(!expanded)}
            >
              <Text>{expanded ? props.collapseText ?? '收起明细' : props.expandText ?? '展开明细'}</Text>
            </Button>
          )}
        </View>
      )}
      {expanded && items.map(({ id, label, amount }) => (
        <View key={id} className={cn('varo-price-breakdown__row', amount < 0 && 'varo-negative-true')}>
          <Text className="varo-price-breakdown__label">{label}</Text>
          <VPrice cents={amount} symbol={symbol} thousands={thousands} />
        </View>
      ))}
      <View className="varo-price-breakdown__total">
        <Text className="varo-price-breakdown__label">{props.totalLabel ?? '合计'}</Text>
        <VPrice cents={totalCents} symbol={symbol} thousands={thousands} size="lg" />
      </View>
    </View>
  )
}
