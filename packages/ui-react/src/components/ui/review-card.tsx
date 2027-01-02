// Generated from registry/components/review-card/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Text, View } from '@weapp-vite/react'
import { useMemo, useState } from 'react'
import { cn } from '../../lib/cn'
import { VButton } from './button'

export interface VReviewCardProps {
  author: string
  body: string
  className?: ClassValue
  collapseText?: string
  createdAt?: string
  disabled?: boolean
  expandText?: string
  helpfulByViewer?: boolean
  helpfulCount?: number
  helpfulText?: string
  id?: string
  loading?: boolean
  loadingText?: string
  markedText?: string
  onHelpful?: (reviewId: string) => void
  previewLength?: number
  rating?: number
  reviewId: string
  style?: MiniProgramHostProps['style']
}

function excerpt(body: string, limit: number) {
  if (!Number.isSafeInteger(limit) || limit < 1) { throw new RangeError('VReviewCard previewLength must be a positive safe integer') }
  if (body.length <= limit) { return }
  // Only scan the displayed prefix. A UTF-16 cut can split a supplementary character.
  let end = 0
  let count = 0
  for (const character of body) {
    if (count === limit) { return `${body.slice(0, end)}…` }
    end += character.length
    count++
  }
}

function ReviewBody({ body, previewLength = 120, expandText, collapseText }: Pick<VReviewCardProps, 'body' | 'previewLength' | 'expandText' | 'collapseText'>) {
  const [expanded, setExpanded] = useState(false)
  const preview = useMemo(() => excerpt(body, previewLength), [body, previewLength])
  return (
    <>
      <Text className="varo-review-card__body">{expanded ? body : preview ?? body}</Text>
      {preview != null && (
        <VButton
          key={String(expanded)}
          className="varo-review-card__toggle"
          variant="text"
          size="sm"
          onClick={(event) => { event.stopPropagation(); setExpanded(!expanded) }}
        >
          {expanded ? collapseText ?? '收起全文' : expandText ?? '展开全文'}
        </VButton>
      )}
    </>
  )
}

export function VReviewCard(props: VReviewCardProps) {
  const { author, body, createdAt, helpfulByViewer, helpfulCount, loading, onHelpful, rating, reviewId } = props
  if (!reviewId.trim()) { throw new TypeError('VReviewCard requires a non-empty reviewId') }
  if (rating != null && (!Number.isFinite(rating) || rating < 0 || rating > 5)) {
    throw new RangeError('VReviewCard rating must be between 0 and 5')
  }
  if (helpfulCount != null && (!Number.isSafeInteger(helpfulCount) || helpfulCount < 0)) {
    throw new RangeError('VReviewCard helpfulCount must be a non-negative safe integer')
  }
  const locked = Boolean(props.disabled || loading || helpfulByViewer || !onHelpful)
  const label = helpfulByViewer ? props.markedText ?? '已标记有帮助' : props.helpfulText ?? '有帮助'
  return (
    <View key={reviewId} id={props.id} className={cn('varo-review-card', props.className)} style={props.style}>
      <View className="varo-review-card__header">
        <Text className="varo-review-card__author">{author}</Text>
        {createdAt && <Text className="varo-review-card__date">{createdAt}</Text>}
        {rating != null && rating > 0 && <Text className="varo-review-card__rating">{`${rating} / 5`}</Text>}
      </View>
      <ReviewBody key={`body:${body}`} body={body} previewLength={props.previewLength} expandText={props.expandText} collapseText={props.collapseText} />
      {(helpfulCount != null || helpfulByViewer || onHelpful != null) && (
        <VButton
          key={`helpful:${locked}`}
          className="varo-review-card__helpful"
          size="sm"
          variant="outline"
          shape="round"
          disabled={locked}
          loading={loading}
          loadingText={props.loadingText ?? '处理中'}
          onClick={locked ? undefined : (event) => { event.stopPropagation(); onHelpful?.(reviewId) }}
        >
          {helpfulCount == null ? label : `${label} ${helpfulCount}`}
        </VButton>
      )}
    </View>
  )
}
