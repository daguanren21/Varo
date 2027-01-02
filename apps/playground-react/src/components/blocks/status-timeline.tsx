// Generated from registry/blocks/status-timeline/react.tsx; edit the Registry source.
import type { TimelineEntry, TimelineIntent } from './status-timeline-actions'
import { VButton } from '@varo-ui/react'
import { VTimeline } from '@varo-ui/react'
import { canRequestTimeline } from './status-timeline-actions'

export interface StatusTimelineProps {
  entries: readonly TimelineEntry[]
  title?: string
  loading?: boolean
  disabled?: boolean
  error?: string
  onIntent?: (intent: TimelineIntent) => void
}

const actionStyle = { minHeight: '44px', maxWidth: '100%', padding: '6px 12px', whiteSpace: 'normal' }

export function StatusTimeline({ entries, title = '状态记录', loading, disabled, error, onIntent }: StatusTimelineProps) {
  const blocked = Boolean(loading || disabled)
  function actions(entry: TimelineEntry) {
    function request(action: TimelineIntent['action']) {
      if (canRequestTimeline(entry, action, blocked)) { onIntent?.({ action, id: entry.id }) }
    }
    return (
      <>
        {entry.canRetry === true && (
          <VButton
            className="varo-status-timeline__retry"
            variant="outline"
            size="sm"
            style={actionStyle}
            disabled={!canRequestTimeline(entry, 'retry', blocked)}
            onClick={() => request('retry')}
          >
            重试
          </VButton>
        )}
        {entry.canDetail === true && (
          <VButton
            className="varo-status-timeline__detail"
            variant="text"
            size="sm"
            style={actionStyle}
            disabled={!canRequestTimeline(entry, 'detail', blocked)}
            onClick={() => request('detail')}
          >
            查看详情
          </VButton>
        )}
      </>
    )
  }

  return (
    <VTimeline
      className="varo-status-timeline"
      items={entries}
      title={title}
      loading={loading}
      disabled={disabled}
      error={error}
      renderAction={onIntent ? actions : undefined}
    />
  )
}
