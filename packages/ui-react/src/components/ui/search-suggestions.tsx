// Generated from registry/components/search-suggestions/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { useCallback, useState } from 'react'
import { cn } from '../../lib/cn'
import { VHighlight } from './highlight'

export interface SearchSuggestion {
  value: string
  label?: string
  description?: string
  disabled?: boolean
}

export type SearchSuggestionSource = 'history' | 'suggestion'

export interface SearchHistory {
  items: readonly string[]
  record: (term: string) => void
  remove: (term: string) => void
  clear: () => void
}

export interface VSearchSuggestionsProps {
  items?: readonly SearchSuggestion[]
  history?: readonly string[]
  highlight?: string
  title?: string
  historyTitle?: string
  emptyText?: string
  disabled?: boolean
  loading?: boolean
  error?: string
  onSelect?: (value: string, source: SearchSuggestionSource) => void
  onRemove?: (term: string) => void
  onClear?: () => void
  onClose?: () => void
  onRetry?: () => void
  id?: string
  className?: ClassValue
  style?: MiniProgramHostProps['style']
}

export function useSearchHistory(limit = 5): SearchHistory {
  if (!Number.isSafeInteger(limit) || limit < 1) { throw new RangeError('useSearchHistory requires a positive safe integer limit') }
  const [entries, setEntries] = useState<readonly string[]>([])
  // Shrinking the limit evicts terms, rather than hiding them until the next increase.
  const items = entries.length > limit ? entries.slice(0, limit) : entries
  if (items !== entries) { setEntries(items) }

  const record = useCallback((term: string) => {
    const value = term.trim()
    if (!value) { return }
    const key = value.toLowerCase()
    setEntries((current) => {
      if (current[0] === value) { return current }
      const next = [value]
      for (const item of current) {
        if (next.length === limit) { break }
        if (item.toLowerCase() !== key) { next.push(item) }
      }
      return next
    })
  }, [limit])
  const remove = useCallback((term: string) => {
    const key = term.trim().toLowerCase()
    setEntries((current) => {
      const index = current.findIndex(item => item.toLowerCase() === key)
      if (index < 0) { return current }
      const next = current.slice()
      next.splice(index, 1)
      return next
    })
  }, [])
  const clear = useCallback(() => setEntries(current => current.length ? [] : current), [])
  return { items, record, remove, clear }
}

function checkTerm(seen: Set<string>, term: string, group: string) {
  const key = typeof term === 'string' && term.trim().toLowerCase()
  if (!key || seen.has(key)) { throw new TypeError(`VSearchSuggestions requires unique, non-empty ${group} values`) }
  seen.add(key)
}

export function VSearchSuggestions({
  items = [],
  history = [],
  highlight,
  title = '搜索建议',
  historyTitle = '最近搜索',
  emptyText = '暂无搜索建议',
  disabled = false,
  loading,
  error,
  onSelect,
  onRemove,
  onClear,
  onClose,
  onRetry,
  id,
  className,
  style,
}: VSearchSuggestionsProps) {
  const seen = new Set<string>()
  for (const item of items) { checkTerm(seen, item.value, 'suggestion') }
  seen.clear()
  for (const term of history) { checkTerm(seen, term, 'history') }

  function results() {
    if (loading) { return <Text className="varo-search-suggestions__loading">正在加载建议…</Text> }
    if (error) {
      return (
        <View className="varo-search-suggestions__status">
          <Text className="varo-search-suggestions__error">{error}</Text>
          {onRetry && (
            <Button
              key={`retry:${disabled}:${error}`}
              className="varo-search-suggestions__button varo-search-suggestions__retry"
              disabled={disabled}
              onTap={disabled ? undefined : () => onRetry()}
            >
              重试
            </Button>
          )}
        </View>
      )
    }
    if (!items.length) { return <Text className="varo-search-suggestions__empty">{emptyText}</Text> }
    return items.map(({ value, label, description, disabled: inactive }) => {
      const locked = disabled || !!inactive
      const content = (
        <>
          <VHighlight className="varo-search-suggestions__label" text={label?.trim() ? label : value} keywords={highlight} />
          {description && <VHighlight className="varo-search-suggestions__description" text={description} keywords={highlight} />}
        </>
      )
      if (!onSelect) { return <View key={value} className="varo-search-suggestions__item">{content}</View> }
      return (
        <Button
          key={JSON.stringify([value, label, description, locked, highlight])}
          className="varo-search-suggestions__button varo-search-suggestions__item"
          disabled={locked}
          onTap={locked ? undefined : () => onSelect(value, 'suggestion')}
        >
          {content}
        </Button>
      )
    })
  }

  return (
    <View id={id} className={cn('varo-search-suggestions', className)} style={style} onTap={event => event.stopPropagation()}>
      <View className="varo-search-suggestions__heading">
        <Text>{title}</Text>
        {onClose && (
          <Button
            key={`close:${disabled}`}
            className="varo-search-suggestions__button varo-search-suggestions__close"
            disabled={disabled}
            onTap={disabled ? undefined : () => onClose()}
          >
            收起
          </Button>
        )}
      </View>
      {results()}
      {history.length > 0 && (
        <>
          <View className="varo-search-suggestions__heading">
            <Text>{historyTitle}</Text>
            {onClear && (
              <Button
                key={JSON.stringify([disabled, history])}
                className="varo-search-suggestions__button varo-search-suggestions__clear"
                disabled={disabled}
                onTap={disabled ? undefined : () => onClear()}
              >
                清空记录
              </Button>
            )}
          </View>
          <View className="varo-search-suggestions__history">
            {history.map(term => (
              <View key={JSON.stringify([term, disabled])} className="varo-search-suggestions__pill">
                {onSelect
                  ? (
                      <Button
                        className="varo-search-suggestions__button varo-search-suggestions__history-item"
                        disabled={disabled}
                        onTap={disabled ? undefined : () => onSelect(term, 'history')}
                      >
                        {term}
                      </Button>
                    )
                  : <View className="varo-search-suggestions__history-item">{term}</View>}
                {onRemove && (
                  <Button
                    className="varo-search-suggestions__button varo-search-suggestions__remove"
                    disabled={disabled}
                    onTap={disabled ? undefined : () => onRemove(term)}
                  >
                    移除
                  </Button>
                )}
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  )
}
