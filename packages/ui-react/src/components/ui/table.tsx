// Generated from registry/components/table/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { TableSorter, VTableSort } from './table-order'
import { createCheckboxGroupSelection } from '@varo-ui/headless'
import { Button, View } from '@weapp-vite/react'
import { useMemo } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'
import { NativeScrollView } from '../../lib/varo-react-host'
import { VCheckbox } from './checkbox'
import { checkboxBulkKey } from './checkbox-bulk-key'
import { VIcon } from './icon'
import { nextTableSort, tableRows } from './table-order'

export type { VTableSort } from './table-order'

export interface VTableColumn<T extends object> {
  align?: 'left' | 'center' | 'right'
  key: Extract<keyof T, string>
  render?: (row: T, index: number) => ReactNode
  sorter?: TableSorter<T>
  title: ReactNode
  width?: number
}

type RowKey = string | number

export interface VTableProps<T extends object, K extends RowKey = RowKey> {
  bordered?: boolean
  className?: ClassValue
  columns: readonly VTableColumn<T>[]
  data: readonly T[]
  defaultSelectedKeys?: readonly K[]
  defaultSort?: VTableSort | null
  disabled?: boolean
  emptyText?: ReactNode
  id?: string
  isRowDisabled?: (row: T) => boolean
  loading?: boolean
  loadingText?: ReactNode
  onSelectionChange?: (keys: K[]) => void
  onSortChange?: (next: VTableSort | null) => void
  rowKey: (row: T) => K
  scrollX?: number
  selectable?: boolean
  selectedKeys?: readonly K[]
  showHeader?: boolean
  sort?: VTableSort | null
  striped?: boolean
  style?: MiniProgramHostProps['style']
  summary?: ReactNode
}

function layout<T extends object>(columns: readonly VTableColumn<T>[]) {
  if (!columns.length) { throw new Error('VTable requires at least one column') }
  const keys = new Set<string>()
  const flexible = columns.some(column => column.width == null)
  return columns.map((column) => {
    const { key, width } = column
    if (typeof key !== 'string' || !key || keys.has(key)) { throw new Error('VTable requires unique nonempty column keys') }
    keys.add(key)
    if (width != null && (!Number.isFinite(width) || width <= 0)) {
      throw new RangeError('VTable column width must be a positive finite number')
    }
    return {
      column,
      align: `varo-align-${column.align ?? 'left'}`,
      style: width == null ? undefined : { flex: `${flexible ? 0 : 1} 1 ${width}px` },
    }
  })
}

export function VTable<T extends object, K extends RowKey = RowKey>(props: VTableProps<T, K>) {
  const { columns, data, id, loading, rowKey, scrollX, selectable, style } = props
  if (scrollX != null && (!Number.isFinite(scrollX) || scrollX <= 0)) {
    throw new RangeError('VTable scrollX must be a positive finite width')
  }
  const cells = useMemo(() => layout(columns), [columns])
  const blocked = Boolean(loading || props.disabled)
  // null means a controlled unsorted table. Only undefined opts into local state.
  const sort = useControllableValue<VTableSort | false>(props.sort === null ? false : props.sort, props.defaultSort ?? false)
  const sorting = sort.value.value
  const active = sorting ? columns.find(column => column.key === sorting.key && column.sorter) : undefined
  const order = sorting ? sorting.order : undefined
  const disabledRow = selectable ? props.isRowDisabled : undefined
  const rows = useMemo(
    () => loading ? [] : tableRows(data, rowKey, disabledRow, active, order),
    [loading, data, rowKey, disabledRow, active, order],
  )
  const initial = useMemo(() => props.defaultSelectedKeys?.slice() ?? [], [])
  const selected = useControllableValue<readonly K[]>(props.selectedKeys, initial)
  const value = selected.value.value
  const snapshot = () => createCheckboxGroupSelection({ items: rows, value: selected.value.value, disabled: blocked })
  const selection = selectable ? snapshot() : undefined

  function changeSort(key: string) {
    const next = nextTableSort(sort.value.value, key)
    sort.onUpdate(next)
    props.onSortChange?.(next ? { ...next } : null)
  }

  function toggle(id?: K) {
    // A second native tap may arrive before an uncontrolled change commits.
    const current = selected.value.value === value ? selection : snapshot()
    const next = id === undefined ? current?.toggleAll() : current?.toggle(id)
    if (!next) { return }
    selected.onUpdate(next)
    props.onSelectionChange?.(props.selectedKeys === undefined ? next.slice() : next)
  }

  const className = cn('varo-table', props.bordered && 'varo-bordered-true', props.className)
  const rowStyle = scrollX == null ? undefined : { minWidth: `${scrollX}px` }
  const content = (
    <>
      {props.showHeader !== false && (
        <View className="varo-table__header" style={rowStyle}>
          {selection && (
            <VCheckbox
              key={checkboxBulkKey(rows)}
              className="varo-table__all"
              checked={selection.checked}
              indeterminate={selection.indeterminate}
              disabled={!selection.canToggleAll}
              onChange={() => toggle()}
            />
          )}
          {cells.map(({ column, align, style }) => {
            const { key, title } = column
            if (!column.sorter) {
              return <View key={key} className={`varo-table__heading ${align}`} style={style}>{title}</View>
            }
            const direction = active === column ? order : undefined
            return (
              <Button
                key={key}
                className={cn('varo-table__heading varo-table__sort', align, direction && `varo-order-${direction}`)}
                style={style}
                disabled={blocked}
                onTap={blocked ? undefined : () => changeSort(key)}
              >
                {title}
                <View className="varo-table__arrows">
                  <VIcon name="chevron-up" size={12} />
                  <VIcon name="chevron-down" size={12} />
                </View>
              </Button>
            )
          })}
        </View>
      )}
      {loading
        ? <View className="varo-table__loading">{props.loadingText ?? '加载中…'}</View>
        : !rows.length
            ? <View className="varo-table__empty">{props.emptyText ?? '暂无数据'}</View>
            : rows.map(({ row, value, disabled }, index) => (
                <View
                  key={`${typeof value}:${value}`}
                  className={cn('varo-table__row', props.striped && index % 2 === 1 && 'varo-striped-true', disabled && 'varo-disabled-true')}
                  style={rowStyle}
                >
                  {selection && (
                    <VCheckbox
                      className="varo-table__check"
                      checked={selection.isChecked(value)}
                      disabled={!selection.canToggle(value)}
                      onChange={() => toggle(value)}
                    />
                  )}
                  {cells.map(({ column, align, style }) => (
                    <View key={column.key} className={`varo-table__cell ${align}`} style={style}>
                      {column.render ? column.render(row, index) : String(row[column.key] ?? '')}
                    </View>
                  ))}
                </View>
              ))}
      {!loading && props.summary != null && typeof props.summary !== 'boolean' && props.summary !== '' && (
        <View className="varo-table__summary">{props.summary}</View>
      )}
    </>
  )
  return scrollX == null
    ? <View id={id} className={className} style={style}>{content}</View>
    : <NativeScrollView id={id} className={className} style={style} value={{ scrollX: true }}>{content}</NativeScrollView>
}
