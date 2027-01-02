// Generated from registry/blocks/retail-home/react.tsx; edit the Registry source.
import type { ReactNode } from 'react'
import type { RetailCategoryProps } from './retail-category'
import { View } from '@weapp-vite/react'
import { useState } from 'react'
import { VButton } from '@varo-ui/react'
import { VImage } from '@varo-ui/react'
import { VSearchbar } from '@varo-ui/react'
import { RetailCategory } from './retail-category'

export interface RetailHomeProps extends RetailCategoryProps {
  banner?: string
  bannerAlt?: string
  cartCount?: number
  onCart?: () => void
  keyword?: string
  onKeywordChange?: (keyword: string) => void
  onSearch?: (query: string) => void
  onSearchFocus?: () => void
  placeholder?: string
  searchPanel?: ReactNode
}

const header = { display: 'flex', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: '8px', fontWeight: 600 }

type SearchProps = Pick<RetailHomeProps, 'keyword' | 'onKeywordChange' | 'onSearch' | 'onSearchFocus' | 'placeholder' | 'disabled'>

function StoreSearch({ keyword, onKeywordChange, onSearch, onSearchFocus, placeholder, disabled }: SearchProps) {
  // Keep the draft across locked input sessions without rerendering every product on each keystroke.
  const [draft, setDraft] = useState('')
  const readOnly = keyword !== undefined && !onKeywordChange
  return (
    <VSearchbar
      key={`${disabled}:${readOnly}`}
      className="varo-retail-home__search"
      inputAriaLabel="搜索商品"
      placeholder={placeholder}
      confirmType="search"
      value={keyword ?? draft}
      disabled={disabled}
      readOnly={readOnly}
      onFocus={onSearchFocus && (() => onSearchFocus())}
      onChange={(value) => {
        if (keyword === undefined) { setDraft(value) }
        onKeywordChange?.(value)
      }}
      onSearch={value => onSearch?.(value.trim())}
    />
  )
}

export function RetailHome({
  banner,
  bannerAlt = '店铺横幅',
  title = '精选商品',
  cartCount = 0,
  onCart,
  keyword,
  onKeywordChange,
  onSearch,
  onSearchFocus,
  searchPanel,
  placeholder = '搜索商品',
  ...catalog
}: RetailHomeProps) {
  if (!Number.isSafeInteger(cartCount) || cartCount < 0) { throw new RangeError('RetailHome requires a non-negative safe integer cartCount') }
  const locked = Boolean(catalog.loading || catalog.disabled)
  return (
    <View
      className="varo-retail-home"
      onTap={event => event.stopPropagation()}
      style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '12px', overflowWrap: 'anywhere' }}
    >
      {(title != null || onCart) && (
        <View style={header}>
          {title}
          {onCart && (
            <VButton
              key={`${cartCount}:${locked}`}
              className="varo-retail-home__cart"
              variant="outline"
              size="sm"
              style={{ minHeight: 'var(--varo-ui-button-height-md)' }}
              disabled={locked}
              onClick={() => onCart()}
            >
              {`购物车 ${cartCount > 99 ? '99+' : cartCount} 件`}
            </VButton>
          )}
        </View>
      )}
      {onSearch && (
        <StoreSearch
          keyword={keyword}
          onKeywordChange={onKeywordChange}
          onSearch={onSearch}
          onSearchFocus={onSearchFocus}
          placeholder={placeholder}
          disabled={locked}
        />
      )}
      {onSearch && !locked && searchPanel}
      {banner && <VImage src={banner} alt={bannerAlt} fit="cover" width="100%" height={160} radius={12} errorText="图片暂不可用" />}
      <RetailCategory {...catalog} title={null} />
    </View>
  )
}
