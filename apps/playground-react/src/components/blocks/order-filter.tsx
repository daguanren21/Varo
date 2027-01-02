// Generated from registry/blocks/order-filter/react.tsx; edit the Registry source.
import type { HostEventHandler } from '@weapp-vite/react'
import type { CheckboxValue } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { VButton } from '@varo-ui/react'
import { VCheckbox } from '@varo-ui/react'
import { VInputNumber } from '@varo-ui/react'
import { VRange } from '@varo-ui/react'
import { VTag } from '@varo-ui/react'

export interface OrderStatusOption {
  label: string
  value: CheckboxValue
  disabled?: boolean
}

export interface OrderFilterValue {
  minPrice: number
  maxPrice: number
  statuses: CheckboxValue[]
}

export interface OrderFilterProps {
  initialValue?: { minPrice?: number, maxPrice?: number, statuses?: readonly CheckboxValue[] }
  statuses?: readonly OrderStatusOption[]
  rangeSlider?: boolean
  resultCount?: number | ((draft: OrderFilterValue) => number)
  title?: string
  className?: string
  loading?: boolean
  disabled?: boolean
  error?: string
  onApply?: (value: OrderFilterValue) => void
  onReset?: (value: OrderFilterValue) => void
  onCancel?: () => void
}

const defaultStatuses: OrderStatusOption[] = [
  { label: '待付款', value: 'pending_payment' },
  { label: '待发货', value: 'pending_ship' },
  { label: '已完成', value: 'done' },
]
const ceiling = 9999
const stop: HostEventHandler = event => event.stopPropagation()
const row = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }
const heading = { fontWeight: 600, fontSize: '15px' }
const warning = { color: 'var(--varo-ui-danger-text)' }

function initialDraft(initial?: OrderFilterProps['initialValue']): OrderFilterValue {
  const { minPrice = 0, maxPrice = ceiling, statuses = [] } = initial ?? {}
  for (const amount of [minPrice, maxPrice]) {
    if (!Number.isFinite(amount) || amount < 0 || amount > ceiling || Math.round(amount * 100) / 100 !== amount) {
      throw new RangeError('OrderFilter requires amounts between 0 and 9999 with at most two decimal places')
    }
  }
  return { minPrice, maxPrice, statuses: [...statuses] }
}

function snapshot({ minPrice, maxPrice, statuses }: OrderFilterValue): OrderFilterValue {
  return { minPrice, maxPrice, statuses: statuses.slice() }
}

function statusLabels(statuses: readonly OrderStatusOption[]) {
  const labels = new Map<CheckboxValue, string | undefined>()
  for (const { value, label, disabled } of statuses) {
    if (!label.trim() || labels.has(value) || (typeof value === 'number' && !Number.isFinite(value))) {
      throw new TypeError('OrderFilter requires unique status values and non-empty labels')
    }
    labels.set(value, disabled ? undefined : label)
  }
  return labels
}

export function OrderFilter({
  initialValue,
  statuses = defaultStatuses,
  rangeSlider = false,
  resultCount,
  title = '筛选订单',
  className,
  disabled,
  loading,
  error,
  onApply,
  onReset,
  onCancel,
}: OrderFilterProps) {
  const [draft, setDraft] = useState(() => initialDraft(initialValue))
  const [session, setSession] = useState(0)
  const locked = Boolean(disabled || loading)
  const { minPrice, maxPrice } = draft
  const options = statusLabels(statuses)
  const selected = new Set(draft.statuses)
  const invalidStatuses = selected.size !== draft.statuses.length || draft.statuses.some(value => !options.get(value))
  const invalidRange = minPrice > maxPrice
  const valid = !invalidRange && !invalidStatuses
  const active = selected.size + Number(minPrice > 0) + Number(maxPrice < ceiling)
  const count = !valid ? undefined : typeof resultCount === 'function' ? resultCount(snapshot(draft)) : resultCount
  if (count !== undefined && (!Number.isSafeInteger(count) || count < 0)) {
    throw new RangeError('OrderFilter resultCount must be a non-negative safe integer')
  }

  function available(value: CheckboxValue) {
    const current = statuses.find(item => item.value === value)
    return current && !current.disabled && current.label === options.get(value)
  }

  function toggle(value: CheckboxValue, checked: boolean) {
    if (locked || !available(value) || selected.has(value) === checked) { return }
    const next = checked ? [...draft.statuses, value] : draft.statuses.filter(id => id !== value)
    setDraft({ ...draft, statuses: next })
  }

  function apply() {
    if (locked || !valid || !onApply) { return }
    if (selected.size) {
      const current = statusLabels(statuses)
      for (const id of selected) {
        if (current.get(id) !== options.get(id)) { return }
      }
    }
    onApply(snapshot(draft))
  }

  function reset() {
    if (locked || !active) { return }
    const next = initialDraft()
    setDraft(next)
    // Discard queued native edits from before Reset without replacing fields while typing.
    setSession(previous => previous + 1)
    onReset?.(snapshot(next))
  }

  function price(field: 'minPrice' | 'maxPrice', label: string) {
    return (
      <View style={row}>
        <Text>{label}</Text>
        <VInputNumber
          className={field === 'minPrice' ? 'varo-order-filter__min' : 'varo-order-filter__max'}
          value={draft[field]}
          min={0}
          max={ceiling}
          precision={2}
          step={50}
          disabled={locked}
          style={{ width: '174px' }}
          onChange={value => setDraft(current => ({ ...current, [field]: value }))}
        />
      </View>
    )
  }

  return (
    <View
      key={`${session}:${locked}`}
      className={className ? `varo-order-filter ${className}` : 'varo-order-filter'}
      style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '12px', fontSize: '14px', lineHeight: 1.5, overflowWrap: 'anywhere' }}
      onTap={stop}
      onInput={stop}
      onChange={stop}
    >
      <View style={row}>
        <Text style={{ ...heading, fontSize: '18px' }}>{title}</Text>
        {active > 0 && <VTag className="varo-order-filter__active" tone="primary" round label={`${active} 项条件`} />}
      </View>
      <Text style={heading}>订单状态（可多选，不选则不限）</Text>
      <View style={{ ...row, justifyContent: 'flex-start' }}>
        {statuses.map(({ label, value, disabled }) => (
          <VCheckbox
            key={JSON.stringify([value, label, disabled, selected.has(value)])}
            className="varo-order-filter__status"
            style={{ minHeight: '44px', minWidth: 0, maxWidth: '100%', whiteSpace: 'normal' }}
            value={value}
            label={label}
            checked={selected.has(value)}
            disabled={locked || disabled}
            onChange={checked => toggle(value, checked)}
          />
        ))}
      </View>
      {invalidStatuses && <Text className="varo-order-filter__status-error" style={warning}>部分订单状态已不可用，请重置后再筛选。</Text>}
      <Text style={heading}>订单金额（元，含边界）</Text>
      {price('minPrice', '最低金额')}
      {price('maxPrice', '最高金额')}
      {rangeSlider && !invalidRange && (
        <VRange
          className="varo-order-filter__price-range"
          range
          value={[minPrice, maxPrice]}
          min={0}
          max={ceiling}
          step={0.01}
          disabled={locked}
          onChange={([minPrice, maxPrice]) => setDraft(current => ({ ...current, minPrice, maxPrice }))}
        />
      )}
      {invalidRange && <Text className="varo-order-filter__range-error" style={warning}>最低金额不能高于最高金额</Text>}
      {error && <Text className="varo-order-filter__error" style={warning}>{error}</Text>}
      {count !== undefined && <Text className="varo-order-filter__count">{`预计 ${count} 条结果`}</Text>}
      <View key={JSON.stringify([minPrice, maxPrice, draft.statuses, draft.statuses.map(id => options.get(id))])} style={row}>
        {onCancel && <VButton className="varo-order-filter__cancel" variant="text" onClick={() => onCancel()}>取消</VButton>}
        <VButton className="varo-order-filter__reset" variant="outline" disabled={locked || !active} onClick={reset}>重置</VButton>
        {onApply && (
          <VButton
            className="varo-order-filter__apply"
            style={{ flex: '1 1 104px' }}
            disabled={locked || !valid}
            loading={loading}
            loadingText="筛选中…"
            onClick={apply}
          >
            应用筛选
          </VButton>
        )}
      </View>
    </View>
  )
}
