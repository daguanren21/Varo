# ReviewCard

`VReviewCard` displays a single review on WeChat `weapp-react`, expands long text and requests a helpful vote. It never creates reviews or increments counts on its own.

## Setup

Load all installed global styles as described in [WeChat React setup](/en/guide/installation#weapp-react). The standalone card uses built-in hosts without a compiler extension. For editable source run `varo add --target weapp-react review-card` and import from `src/components/ui/review-card`. With npm:

```tsx
import { VReviewCard } from '@varo-ui/react'
import { useState } from 'react'

export function Review() {
  const [marked, setMarked] = useState(false)
  return (
    <VReviewCard
      reviewId="sample"
      author="Traveler"
      createdAt="Sample review"
      rating={4}
      body="Refreshing lime flavor. Finish the can at the rest stop since it cannot be resealed."
      previewLength={32}
      helpfulCount={marked ? 3 : 2}
      helpfulByViewer={marked}
      onHelpful={() => setMarked(true)}
    />
  )
}
```

- `reviewId` is a non-empty business ID. `author` and `body` are required strings. The body preserves line breaks. Format `createdAt` in the application. `rating` accepts finite values from 0 to 5; omit it or use 0 to hide the score.
- `previewLength` is a positive safe integer in Unicode code points, default 120. Expand or collapse long reviews. Updating the count retains expansion; replacing the ID or body collapses it. Customize `expandText` and `collapseText`.
- `helpfulCount` is a non-negative safe integer. `onHelpful(reviewId)` is a request. Update `helpfulCount` and `helpfulByViewer` after acceptance. A missing handler, an existing vote, `disabled` or `loading` blocks voting but not reading. Omit the count, handler and viewer mark to hide the action.
- `helpfulText`, `markedText` and `loadingText` customize labels. `id`, `className` and `style` apply to the root.

## Product reviews Block {#retail-reviews}

The editable `RetailReviews` Block combines cards, [rating](/en/components/rate) and a native textarea. Install the entire Block; it is not an npm root export:

```sh
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-reviews
```

Register the [native host plugin](/en/guide/installation#weapp-react-hosts) `varoReactHosts()` in `weapp-vite`, importing it from the local `src/lib/varo-react-weapp-vite.ts`. At default template depth, place the Block at page root. This example lives under `src/`:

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

Use the [review data contract](/en/blocks/retail-tools#retail-reviews). `onDraftChange` receives the full draft; omitting it disables editing. `onSubmit` receives a snapshot only when `canSubmit` is explicitly `true`. Voting requires `onHelpful` and the item's `canHelpful` grant. `loading`, `busy` and `disabled` block edits, submission and voting. The application owns validation, moderation and list updates. Set `busy` during requests. Keep the draft and provide `draftError` on failure, clearing the draft only on success. `ratingSummary` and `error` display application-supplied summaries and list errors. `previewLength` applies to each card.

Open Add items → Travel supplies → Product details → Reviews in the playground. A local submission needs a score from 1 to 5 and at least five non-whitespace characters. Return to edit before confirming. Drafts and reviews stay separate by product, are discarded when leaving Travel supplies and are never uploaded. Check keyboard behavior, screen reader output and bottom actions on a real device.
