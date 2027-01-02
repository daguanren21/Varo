// Generated from registry/components/table/table-order.ts; edit the Registry source.
export interface VTableSort {
  key: string
  order: 'asc' | 'desc'
}

export type TableSorter<T> = boolean | 'remote' | ((left: T, right: T) => number)

export function nextTableSort(current: VTableSort | false, key: string): VTableSort | false {
  if (!current || current.key !== key) { return { key, order: 'asc' } }
  return current.order === 'asc' ? { key, order: 'desc' } : false
}

// Keep missing values at the end in both directions. Mixed columns order numbers
// separately from text so numeric and string comparisons remain transitive.
function compareValues(a: unknown, b: unknown, direction: number) {
  if (a === b) { return 0 }
  const emptyA = a == null || Number.isNaN(a)
  const emptyB = b == null || Number.isNaN(b)
  if (emptyA || emptyB) { return Number(emptyA) - Number(emptyB) }
  if (typeof a === 'number') {
    return typeof b === 'number' ? (a < b ? -direction : direction) : -direction
  }
  if (typeof b === 'number') { return direction }
  const left = String(a)
  const right = String(b)
  return left === right ? 0 : left < right ? -direction : direction
}

export function tableRows<T extends object, K extends string | number>(
  data: readonly T[],
  rowKey: (row: T) => K,
  isRowDisabled: ((row: T) => boolean) | undefined,
  column: { key: keyof T, sorter?: TableSorter<T> } | undefined,
  order: VTableSort['order'] | undefined,
) {
  const keys = new Set<K>()
  const rows = data.map((row) => {
    const value = rowKey(row)
    if (typeof value === 'string' ? !value : !Number.isFinite(value)) {
      throw new TypeError('VTable row keys must be nonempty strings or finite numbers')
    }
    if (keys.has(value)) { throw new Error(`Duplicate VTable row key: ${value}`) }
    keys.add(value)
    return { row, value, disabled: isRowDisabled?.(row) }
  })
  if (!column?.sorter || column.sorter === 'remote' || !order) { return rows }
  const { key, sorter } = column
  const direction = order === 'asc' ? 1 : -1
  return rows.sort(typeof sorter === 'function'
    ? (a, b) => direction * sorter(a.row, b.row)
    : (a, b) => compareValues(a.row[key], b.row[key], direction))
}
