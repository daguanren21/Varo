// Generated from registry/components/virtual-list/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Button, View } from '@weapp-vite/react'
import { memo, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { NativeScrollView } from '../../lib/varo-react-host'

export interface VirtualListItem {
  id: string | number
}

export interface VVirtualListProps<Item extends VirtualListItem = VirtualListItem> {
  className?: ClassValue
  defaultScrollToIndex?: number
  disabled?: boolean
  emptyText?: string
  errorText?: string
  finished?: boolean
  finishedText?: string
  height: number
  id?: string
  itemHeight: number | ((item: Item, index: number) => number)
  items: readonly Item[]
  loading?: boolean
  loadingText?: string
  loadText?: string
  measuredHeights?: ReadonlyMap<VirtualListItem['id'], number>
  onIndexChange?: (index: number) => void
  onLoad?: () => void
  onRetry?: () => void
  overscan?: number
  renderItem: (item: Item, index: number) => ReactNode
  retryText?: string
  scrollToIndex?: number
  style?: MiniProgramHostProps['style']
}

function pixels(value: number) {
  if (!Number.isFinite(value) || value < 1) { throw new RangeError('Virtual list heights must be at least 1px') }
  return value
}

function measure<Item extends VirtualListItem>(
  items: readonly Item[],
  itemHeight: VVirtualListProps<Item>['itemHeight'],
  measured?: VVirtualListProps<Item>['measuredHeights'],
) {
  const count = items.length
  const fixed = typeof itemHeight === 'number' ? pixels(itemHeight) : 0
  const starts = fixed && !measured?.size ? undefined : [0]
  const indexes = new Map<VirtualListItem['id'], number>()
  for (let i = 0; i < count; i++) {
    const item = items[i]
    const { id } = item
    if ((typeof id !== 'string' && !Number.isFinite(id)) || indexes.has(id)) {
      throw new Error('Virtual list items require unique string or finite numeric IDs')
    }
    indexes.set(id, i)
    if (starts) {
      const size = measured?.get(id) ?? (typeof itemHeight === 'number' ? fixed : itemHeight(item, i))
      starts.push(starts[i] + pixels(size))
    }
  }
  function offset(index: number) { return starts ? starts[index] : index * fixed }
  function row(index: number) {
    if (!Number.isFinite(index)) { throw new RangeError('Virtual list indexes must be finite') }
    return Math.max(0, Math.min(count - 1, Math.trunc(index)))
  }
  // At an exact boundary the next row starts the viewport but is excluded at its bottom.
  function locate(px: number, end = false) {
    if (!starts) { return end ? Math.ceil(px / fixed) : Math.floor(px / fixed) }
    let low = 0
    let high = count
    while (low < high) {
      const mid = Math.floor((low + high) / 2)
      if (end ? starts[mid] < px : starts[mid + 1] <= px) { low = mid + 1 }
      else { high = mid }
    }
    return low
  }
  const total = offset(count)
  if (!Number.isFinite(total)) { throw new RangeError('Virtual list total height must be finite') }
  return { items, indexes, offset, locate, row, total }
}

// One native host owns the live pixels between commands. Subscribe to window
// changes, but take an exact snapshot when replacing that host.
function createPosition(command: number) {
  let top = command
  let windowTop = command
  let notify: (() => void) | undefined
  return {
    command,
    current: () => top,
    visible: () => windowTop,
    subscribe(listener: () => void) {
      notify = listener
      return () => { notify = undefined }
    },
    move(next: number, windowChanged: boolean) {
      top = next
      if (windowChanged) {
        windowTop = next
        notify?.()
      }
    },
  }
}

function VirtualRow<Item extends VirtualListItem>({ height, index, item, renderItem }: {
  height: number
  index: number
  item: Item
  renderItem: VVirtualListProps<Item>['renderItem']
}) {
  return (
    <View className="varo-virtual-list__row" style={{ height }}>
      {renderItem(item, index)}
    </View>
  )
}

const Row = memo(VirtualRow) as typeof VirtualRow

export function VVirtualList<Item extends VirtualListItem>({
  className,
  defaultScrollToIndex = 0,
  disabled,
  emptyText,
  errorText,
  finished,
  finishedText,
  height,
  id,
  itemHeight,
  items,
  loading,
  loadingText,
  loadText,
  measuredHeights,
  onIndexChange,
  onLoad,
  onRetry,
  overscan = 2,
  renderItem,
  retryText,
  scrollToIndex,
  style,
}: VVirtualListProps<Item>) {
  const { messages } = useVaroConfig()
  if (!Number.isSafeInteger(overscan) || overscan < 0) { throw new RangeError('overscan must be a non-negative integer') }
  const layout = useMemo(() => measure(items, itemHeight, measuredHeights), [items, itemHeight, measuredHeights])
  const { offset, locate, total } = layout
  const max = Math.max(0, total - pixels(height))
  const target = scrollToIndex == null ? undefined : layout.row(scrollToIndex)
  const paused = Boolean(disabled)
  const [stored, setView] = useState(() => ({
    layout,
    height,
    target,
    paused,
    revision: 0,
    position: createPosition(Math.min(max, offset(target ?? layout.row(defaultScrollToIndex)))),
  }))
  const [proposal, setProposal] = useState<{ index: number, previous: number }>()
  const requested = useRef(false)
  useLayoutEffect(() => { requested.current = false }, [items.length, loading, finished, errorText])

  const accepted = proposal && proposal.index === target
  const resized = stored.layout !== layout || stored.height !== height
  const replace = resized || stored.paused !== paused || (!accepted && (proposal != null || stored.target !== target))
  let top = useSyncExternalStore(stored.position.subscribe, replace ? stored.position.current : stored.position.visible)
  let view = stored
  if (proposal || replace) {
    if (proposal && !accepted) { top = proposal.previous }
    if (!accepted && target != null && stored.target !== target) {
      top = Math.min(max, offset(target))
    }
    else if (!items.length) { top = 0 }
    else if (resized) {
      const previous = stored.layout.locate(top)
      const key = stored.layout.items[previous]?.id
      const next = target ?? layout.indexes.get(key) ?? layout.row(previous)
      const within = items[next].id === key ? top - stored.layout.offset(previous) : 0
      const desired = offset(next) + within
      const bottom = offset(next + 1)
      top = Math.min(max, desired < bottom ? desired : bottom - 1)
    }
    // Retire queued native events on jumps, replacements and refused controlled moves.
    view = {
      layout,
      height,
      target,
      paused,
      revision: stored.revision + (replace ? 1 : 0),
      position: replace ? createPosition(top) : stored.position,
    }
    setView(view)
    if (proposal) { setProposal(undefined) }
  }

  const first = locate(top)
  const last = locate(top + height, true)
  const start = Math.max(0, first - overscan)
  const end = Math.min(items.length, last + overscan)
  const rows = useMemo(() => {
    const nodes: ReactNode[] = []
    for (let i = start; i < end; i++) {
      const item = items[i]
      nodes.push(
        <Row key={`${typeof item.id}:${item.id}`} item={item} index={i} height={offset(i + 1) - offset(i)} renderItem={renderItem} />,
      )
    }
    return nodes
  }, [end, items, offset, renderItem, start])

  function request(retry = false) {
    const action = retry ? onRetry ?? onLoad : onLoad
    if (!action || disabled || loading || finished || Boolean(errorText) !== retry || requested.current) { return }
    requested.current = true
    action()
  }
  const reachEnd = useEffectEvent(() => {
    if (max > 0 && top === max) { request() }
  })
  useLayoutEffect(() => { reachEnd() }, [max, top])
  const scroll: HostEventHandler = ({ detail, target: source, currentTarget }) => {
    const value = detail.scrollTop
    if (source !== currentTarget || !items.length || typeof value !== 'number' || !Number.isFinite(value)) { return }
    const next = Math.min(max, Math.max(0, value))
    const previous = view.position.current()
    if (next === previous) { return }
    const index = locate(next)
    const changed = index !== first || locate(next + height, true) !== last
    if (index !== first && target != null) { setProposal({ index, previous }) }
    view.position.move(next, changed)
    if (index !== first) { onIndexChange?.(index) }
    if (!changed && next === max) { request() }
  }
  const lower: HostEventHandler = ({ detail, target, currentTarget }) => {
    if (target === currentTarget && (!detail.direction || detail.direction === 'bottom')) { request() }
  }
  const retry = Boolean(errorText)
  const viewport = { height: items.length ? height : 0 }
  let status: string | undefined
  if (loading) { status = loadingText ?? messages.loading }
  else if (finished && items.length) { status = finishedText ?? messages.noMore }
  else if (retry && !finished) { status = errorText }
  else if (!items.length) { status = emptyText ?? messages.empty }
  return (
    <View id={id} className={cn('varo-virtual-list', className)} style={style}>
      {disabled
        ? (
            <View className="varo-virtual-list__viewport" style={viewport}>
              <View style={{ marginTop: offset(start) - top }}>{rows}</View>
            </View>
          )
        : (
            <NativeScrollView
              key={view.revision}
              className="varo-virtual-list__viewport"
              style={viewport}
              value={{ scrollTop: view.position.command, scrollWithAnimation: false }}
              onScroll={scroll}
              onScrollToLower={lower}
            >
              <View className="varo-virtual-list__before" style={{ height: offset(start) }} />
              {rows}
              <View className="varo-virtual-list__after" style={{ height: total - offset(end) }} />
            </NativeScrollView>
          )}
      {status && <View className="varo-virtual-list__status">{status}</View>}
      {!loading && !finished && (onLoad || (retry && onRetry)) && (
        <Button key={retry ? 'retry' : 'load'} className="varo-virtual-list__action" disabled={disabled} onTap={() => request(retry)}>
          {retry ? retryText ?? messages.retry : loadText ?? messages.loadMore}
        </Button>
      )}
    </View>
  )
}
