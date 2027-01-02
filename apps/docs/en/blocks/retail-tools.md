# Retail Tools Blocks

Install coupons, receipts, reviews, wishlists, mobile comparison and filters independently. All six Blocks offer editable source for stable WeChat Wevu (`weapp`) and experimental WeChat React (`weapp-react`) only, not H5 or other targets. They reuse the existing retail model without replacing cart, checkout or product detail.

## Installation and target boundaries

The commands below are for Wevu. For WeChat React, follow the [editable source setup](/en/guide/installation#weapp-react) for the host and global styles, then use the `weapp-react` command in each section.

```bash
pnpm dlx @varo-ui/cli add --target weapp blocks/retail-coupons
pnpm dlx @varo-ui/cli add --target weapp blocks/retail-receipt
pnpm dlx @varo-ui/cli add --target weapp blocks/retail-reviews
pnpm dlx @varo-ui/cli add --target weapp blocks/retail-wishlist
pnpm dlx @varo-ui/cli add --target weapp blocks/retail-comparison
pnpm dlx @varo-ui/cli add --target weapp blocks/retail-filters
```

Components install into `src/components/blocks/`. Wevu uses `retail-*.vue` without the Vue DOM runtime. React uses named imports from local `retail-*.tsx` files, not the npm package root. Both share the corresponding `retail-*.types.ts`. Pass amounts in integer minor units. Blocks that depend on `src/lib/retail` can use `formatRetailMoney` to divide by 100 and format two decimal places. The UI supplies the currency symbol.

- The application handles data, stock, permissions, eligibility, business validation, submission, persistence, navigation, payments, refunds, support and files. Events and callbacks request actions without confirming success. Blocks make no network/storage calls or optimistic business-data changes.
- Wevu native events carry one detail value. Requests with several fields use one object instead of multiple Vue callback arguments. React uses the callbacks listed in each section.
- In Wevu, collections default to empty arrays before the host first binds props. Absent `selectedId` and `receipt` retain native null; `open` opens only when explicitly true. Applications must still supply complete typed business data.
- IDs must be stable and unique within each collection. Look up the current record and recheck its permissions and version before accepting an action. Set `busy` immediately when handling asynchronous requests to prevent duplicate submissions.

### Shared states

All six Blocks accept optional `loading`, `disabled`, `busy` (default false) and `error` (default empty string). Loading, disabled and busy states block actions while keeping records, amounts, reasons and errors visible. `error` neither discards data nor retries; add `disabled` to prevent edits. Empty collections display a message, and long text wraps without requiring hover.

[Filters](#retail-filters) still allow cancellation in these states. For the other five Blocks, applications can provide cancellation controls in their containers.

## Coupons: `retail-coupons` {#retail-coupons}

For WeChat React, run `varo add --target weapp-react blocks/retail-coupons` and import `RetailCoupons` from `src/components/blocks/retail-coupons.tsx`. It uses the same data contract below with `onClaim(id)` and `onSelect(id)` callbacks. See the [React example](/en/components/coupon#retail-coupons).

| Prop         | Type             | Meaning                                      |
| ------------ | ---------------- | -------------------------------------------- |
| `items`      | `RetailCoupon[]` | Required; defaults to `[]` before binding    |
| `selectedId` | `string \| null` | Controlled selection; absent/null means none |

`RetailCoupon` fields:

| Field                                    | Type                                            | Meaning                                                                       |
| ---------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------- |
| `id`, `title`, `description`, `validity` | `string`                                        | Stable identity, title, complete terms and application-formatted validity     |
| `amount`                                 | `number`                                        | Face value in minor units                                                     |
| `status`                                 | `'available' \| 'owned' \| 'used' \| 'expired'` | Application-supplied status                                                   |
| `eligible`                               | `boolean`                                       | Eligibility decided by the application, never inferred from dates or spending |
| `canClaim`, `canSelect`                  | `boolean`                                       | Explicit action grants                                                        |
| `reason`                                 | `string?`                                       | Explanation of unavailable eligibility/actions                                |
| `disabled`, `busy`                       | `boolean?`                                      | Per-coupon disabled/pending state                                             |

Events `claim(id: string)` and `select(id: string)` look up the current coupon at activation. Claiming requires `available + eligible + canClaim`; selection requires `owned + eligible + canSelect` and a different selected ID. Used, expired, ineligible, disabled and busy actions are blocked. Only the application updates `status` after a claim or `selectedId` after a selection.

```vue
<RetailCoupons
  :items="offers"
  :selected-id="selectedCouponId"
  :busy="claimPending"
  :error="couponError"
  @claim="requestClaim"
  @select="requestSelection"
/>
```

Implement `requestClaim` and `requestSelection` in the application, and update coupon status or selection only after the request is accepted.

## Receipt: `retail-receipt` {#retail-receipt}

For WeChat React, run `varo add --target weapp-react blocks/retail-receipt` and import `RetailReceiptBlock` from `src/components/blocks/retail-receipt.tsx`. It uses the contract below with an `onAction(intent)` callback. See the [React example](/en/components/price-breakdown#retail-receipt).

`receipt?: RetailReceipt | null` controls the content; absent/null produces an empty state. Order and payment states are independent injected facts, not inferred from totals.

`RetailReceipt` contains:

- `id`, `orderId`, `issuedAt: string`: receipt/order identifiers and application-formatted time.
- `orderStatus: RetailOrderSummary['status']`: `pending-payment`, `pending-delivery`, `pending-receipt`, `completed` or `after-sale`, reusing the existing retail contract.
- `paymentStatus: 'unpaid' | 'pending' | 'paid' | 'failed' | 'refunded'`.
- `lines: { id, product: RetailProduct, quantity: number, total: number }[]`: application-calculated line totals in minor units.
- `totals: { id: string, label: string, amount: number }[]`: injected amount breakdown; discounts may be negative.
- `paidTotal: number`: the actual paid amount in minor units. The Block neither recomputes it from lines nor executes payment.
- `details: { id: string, label: string, value: string }[]`: complete payment-method, delivery, billing and other receipt details.
- `grants: Record<'refund' | 'contact' | 'download', boolean>`: each action requires an explicit true grant.
- `actionReason?: string`: grant restrictions or other action guidance.

The `action({ receiptId, orderId, action })` event uses `RetailReceiptAction`: `refund`, `contact` or `download`. The application handles confirmation, execution, failures and any required WeChat payment, support or file APIs. Events do not guarantee API availability; show refund or download success only after completion.

## Reviews: `retail-reviews` {#retail-reviews}

For WeChat React, run `varo add --target weapp-react blocks/retail-reviews` and import `RetailReviews` from `src/components/blocks/retail-reviews.tsx`. Use `onDraftChange`, `onSubmit` and `onHelpful` callbacks. The native textarea requires `varoReactHosts()`. See the [React example](/en/components/review-card#retail-reviews).

| Prop            | Type                | Meaning                                                                                 |
| --------------- | ------------------- | --------------------------------------------------------------------------------------- |
| `items`         | `RetailReview[]`    | Review list; defaults to `[]` before binding                                            |
| `draft`         | `RetailReviewDraft` | Controlled `{ rating: number, body: string }`; initialized to `{ rating: 0, body: '' }` |
| `canSubmit`     | `boolean`           | Explicit application grant; initialized false                                           |
| `ratingSummary` | `string?`           | Application-calculated rating summary                                                   |
| `draftError`    | `string?`           | Validation/submission feedback; does not clear the draft                                |

`RetailReview` has `id`, `author`, `body`, `createdAt: string`; `rating`, `helpfulCount: number`; `helpfulByViewer`, `canHelpful: boolean`; and optional `disabled`, `busy`.

- `draftChange(draft)` emits the complete draft. Rating editing permits integers 0–5; 0 means unselected. The application defines submission rules.
- `submit(draft)` emits a current snapshot only when `canSubmit` and not loading/disabled/busy. The application returns business errors such as empty content through `draftError`.
- `helpful(id)` rechecks the current review, requiring `canHelpful`, not already marked and not disabled/busy. The application owns the count and viewer marker.

Reviews support neither image uploads nor automatic moderation, and the Block does not fabricate ratings. Acceptance updates the list and clears the draft; rejection preserves input. The local example requires a rating from 1 to 5 and at least five characters. The reusable Block does not enforce these application rules.

## Wishlist: `retail-wishlist` {#retail-wishlist}

For WeChat React, run `varo add --target weapp-react blocks/retail-wishlist` and import `RetailWishlist` from `src/components/blocks/retail-wishlist.tsx`. The callbacks are `onView`, `onRemove` and `onAddToCart`. The shared React product row requires `varoReactHosts({ maxDepth: 8 })`. See the [React example](/en/components/favorite#retail-wishlist).

`items: RetailWishlistEntry[]` determines which products appear in the wishlist. Each entry includes:

- `product: RetailProduct`, reusing `category/description/id/image/linePrice/name/price/sales/stock/tags`.
- `canView`, `canRemove`, `canAddToCart: boolean`.
- `reason?: string`, `disabled?: boolean`, `busy?: boolean`.

Events are `view(productId)`, `remove(productId)` and `addToCart(productId)`. Every activation looks up the current member and corresponding grant. Cart requests additionally require actual `product.stock > 0`. Existing cart quantity, concurrent inventory changes and purchase limits remain application decisions. The Block maintains no local membership copy.

The wishlist reuses `product-list-item.vue` from `blocks/product-list` without copying product detail. Its native `viewDisabled` and `cartDisabled` props default to false, disable the respective controls and block events. Stock/loading checks and H5 behavior remain unchanged. Permission denial does not alter displayed stock: stock 2 remains 2 even when adding is forbidden.

## Mobile comparison: `retail-comparison` {#retail-comparison}

For WeChat React, run `varo add --target weapp-react blocks/retail-comparison` and import `RetailComparison` from `src/components/blocks/retail-comparison.tsx`. Handle requests via `onView(productId)` and `onRemove(productId)`. Use [VCompareBar](/en/components/compare-bar#retail-comparison) to manage selected items.

| Prop     | Type                      | Meaning                                                |
| -------- | ------------------------- | ------------------------------------------------------ |
| `items`  | `RetailComparisonEntry[]` | Controlled product selection; initialized `[]`         |
| `fields` | `RetailComparisonField[]` | All fields chosen by the application; initialized `[]` |

`RetailComparisonField = { id: string, label: string }`. Each entry has `product: RetailProduct`, `values: Record<string, string>` (complete display values keyed by field ID), `canView`, `canRemove: boolean`, and optional `reason`, `disabled`, `busy`. Missing field values explicitly render “未提供” (not provided); they are never invented.

The public constant `RETAIL_COMPARISON_LIMIT = 3` limits the comparison. Full values appear vertically by field, without a wide grid or hover. More than three products displays an error and stops field comparison while retaining **every** product and its remove/view controls. The application accepts `remove(productId)` to bring the selection within the limit and handles `view(productId)` navigation. An empty field list retains products and displays “暂无比较字段” (no comparison fields).

## Transactional filters: `retail-filters` {#retail-filters}

For WeChat React, install the entire Block:

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/retail-filters
```

Import `RetailFilters` and the `RetailFiltersProps` type from `src/components/blocks/retail-filters`. Place the Drawer at the page root alongside its trigger. The built-in hosts support this layout at the [default depth of 4](/en/guide/installation#weapp-react-depth) without a plugin.

Unlike the one-time `initialValue` in `order-filter`, product filters keep the draft and defaults under application control. Both targets use `VDrawer`, `VCheckbox` for categories, `VInputNumber` for prices (step 100 cents) and `VButton`. Sort and availability choices use buttons in Wevu and standalone `VRadio` controls in React. If the ceiling drops below a draft price, React keeps the old value visible and blocks submission. Type the new limit or tap minus once to reach it.

```ts
interface RetailFilterValue {
  sort: 'recommended' | 'price-asc' | 'price-desc' | 'newest'
  categories: string[]
  minPrice: number // integer minor units
  maxPrice: number // integer minor units
  availability: 'all' | 'in-stock'
}
```

| Prop         | Type                       | Meaning                                                                                      |
| ------------ | -------------------------- | -------------------------------------------------------------------------------------------- |
| `open`       | `boolean`                  | Controlled visibility                                                                        |
| `draft`      | `RetailFilterValue`        | Application-owned draft; `categories` holds category IDs                                     |
| `categories` | `RetailFilterCategory[]`   | `{ id: string, label: string, disabled?: boolean }`; default `[]`                            |
| `sorts`      | `RetailFilterSortOption[]` | `{ value: RetailSort, label: string, disabled?: boolean }`; default `[]`                     |
| `priceLimit` | `number`                   | Application-supplied ceiling in cents, a nonnegative safe integer; 0 before Wevu binds props |
| `canApply`   | `boolean`                  | Set when authorized and the draft differs from committed filters; default `false`            |
| `canReset`   | `boolean`                  | Set when authorized and the draft differs from defaults; default `false`                     |

Supply all the props above in Wevu. React requires `open`, `draft`, `priceLimit` and `onCancel`. Other callbacks, choice arrays and grants are optional. Both arrays can be read-only. The table pairs Wevu events with React callbacks. Each `next` is a new `RetailFilterValue` snapshot with its own category array.

| Wevu                | React                 | Application behavior                                                                                                                                    |
| ------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `draftChange(next)` | `onDraftChange(next)` | Replace the draft without changing results. Unchanged values and disabled choices do not emit.                                                          |
| `apply(next)`       | `onApply(next)`       | Recheck business rules. Commit and close only on acceptance. On rejection, keep the Drawer, draft and previous results and show the reason via `error`. |
| `reset()`           | `onReset()`           | Restore application defaults to the draft only.                                                                                                         |
| `cancel()`          | `onCancel()`          | On Cancel or overlay tap, discard the draft and close. Abort pending work or ignore stale responses.                                                    |

The Block never closes itself. Applying and resetting require explicit grants. Applying also requires integer cents with `0 ≤ minPrice ≤ maxPrice ≤ priceLimit` and current, enabled sort and category choices. React blocks unsafe integer prices and repeated category selections. Blank category IDs, duplicate category IDs or sort values, and a `priceLimit` that is not a nonnegative safe integer throw configuration errors in React.

This example in `src/` copies committed filters on open and uses `null` for a closed Drawer. It accepts valid submissions locally. Try 添加物品 → 出行补给 → 筛选 in the playground to see product results change.

```tsx
import type { RetailFilterSortOption, RetailFilterValue } from './components/blocks/retail-filters.types'
import { useState } from 'react'
import { RetailFilters } from './components/blocks/retail-filters'
import { VButton } from './components/ui/button'

const defaults: RetailFilterValue = {
  sort: 'recommended',
  categories: [],
  minPrice: 0,
  maxPrice: 10000,
  availability: 'all',
}
const categories = [{ id: 'bags', label: 'Backpacks' }]
const sorts: RetailFilterSortOption[] = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'price-asc', label: 'Price: low to high' },
]

function differs(a: RetailFilterValue, b: RetailFilterValue) {
  return a.sort !== b.sort || a.availability !== b.availability
    || a.minPrice !== b.minPrice || a.maxPrice !== b.maxPrice
    || a.categories.length !== b.categories.length
    || a.categories.some(id => !b.categories.includes(id))
}

export function RetailFiltersDemo() {
  const [committed, setCommitted] = useState(defaults)
  const [draft, setDraft] = useState<RetailFilterValue | null>(null)

  function edit(value: RetailFilterValue) {
    setDraft({ ...value, categories: [...value.categories] })
  }
  function apply(next: RetailFilterValue) {
    setCommitted(next)
    setDraft(null)
  }

  return (
    <>
      <VButton onClick={() => edit(committed)}>Filters</VButton>
      <RetailFilters
        open={draft !== null}
        draft={draft ?? committed}
        categories={categories}
        sorts={sorts}
        priceLimit={defaults.maxPrice}
        canApply={draft !== null && differs(draft, committed)}
        canReset={draft !== null && differs(draft, defaults)}
        onDraftChange={setDraft}
        onApply={apply}
        onReset={() => edit(defaults)}
        onCancel={() => setDraft(null)}
      />
    </>
  )
}
```

## Complete local demo and acceptance entry

Native route: `/blocks-lab/retail/index`. Authored example source: `apps/playground-weapp/src/blocks-lab/retail/`. The page explicitly labels every workflow as local in-memory data. Switching examples reinitializes them. No real service is called.

| Unit       | Positive workflow                                                                                    | Negative path and recovery                                                                                                             |
| ---------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Coupons    | Claim request → application acceptance → select the claimed coupon                                   | Member/expired/used actions disabled; revoke eligibility while pending → reject; cancel preserves coupon                               |
| Receipt    | Read evidence, open contact guidance; request/accept local after-sale                                | Download initially ungranted; rejection preserves order; granting download only produces a clearly unconnected intent, never success   |
| Reviews    | Type rating/content → application acceptance → actually append local review; increment helpful count | Invalid draft feedback; rejection retains input; pending, forbidden and repeated helpful actions disabled                              |
| Wishlist   | Open local product content, add to local bag, remove member                                          | Stock/permission denial; application rejection; cart stock-limit error; displayed stock remains accurate                               |
| Comparison | Read every field, view/remove products                                                               | Fourth product visibly exceeds the limit; removal restores comparison; locked member blocked                                           |
| Filters    | Category, sort, price and stock choices filter actual local products                                 | Cancel does not commit; reset affects draft only; invalid prices block apply; application rejects delivery category; zero-result state |

Each example has loading, empty, error, disabled, busy and long-content controls. Native E2E scenarios in `apps/e2e/tests/weapp-native/retail-tools.e2e.ts` use public fixtures, real buttons, inputs and Drawer controls, and page results. They do not replace user flows with `setData`, page methods or source-text assertions.

Generate the Registry, register native routes and rebuild before running the scenarios; written tests are not passing results. `weapp-headless` supports native automation but does not establish WeChat IDE/device behavior. `weapp-devtools` also needs Developer Tools, a legitimate AppID, CLI/automation permission and fresh builds. Production applications must provide business APIs, authentication/eligibility/inventory rechecks, payment/refund adapters, support, receipt downloads and required domain/host permissions.
