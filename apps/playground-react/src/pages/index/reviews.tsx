import type { RetailReview, RetailReviewDraft } from '../../components/blocks/retail-reviews.types'
import { VButton, VDrawer, VReviewCard } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { RetailReviews } from '../../components/blocks/retail-reviews'

export interface ReviewSession {
  items: readonly RetailReview[]
  draft: RetailReviewDraft
}

interface ProductReviewsProps {
  productId: string
  title: string
  initial?: ReviewSession
  onExit: (session: ReviewSession, backToDetail: boolean) => void
}

const example: RetailReview = {
  id: 'lime-sample',
  author: '同行旅客',
  createdAt: '示例评价',
  rating: 4,
  body: '青柠味比较清爽，冰过之后更好喝。罐子不大，放在背包侧袋里很方便。\n开罐后没法重新密封，建议在休息站喝完再上车。',
  helpfulCount: 2,
  helpfulByViewer: false,
  canHelpful: true,
}

export function ProductReviews({ productId, title, initial, onExit }: ProductReviewsProps) {
  const [items, setItems] = useState<readonly RetailReview[]>(() => initial?.items ?? (productId === 'lime' ? [example] : []))
  const [draft, setDraft] = useState<RetailReviewDraft>(() => initial?.draft ?? { rating: 0, body: '' })
  const [error, setError] = useState('')
  const [pending, setPending] = useState<RetailReviewDraft | null>(null)
  const summary = items.length
    ? `${items.length} 条本地评价 · 均分 ${(items.reduce((sum, item) => sum + item.rating, 0) / items.length).toFixed(1)} / 5`
    : '尚无评分'

  function submit(value: RetailReviewDraft) {
    if (!value.rating) { setError('请选择 1 至 5 分'); return }
    const body = value.body.trim()
    if (!/^(?:\S\s*){5}/u.test(body)) { setError('请填写至少 5 个非空白字符'); return }
    setPending({ rating: value.rating, body })
    setError('')
  }

  function accept(review: RetailReviewDraft) {
    setItems([{
      ...review,
      id: `${productId}-local-${items.length}`,
      author: '我',
      createdAt: '本地评价',
      helpfulCount: 0,
      helpfulByViewer: false,
      canHelpful: false,
    }, ...items])
    setDraft({ rating: 0, body: '' })
    setPending(null)
  }

  function markHelpful(id: string) {
    setItems((current) => {
      const index = current.findIndex(item => item.id === id)
      const item = current[index]
      if (!item?.canHelpful || item.helpfulByViewer || item.busy || item.disabled) { return current }
      const next = current.slice()
      next[index] = { ...item, helpfulByViewer: true, helpfulCount: item.helpfulCount + 1 }
      return next
    })
  }

  return (
    <VDrawer open placement="bottom" closeable round safeAreaInsetBottom onClose={() => onExit({ items, draft }, false)}>
      <View className="trip-panel supply-reviews">
        <Text className="supply-reviews-product">{title}</Text>
        {pending
          ? (
              <>
                <Text className="trip-title">确认加入本地评价？</Text>
                <VReviewCard reviewId="preview" author="我" rating={pending.rating} body={pending.body} />
                <Text>不会上传或提交审核。离开出行补给后清空。</Text>
                <View className="trip-confirm">
                  <VButton className="supply-reviews-edit" variant="outline" onClick={() => setPending(null)}>返回修改</VButton>
                  <VButton className="supply-reviews-accept" onClick={() => accept(pending)}>加入本地列表</VButton>
                </View>
              </>
            )
          : (
              <>
                <RetailReviews
                  items={items}
                  draft={draft}
                  ratingSummary={summary}
                  draftError={error}
                  canSubmit
                  previewLength={28}
                  onDraftChange={(value) => { setDraft(value); setError('') }}
                  onSubmit={submit}
                  onHelpful={markHelpful}
                />
                <Text className="supply-reviews-note">仅本机演示，离开出行补给后清空。</Text>
                <VButton className="supply-reviews-back" variant="outline" block onClick={() => onExit({ items, draft }, true)}>返回商品</VButton>
              </>
            )}
      </View>
    </VDrawer>
  )
}
