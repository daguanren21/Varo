// Generated from registry/components/timeline/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'

const hasOwn = Object.prototype.hasOwnProperty
const statusText = {
  pending: '待处理',
  active: '进行中',
  complete: '已完成',
  error: '失败',
}

export type TimelineStatus = keyof typeof statusText

export interface TimelineItem {
  id: string
  title: string
  status?: TimelineStatus
  detail?: string
  timeLabel?: string
  statusLabel?: string
  busy?: boolean
  disabled?: boolean
}

export interface VTimelineProps<T extends TimelineItem = TimelineItem> {
  items: readonly T[]
  title?: string
  loading?: boolean
  disabled?: boolean
  error?: string
  emptyText?: string
  onSelect?: (id: string) => void
  renderAction?: (item: T, index: number) => ReactNode
  id?: string
  className?: ClassValue
  style?: MiniProgramHostProps['style']
}

export function VTimeline<T extends TimelineItem>({
  items,
  title,
  loading,
  disabled,
  error,
  emptyText = '暂无记录',
  onSelect,
  renderAction,
  id,
  className,
  style,
}: VTimelineProps<T>) {
  const ids = new Set<string>()
  const rows = items.map((item, index) => {
    const { id, title, status = 'pending', statusLabel, timeLabel, detail, busy } = item
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) {
      throw new TypeError('VTimeline requires unique, non-empty item IDs')
    }
    ids.add(id)
    if (typeof title !== 'string' || !title.trim()) { throw new TypeError('VTimeline requires a non-empty item title') }
    if (typeof status !== 'string' || !hasOwn.call(statusText, status)) {
      throw new TypeError('VTimeline requires a valid item status')
    }

    const locked = Boolean(loading || disabled || busy || item.disabled)
    // Retire queued native taps on a changed row or lock without sending its ID to the host.
    const key = onSelect || renderAction
      ? JSON.stringify([id, index, title, status, statusLabel, timeLabel, detail, locked])
      : id
    const summary = (
      <>
        <Text className="varo-timeline__title">{title}</Text>
        <Text className="varo-timeline__status">{statusLabel?.trim() ? statusLabel : statusText[status]}</Text>
        {timeLabel?.trim() && <Text className="varo-timeline__time">{timeLabel}</Text>}
        {detail?.trim() && <Text className="varo-timeline__detail">{detail}</Text>}
        {busy && <Text className="varo-timeline__busy">处理中…</Text>}
      </>
    )
    return (
      <View key={key} className={`varo-timeline__item varo-status-${status}`}>
        {index < items.length - 1 && <View className="varo-timeline__line" />}
        <View className="varo-timeline__marker" />
        {onSelect
          ? (
              <Button
                className={cn('varo-timeline__summary', !locked && 'varo-clickable-true')}
                disabled={locked}
                onTap={locked ? undefined : () => onSelect(id)}
              >
                {summary}
              </Button>
            )
          : <View className="varo-timeline__summary">{summary}</View>}
        {renderAction?.(item, index)}
      </View>
    )
  })

  return (
    <View id={id} className={cn('varo-timeline', className)} style={style} onTap={event => event.stopPropagation()}>
      {title && <Text className="varo-timeline__heading">{title}</Text>}
      {loading && <Text className="varo-timeline__loading">正在加载…</Text>}
      {error && <Text className="varo-timeline__error">{error}</Text>}
      {!loading && !error && !items.length && <Text className="varo-timeline__empty">{emptyText}</Text>}
      {rows}
    </View>
  )
}
