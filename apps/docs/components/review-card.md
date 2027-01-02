# ReviewCard 评价卡片

`VReviewCard` 在微信小程序 `weapp-react` 中展示单条评价，支持展开长文和请求标记「有帮助」。组件不创建评价，也不自动增加计数。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)加载全部安装的全局样式。单张卡片使用内置宿主，不需要编译扩展。用 `varo add --target weapp-react review-card` 安装可编辑源码，从 `src/components/ui/review-card` 导入。npm 示例：

```tsx
import { VReviewCard } from '@varo-ui/react'
import { useState } from 'react'

export function Review() {
  const [marked, setMarked] = useState(false)
  return (
    <VReviewCard
      reviewId="sample"
      author="同行旅客"
      createdAt="示例评价"
      rating={4}
      body="青柠味清爽。开罐后不能重新密封，建议在休息站喝完再上车。"
      previewLength={12}
      helpfulCount={marked ? 3 : 2}
      helpfulByViewer={marked}
      onHelpful={() => setMarked(true)}
    />
  )
}
```

- `reviewId` 是非空业务 ID。`author`、`body` 为必填文本，正文保留换行。`createdAt` 由应用格式化。`rating` 接受 0–5 之间的有限数字，省略或传 0 时不展示评分。
- `previewLength` 是预览的 Unicode 码点数，默认 120，须为正安全整数。长文可展开；更新计数保留展开状态，替换评价 ID 或正文后收起。`expandText`、`collapseText` 可修改按钮文案。
- `helpfulCount` 是非负安全整数。`onHelpful(reviewId)` 只提出请求。应用确认后更新 `helpfulCount` 与 `helpfulByViewer`。缺少回调、已标记、`disabled` 或 `loading` 时不可重复操作，仍可阅读全文。未传计数、回调和已标记状态时不显示该操作。
- `helpfulText`、`markedText`、`loadingText` 自定义文案。`id`、`className`、`style` 作用于卡片根节点。

## 商品评价 Block {#retail-reviews}

可编辑的 `RetailReviews` 组合评价卡片、[评分](/components/rate)和原生多行输入。安装整个 Block，不从 npm 根入口导入：

```sh
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-reviews
```

在 `weapp-vite` 中注册[原生宿主插件](/guide/installation#weapp-react-hosts) `varoReactHosts()`，从本地 `src/lib/varo-react-weapp-vite.ts` 导入。默认模板深度下将 Block 放在页面根部。以下示例位于 `src/`：

```tsx
import type { RetailReview, RetailReviewDraft } from './components/blocks/retail-reviews.types'
import { useState } from 'react'
import { RetailReviews } from './components/blocks/retail-reviews'

export function Reviews(props: {
  items: readonly RetailReview[]
  onRequest: (draft: RetailReviewDraft) => void
}) {
  const [draft, setDraft] = useState({ rating: 0, body: '' })
  return (
    <RetailReviews
      items={props.items}
      draft={draft}
      onDraftChange={setDraft}
      canSubmit
      onSubmit={props.onRequest}
    />
  )
}
```

沿用[评价数据契约](/blocks/retail-tools#retail-reviews)。`onDraftChange` 返回完整草稿，不传时禁止编辑。`onSubmit` 仅在 `canSubmit` 显式为 `true` 时提交当前草稿快照；没有 `onHelpful` 或单条 `canHelpful` 未授权时不可标记。`loading`、`busy`、`disabled` 阻止编辑、提交和标记。应用负责校验、审核和更新列表。请求期间设置 `busy`，失败保留草稿并传入 `draftError`，成功后再清空。`ratingSummary` 和 `error` 展示应用提供的汇总与列表错误。`previewLength` 透传给各卡片。

示例「添加物品 → 出行补给 → 商品详情 → 查看与撰写评价」要求 1–5 分和至少五个非空白字符。确认前可以返回修改。草稿和评价按商品暂存，离开出行补给后清空，不上传。请在真机核对输入法、评分读屏和底部按钮可达性。
