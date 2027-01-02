// Generated from registry/blocks/retail-reviews/react.tsx; edit the Registry source.
import type { RetailReview, RetailReviewDraft } from './retail-reviews.types'
import { Text } from '@weapp-vite/react'
import { VButton } from '@varo-ui/react'
import { VEmpty } from '@varo-ui/react'
import { VRate } from '@varo-ui/react'
import { VReviewCard } from '@varo-ui/react'
import { VSpace } from '@varo-ui/react'
import { VTextarea } from '@varo-ui/react'

export interface RetailReviewsProps {
  items: readonly RetailReview[]
  draft: RetailReviewDraft
  canSubmit?: boolean
  ratingSummary?: string
  previewLength?: number
  draftError?: string
  loading?: boolean
  disabled?: boolean
  busy?: boolean
  error?: string
  onDraftChange?: (draft: RetailReviewDraft) => void
  onSubmit?: (draft: RetailReviewDraft) => void
  onHelpful?: (id: string) => void
}

export function RetailReviews({
  items,
  draft,
  canSubmit,
  ratingSummary,
  previewLength,
  draftError,
  loading,
  disabled,
  busy,
  error,
  onDraftChange,
  onSubmit,
  onHelpful,
}: RetailReviewsProps) {
  if (!Number.isInteger(draft.rating) || draft.rating < 0 || draft.rating > 5) {
    throw new RangeError('RetailReviews draft rating must be an integer from 0 to 5')
  }
  const ids = new Set<string>()
  const blocked = loading || disabled || busy
  const editDisabled = blocked || !onDraftChange
  const submitDisabled = blocked || canSubmit !== true || !onSubmit

  return (
    <VSpace className="varo-retail-reviews" direction="vertical" align="stretch" gap={12} style={{ wordBreak: 'break-all' }}>
      <Text style={{ fontSize: '20px', fontWeight: 600 }}>商品评价</Text>
      {ratingSummary && <Text className="varo-retail-reviews__summary">{ratingSummary}</Text>}
      {loading && <Text>正在加载评价…</Text>}
      {error && <Text style={{ color: 'var(--varo-ui-danger-text)' }}>{error}</Text>}
      {!loading && !items.length && <VEmpty size="sm" title="暂无评价" description="评价内容与审核结果由应用提供" />}
      {items.map((item) => {
        if (ids.has(item.id)) { throw new TypeError('RetailReviews requires unique review IDs') }
        ids.add(item.id)
        return (
          <VReviewCard
            key={item.id}
            reviewId={item.id}
            author={item.author}
            body={item.body}
            rating={item.rating}
            createdAt={item.createdAt}
            previewLength={previewLength}
            helpfulCount={item.helpfulCount}
            helpfulByViewer={item.helpfulByViewer}
            disabled={blocked || item.disabled}
            loading={item.busy}
            onHelpful={item.canHelpful === true ? onHelpful : undefined}
          />
        )
      })}
      <Text style={{ fontWeight: 600 }}>写评价</Text>
      <Text>{draft.rating ? `我的评分：${draft.rating} 分，再点一次可清除` : '点选星星评分（1–5 分）'}</Text>
      <VRate
        className="varo-retail-reviews__rate"
        value={draft.rating}
        allowClear
        disabled={editDisabled}
        onChange={editDisabled ? undefined : rating => onDraftChange({ ...draft, rating })}
      />
      <VTextarea
        className="varo-retail-reviews__body"
        label="评价内容"
        placeholder="描述真实的使用体验"
        rows={4}
        value={draft.body}
        disabled={editDisabled}
        onChange={editDisabled ? undefined : body => onDraftChange({ ...draft, body })}
      />
      {/* Retiring an old submit target should patch only the actions, not resend every review. */}
      <VSpace direction="vertical" align="stretch" gap={8}>
        {draftError && <Text className="varo-retail-reviews__error" style={{ color: 'var(--varo-ui-danger-text)' }}>{draftError}</Text>}
        <VButton
          key={submitDisabled ? 'disabled' : `${draft.rating}:${draft.body}`}
          className="varo-retail-reviews__submit"
          disabled={submitDisabled}
          loading={busy}
          loadingText="等待应用处理…"
          onClick={submitDisabled ? undefined : () => onSubmit({ ...draft })}
        >
          提交评价
        </VButton>
      </VSpace>
    </VSpace>
  )
}
