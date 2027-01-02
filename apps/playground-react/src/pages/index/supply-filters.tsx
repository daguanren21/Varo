import type { RetailFilterSortOption, RetailFilterValue } from '../../components/blocks/retail-filters.types'
import type { RetailProduct } from '../../lib/retail'
import { useState } from 'react'
import { RetailFilters } from '../../components/blocks/retail-filters'
import { formatRetailMoney } from '../../lib/retail'

export const categories = [
  { id: 'drink', label: '饮品' },
  { id: 'snack', label: '零食' },
  { id: 'gear', label: '装备' },
]
const sorts: RetailFilterSortOption[] = [
  { value: 'recommended', label: '推荐' },
  { value: 'price-asc', label: '价格升序' },
  { value: 'price-desc', label: '价格降序' },
]

export const defaultFilters: RetailFilterValue = {
  categories: [],
  sort: 'recommended',
  availability: 'all',
  minPrice: 0,
  maxPrice: 4000,
}

function sameFilters(a: RetailFilterValue, b: RetailFilterValue) {
  return a.sort === b.sort && a.minPrice === b.minPrice && a.maxPrice === b.maxPrice && a.availability === b.availability
    && a.categories.length === b.categories.length && a.categories.every(id => b.categories.includes(id))
}

function matching(items: readonly RetailProduct[], query: string) {
  if (!query) { return items }
  const keyword = query.toLowerCase()
  const matches = (value: string) => value.toLowerCase().includes(keyword)
  return items.filter(item => matches(item.name) || matches(item.description) || item.tags.some(matches))
}

export function selectSupplies(items: readonly RetailProduct[], filters: RetailFilterValue, query: string, draft?: string) {
  const filtered = !sameFilters(filters, defaultFilters)
  const { sort, categories: selected, minPrice, maxPrice, availability } = filters
  const summary: string[] = query ? [`“${query}”`] : []
  let eligible = items
  if (filtered) {
    const subset = items.filter(item => item.price >= minPrice && item.price <= maxPrice && (availability === 'all' || item.stock > 0))
    if (sort !== 'recommended') {
      subset.sort((a, b) => sort === 'price-asc' ? a.price - b.price : b.price - a.price)
      summary.push(sorts.find(option => option.value === sort)!.label)
    }
    eligible = subset
  }
  for (const { id, label } of categories) {
    if (selected.includes(id)) { summary.push(label) }
  }
  if (minPrice !== defaultFilters.minPrice || maxPrice !== defaultFilters.maxPrice) {
    summary.push(`¥${formatRetailMoney(minPrice)} 至 ¥${formatRetailMoney(maxPrice)}`)
  }
  if (availability === 'in-stock') { summary.push('仅看有货') }
  // The category Block filters the submitted results. Preview the same scope without applying the input draft.
  const visible = matching(eligible, query)
  const keyword = draft?.toLowerCase()
  const suggestions = draft === undefined
    ? undefined
    : (draft === query ? visible : matching(eligible, draft))
        .filter(item => !selected.length || selected.includes(item.category))
        .map((item) => {
          const tag = keyword && item.tags.find(value => value.toLowerCase().includes(keyword))
          const spec = tag ? `${tag} · ${item.description}` : item.description
          const description = item.stock > 0 ? spec : keyword ? `${spec} · 已售罄` : '已售罄'
          return { value: item.name, description }
        })
  return { visible, summary: summary.join(' · '), filtered, suggestions }
}

interface SupplyFiltersProps {
  value: RetailFilterValue
  onApply: (next: RetailFilterValue) => void
  onCancel: () => void
}

export function SupplyFilters({ value, onApply, onCancel }: SupplyFiltersProps) {
  const [draft, setDraft] = useState(() => ({ ...value, categories: value.categories.slice() }))
  return (
    <RetailFilters
      open
      draft={draft}
      categories={categories}
      sorts={sorts}
      priceLimit={defaultFilters.maxPrice}
      canApply={!sameFilters(draft, value)}
      canReset={!sameFilters(draft, defaultFilters)}
      onDraftChange={setDraft}
      onReset={() => setDraft(defaultFilters)}
      onApply={onApply}
      onCancel={onCancel}
    />
  )
}
