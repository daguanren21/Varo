// Generated from registry/blocks/retail-filters/react.tsx; edit the Registry source.
import type { RetailAvailability, RetailFilterCategory, RetailFilterSortOption, RetailFilterValue } from './retail-filters.types'
import { Text, View } from '@weapp-vite/react'
import { VButton } from '@varo-ui/react'
import { VCheckbox } from '@varo-ui/react'
import { VDrawer } from '@varo-ui/react'
import { VInputNumber } from '@varo-ui/react'
import { VRadio } from '@varo-ui/react'

export interface RetailFiltersProps {
  open: boolean
  draft: RetailFilterValue
  categories?: readonly RetailFilterCategory[]
  sorts?: readonly RetailFilterSortOption[]
  priceLimit: number
  canApply?: boolean
  canReset?: boolean
  loading?: boolean
  disabled?: boolean
  busy?: boolean
  error?: string
  onDraftChange?: (value: RetailFilterValue) => void
  onApply?: (value: RetailFilterValue) => void
  onReset?: () => void
  onCancel: () => void
}

const availabilityOptions: readonly { value: RetailAvailability, label: string }[] = [
  { value: 'all', label: '全部库存' },
  { value: 'in-stock', label: '仅看有货' },
]
const heading = { margin: '12px 0 6px', fontWeight: 600 }
const choice = { margin: '0 8px 4px 0', maxWidth: 'calc(100% - 8px)', wordBreak: 'break-all' }
const warning = { color: 'var(--varo-ui-danger-text)', marginTop: '8px', wordBreak: 'break-all' }
const priceRow = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginTop: '8px' }

export function RetailFilters({
  open,
  draft,
  categories = [],
  sorts = [],
  priceLimit,
  canApply,
  canReset,
  loading,
  disabled,
  busy,
  error,
  onDraftChange,
  onApply,
  onReset,
  onCancel,
}: RetailFiltersProps) {
  if (open !== true) { return null }
  if (!Number.isSafeInteger(priceLimit) || priceLimit < 0) { throw new RangeError('RetailFilters requires a non-negative integer priceLimit in cents') }

  const available = new Map<string, boolean>()
  for (const { id, disabled } of categories) {
    if (!id.trim() || available.has(id)) { throw new TypeError('RetailFilters requires unique non-empty category IDs') }
    available.set(id, !disabled)
  }
  const sorting = new Map<string, boolean>()
  for (const { value, disabled } of sorts) {
    if (sorting.has(value)) { throw new TypeError('RetailFilters requires unique sort options') }
    sorting.set(value, !disabled)
  }
  const { sort, minPrice, maxPrice, availability } = draft
  const selected = new Set(draft.categories)
  const locked = Boolean(disabled || busy || loading)
  const editable = !locked && !!onDraftChange
  const invalidRange = !Number.isSafeInteger(minPrice) || !Number.isSafeInteger(maxPrice)
    || minPrice < 0 || maxPrice > priceLimit || minPrice > maxPrice
  const invalidChoices = !sorting.get(sort) || !availabilityOptions.some(option => option.value === availability)
    || selected.size !== draft.categories.length || draft.categories.some(id => !available.get(id))
  const apply = !locked && canApply === true && !invalidRange && !invalidChoices && onApply
  const reset = !locked && canReset === true && onReset

  function snapshot(change?: Partial<RetailFilterValue>): RetailFilterValue {
    return { sort, minPrice, maxPrice, availability, ...change, categories: change?.categories ?? draft.categories.slice() }
  }

  function price(key: 'minPrice' | 'maxPrice', label: string) {
    const value = draft[key]
    // Keep an out-of-date bound visible. Clamping it would make typing the new limit a no-op.
    const min = value < 0 ? value : 0
    const max = value > priceLimit ? value : priceLimit
    const step = value < 0 ? -value : value > priceLimit ? value - priceLimit : 100
    return (
      <View style={priceRow}>
        <Text>{label}</Text>
        <VInputNumber
          className={key === 'minPrice' ? 'varo-retail-filters__min' : 'varo-retail-filters__max'}
          value={value}
          min={min}
          max={max}
          step={step}
          disabled={!editable}
          onChange={(next) => {
            if (editable && Number.isSafeInteger(next) && next >= 0 && next <= priceLimit && next !== value) {
              onDraftChange(snapshot({ [key]: next }))
            }
          }}
        />
      </View>
    )
  }

  // Direct children keep the deepest button labels within the stock four-level template.
  return (
    <VDrawer open placement="bottom" className="varo-retail-filters" round safeAreaInsetBottom onClose={onCancel}>
      <Text style={{ display: 'inline-block', width: '70%', fontSize: '20px', fontWeight: 600 }}>商品筛选</Text>
      <VButton className="varo-retail-filters__cancel" variant="text" style={{ width: '30%', padding: 0 }} onClick={() => onCancel()}>取消</VButton>
      {loading && <View>正在加载筛选选项…</View>}
      {busy && <View>正在应用筛选…</View>}
      {error && <View style={warning}>{error}</View>}
      <View style={heading}>排序</View>
      {!sorts.length && !loading && <View>暂无排序选项</View>}
      {sorts.map(({ value, label, disabled }) => (
        <VRadio
          key={`${value}:${editable && !disabled}:${sort === value}`}
          className="varo-retail-filters__sort"
          shape="button"
          style={choice}
          label={label}
          value={value}
          checked={sort === value}
          disabled={!editable || disabled}
          onChange={() => onDraftChange?.(snapshot({ sort: value }))}
        />
      ))}
      <View style={heading}>分类（可多选）</View>
      {!categories.length && !loading && <View>暂无分类选项</View>}
      {categories.map(({ id, label, disabled }) => (
        <VCheckbox
          key={`${id}:${editable && !disabled}:${selected.has(id)}`}
          className="varo-retail-filters__category"
          style={choice}
          label={label}
          value={id}
          checked={selected.has(id)}
          disabled={!editable || disabled}
          onChange={(checked) => {
            const next = checked ? [...draft.categories, id] : draft.categories.filter(value => value !== id)
            onDraftChange?.(snapshot({ categories: next }))
          }}
        />
      ))}
      {invalidChoices && !loading && <View style={warning}>部分选项已不可用，请重新选择或重置。</View>}
      <View style={heading}>价格（分，100 分 = 1 元）</View>
      {price('minPrice', '最低价')}
      {price('maxPrice', '最高价')}
      {invalidRange && (
        <View style={warning}>
          {`价格须为 0 至 ${priceLimit} 的整数分，最低价不能高于最高价。`}
        </View>
      )}
      <View style={heading}>库存</View>
      {availabilityOptions.map(({ value, label }) => (
        <VRadio
          key={`${value}:${editable}:${availability === value}`}
          className="varo-retail-filters__availability"
          shape="button"
          style={choice}
          label={label}
          value={value}
          checked={availability === value}
          disabled={!editable}
          onChange={() => onDraftChange?.(snapshot({ availability: value }))}
        />
      ))}
      <View style={{ height: '16px' }} />
      <VButton
        key={`reset:${!!reset}`}
        className="varo-retail-filters__reset"
        variant="outline"
        style={{ width: '38%', marginRight: '2%' }}
        disabled={!reset}
        onClick={() => { if (reset) { reset() } }}
      >
        重置
      </VButton>
      <VButton
        key={apply ? JSON.stringify([sort, draft.categories, minPrice, maxPrice, availability]) : 'locked'}
        className="varo-retail-filters__apply"
        style={{ width: '60%' }}
        disabled={!apply}
        loading={busy}
        onClick={() => { if (apply) { apply(snapshot()) } }}
      >
        应用筛选
      </VButton>
    </VDrawer>
  )
}
