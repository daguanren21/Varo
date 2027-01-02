// Generated from registry/components/compare-bar/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { VButton } from './button'
import { VIcon } from './icon'

export interface CompareBarItem {
  id: string
  label: string
  removable?: boolean
}

export interface VCompareBarProps {
  className?: ClassValue
  clearText?: string
  compareText?: string
  countText?: (count: number, max?: number) => string
  disabled?: boolean
  id?: string
  items: readonly CompareBarItem[]
  loading?: boolean
  loadingText?: string
  max?: number
  min?: number
  onClear?: (ids: string[]) => void
  onCompare?: (ids: string[]) => void
  onRemove?: (id: string) => void
  overflowText?: string
  removeText?: string
  style?: MiniProgramHostProps['style']
}

export function VCompareBar(props: VCompareBarProps) {
  const { items, min = 2, max, disabled, loading, onClear, onCompare, onRemove } = props
  if (!Number.isSafeInteger(min) || min < 1 || (max != null && (!Number.isSafeInteger(max) || max < min))) {
    throw new RangeError('VCompareBar requires positive safe integer limits with min <= max')
  }
  const ids = new Set<string>()
  let canClear = Boolean(onClear && items.length && !disabled && !loading)
  for (const item of items) {
    if (!item.id.trim() || ids.has(item.id)) { throw new TypeError('VCompareBar requires unique, non-empty item IDs') }
    ids.add(item.id)
    if (item.removable === false) { canClear = false }
  }
  const count = items.length
  const overflow = max != null && count > max
  const canCompare = Boolean(onCompare && !disabled && !loading && count >= min && !overflow)
  // Retire queued chip and bulk taps when the order or membership changes.
  const selection = [...ids]
  const selectionKey = JSON.stringify(selection)
  return (
    <View id={props.id} className={cn('varo-compare-bar', props.className)} style={props.style}>
      {count > 0 && (
        <View key={`chips:${selectionKey}`} className="varo-compare-bar__items">
          {items.map(({ id, label, removable }) => {
            const enabled = !disabled && !loading && removable !== false && !!onRemove
            return (
              <Button
                key={`${id}:${enabled}`}
                className="varo-compare-bar__item"
                disabled={!enabled}
                onTap={(event) => {
                  event.stopPropagation()
                  if (enabled) { onRemove(id) }
                }}
              >
                {enabled && <Text className="varo-compare-bar__remove-label">{props.removeText ?? '移出比较：'}</Text>}
                <Text className="varo-compare-bar__label">{label}</Text>
                {enabled && <VIcon name="close" size={16} />}
              </Button>
            )
          })}
        </View>
      )}
      {overflow && <Text className="varo-compare-bar__overflow">{props.overflowText ?? `最多比较 ${max} 件，请先移出部分商品`}</Text>}
      <View className="varo-compare-bar__actions" key={selectionKey}>
        <Text className="varo-compare-bar__count">
          {props.countText?.(count, max) ?? (max == null ? `已选 ${count} 件` : `已选 ${count} / ${max} 件`)}
        </Text>
        {onClear && (
          <VButton
            key={`clear:${canClear}`}
            className="varo-compare-bar__clear"
            size="sm"
            variant="text"
            disabled={!canClear}
            onClick={(event) => {
              event.stopPropagation()
              onClear(selection.slice())
            }}
          >
            {props.clearText ?? '清空'}
          </VButton>
        )}
        <VButton
          key={`compare:${canCompare}`}
          className="varo-compare-bar__compare"
          disabled={!canCompare}
          loading={loading}
          loadingText={props.loadingText ?? '处理中'}
          onClick={(event) => {
            event.stopPropagation()
            onCompare?.(selection.slice())
          }}
        >
          {props.compareText ?? '开始比较'}
        </VButton>
      </View>
    </View>
  )
}
