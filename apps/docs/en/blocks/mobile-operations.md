# Mobile Operations

An editable mobile workspace for CRM, AI Ops, Dev Ops, Agents, Analytics and Files. H5 uses Vue; WeChat mini programs can use Wevu or [React](#mobile-operations-react). Applications supply records, fields, labels and permissions, and make business decisions. The Block does not select APIs from domain labels.

## Install and composition

```bash
pnpm dlx @varo-ui/cli add --target h5 blocks/mobile-operations
pnpm dlx @varo-ui/cli add --target weapp blocks/mobile-operations
```

Choose one command above for stable `h5` or `weapp`. For experimental `weapp-react`, use the [command below](#mobile-operations-react). The CLI includes `VButton`, `VInput` and their utility and style sources. Install the npm dependencies it reports separately.

Import from the installed `src/components/blocks/` directory, not repository Registry source:

- H5 and Wevu: `mobile-operations.vue` composes `mobile-operations-detail.vue`. Wevu loads global styles through `weapp.styles`, not component-local WXSS.
- React: `mobile-operations.tsx` exports `MobileOperations` by name and includes the detail view.
- All three targets share the types, constants and pure checks in `mobile-operations-actions.ts` but render independently.

## Controlled page contract

| Prop                                          | Meaning                                                                                    |
| --------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `items: OperationRecord[]`                    | Current application-provided page, not the entire dataset                                  |
| `page: number`                                | One-based current page; use 1 for an empty dataset                                         |
| `total: number`                               | Non-negative integer count **after** the current filters                                   |
| `pageSize?: number`                           | Default **20**, minimum 1, maximum **50**, integer                                         |
| `filters: OperationFilters`                   | Controlled `{ search, status, category }`, all strings                                     |
| `statuses`, `categories`: `OperationChoice[]` | Injected `{ id, label, disabled? }` choices; include an empty-string ID if you offer “All” |
| `selectedId: string`                          | Controlled selected record on this page; `''` closes detail                                |
| `title?: string`                              | Heading; default `Operations`                                                              |
| `loading`, `busy`, `disabled`                 | Default false; preserve visible evidence and block mutations/navigation                    |
| `error?: string`                              | Application load error; preserves existing rows/details but disables actions until cleared |

Applications search, filter and page data, supply totals and accept or reject events. The Block does not fetch, filter or trim `items`. A page can have fewer than `pageSize` rows, but cannot exceed that size or the remaining declared total. Invalid pages, sizes, totals or revisions, and empty or duplicate record/field/action IDs display a configuration error and prevent an actionable list. Pagination does not provide virtual scrolling.

Supply new filters, page-1 data and the total together. The demo closes detail on domain, filter or page changes; applications may choose another policy, but `selectedId` must belong to the current page. If that record disappears or loses `canView`, detail displays an unavailable message with a working close button. It does not select another record.

Wevu host property metadata initializes required collections to empty arrays and `filters` to an empty object with all fields, preventing null access before parent binding. Applications must still validate external data and supply complete, correctly typed props.

## Record and action types

```ts
interface OperationRecord {
  id: string
  revision: number
  title: string
  summary: string
  detail: string
  status: string
  statusLabel: string
  category: string
  fields: { id: string, label: string, value: string }[]
  actions: OperationAction[]
  canView: boolean
  disabled?: boolean
  busy?: boolean
  error?: string
}
interface OperationAction {
  id: string
  kind: 'approve' | 'reject' | 'mutate' | 'remove' | 'open' | 'download'
  label: string
  allowed: boolean
  disabled?: boolean
  completed?: boolean
  reason?: string
}
```

Use stable IDs, and increment the record's non-negative integer `revision` whenever its content or grants change. Field values are supplied display text, including units and provenance. Missing metrics are not converted into zero. Text wraps and the full detail is readable without hover.

Viewing detail requires `canView === true`; requesting an action requires `allowed === true`. Missing grants never imply permission. Pass `actions: []` when there are no actions. Do not send data the user must not read to the client. `completed` prevents repeats; use `reason` to explain a disabled action.

Selection and action requests recheck the record ID and `revision` against the **current page**. Requests for missing, disabled, busy, inaccessible or stale records are invalid. An action must also belong to the selected record, match the action ID and kind, and be neither disabled nor completed. UI grants do not replace authorization. The Block does not report success in advance.

## One typed event

H5 and Wevu `@intent` and React `onIntent` receive **one object payload**:

```ts
type OperationsIntent
  = | { type: 'filter', filters: OperationFilters }
    | { type: 'page', page: number }
    | { type: 'select', id: string, revision: number }
    | { type: 'close' }
    | {
      type: 'action'
      id: string
      revision: number
      actionId: string
      kind: OperationAction['kind']
    }
```

Same-value filters, the current page or selection, unavailable choices and out-of-bounds page requests are no-ops. Workspace `loading`, `busy`, `disabled` or a nonempty `error` locks filters, paging, selection and actions. Even when locked, misconfigured or showing a stale selection, detail can request `close`; the application sets `selectedId` to `''`. Record-level `busy` locks only that record. Record-level `error` explains a rejection without blocking a granted corrective action. Revoke grants for terminal errors.

Use `operationsIntentAllowed(props, intent)` to check a request against the current `MobileOperationsProps`, or reuse `canViewOperation`, `canRequestOperation`, `operationFilterChanged` and `operationsPageError` individually. `canViewOperation` returns a boolean, not a type guard: missing, unauthorized and temporarily locked records all return `false`.

Re-read authoritative records and check authorization and business rules. Set `busy` while pending and recheck the revision and grants after `await`, before committing. Servers must authorize requests independently.

H5 and Wevu bindings:

```vue
<MobileOperations
  :items="currentPage" :total="filteredTotal" :page="page" :page-size="20"
  :filters="filters" :statuses="statusChoices" :categories="categoryChoices"
  :selected-id="selectedId" :loading="loading" :busy="pending" :error="loadError"
  @intent="handleIntent"
/>
```

The application maintains all bindings: `handleIntent` accepts or rejects filters and pages, selects detail, confirms and executes actions, then replaces records with incremented revisions. Applications provide services, storage, secrets, authentication, authorization, network cancellation and navigation.

### Files are host intents

`open` and `download` carry record/action IDs and revision, without URL fields, `<a>` navigation, automatic downloads, file pickers or permission requests. The application's host adapter resolves authorized handles or URLs and reports actual pending, success or failure states. Report a missing adapter instead of download success.

## React for WeChat mini programs {#mobile-operations-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/mobile-operations utils/react-page
```

Follow the [workspace setup guide](/en/guide/installation#weapp-react-operations) to enable dynamic rendering, install dependencies and load global styles. `MobileOperations` is editable source only, not an export of `@varo-ui/react`. The built-in hosts support the `VInput` and `VButton` used here. At the page root the Block fits the default [template depth of 4](/en/guide/installation#weapp-react-depth), including raw text (`#text`), without a host plugin.

The component accepts `MobileOperationsProps & { onIntent?: (intent: OperationsIntent) => void }`. Controlled values stay unchanged until the application handles a request. This page uses `useReducer` to check requests against the latest state. It filters and paginates its own data and passes only the current page to the Block. Save it as `src/pages/mobile-operations/view.tsx`:

```tsx
import type { MobileOperationsProps, OperationRecord, OperationsIntent } from '../../components/blocks/mobile-operations-actions'
import { useReducer } from 'react'
import { MobileOperations } from '../../components/blocks/mobile-operations'
import { operationsIntentAllowed } from '../../components/blocks/mobile-operations-actions'

const pageSize = 2
const statuses = [
  { id: '', label: 'All statuses' },
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
]
const categories = [{ id: '', label: 'All categories' }, { id: 'gear', label: 'Gear' }, { id: 'food', label: 'Food' }]
const initial = {
  filters: { search: '', status: '', category: '' },
  page: 1,
  selectedId: '',
  records: [
    { id: 'R-01', title: 'Canvas bag', category: 'gear' },
    { id: 'R-02', title: 'Trail mix', category: 'food' },
    { id: 'R-03', title: 'Umbrella', category: 'gear' },
  ].map<OperationRecord>(item => ({
    ...item,
    revision: 0,
    canView: true,
    status: 'pending',
    statusLabel: 'Pending',
    summary: item.id,
    detail: `Restock request: ${item.title}`,
    fields: [],
    actions: [
      { id: 'yes', kind: 'approve', label: 'Approve', allowed: true },
      { id: 'no', kind: 'reject', label: 'Reject', allowed: true },
    ],
  })),
}

function pageProps({ records, filters, page, selectedId }: typeof initial): MobileOperationsProps {
  const { status, category, search } = filters
  const rows = records.filter(row => (!status || row.status === status)
    && (!category || row.category === category)
    && (row.title.includes(search) || row.summary.includes(search)))
  const start = (page - 1) * pageSize
  return {
    filters,
    statuses,
    categories,
    page,
    pageSize,
    selectedId,
    items: rows.slice(start, start + pageSize),
    total: rows.length,
  }
}

function decide(state: typeof initial, intent: OperationsIntent) {
  if (!operationsIntentAllowed(pageProps(state), intent)) { return state }
  switch (intent.type) {
    case 'filter': return { ...state, filters: intent.filters, page: 1, selectedId: '' }
    case 'page': return { ...state, page: intent.page, selectedId: '' }
    case 'select': return { ...state, selectedId: intent.id }
    case 'close': return { ...state, selectedId: '' }
  }
  if (intent.kind !== 'approve' && intent.kind !== 'reject') { return state }
  const approved = intent.kind === 'approve'
  const records = state.records.map(row => row.id !== intent.id
    ? row
    : {
        ...row,
        revision: row.revision + 1,
        status: approved ? 'approved' : 'rejected',
        statusLabel: approved ? 'Approved' : 'Rejected',
        actions: row.actions.map(action => ({ ...action, allowed: false, completed: action.id === intent.actionId })),
      })
  return state.filters.status ? { ...state, records, page: 1, selectedId: '' } : { ...state, records }
}

export function MobileOperationsDemo() {
  const [state, dispatch] = useReducer(decide, initial)
  return <MobileOperations {...pageProps(state)} onIntent={dispatch} />
}
```

Follow the [page entry guide](/en/guide/installation#weapp-react-page) to register `src/pages/mobile-operations/index.ts`. Keep `index.json` next to it (`{}` is sufficient) and add `pages/mobile-operations/index` to the application's `pages` list.

```ts
import { createReactPage } from '../../lib/varo-react-page'
import { MobileOperationsDemo } from './view'

Page(createReactPage(MobileOperationsDemo))
```

Go to page 2, open Umbrella, close it, reopen it and tap Approve. The list and detail show Approved, the revision advances from 0 to 1 and neither decision can be repeated. Choose Approved and Gear, then search for `R-03`. Only that record remains on page 1. Deciding under Pending removes the row from the results, returns to page 1 and closes detail. This example updates memory only. See the [shipping workspace](/en/guide/installation#weapp-react-operations) for another use case.

## Six local H5 and Wevu scenarios

Integrated entries: H5 `/?demo=operations`; Wevu `/blocks-lab/operations/index`. These demos own 18 in-memory records, use two-row pages to make boundaries visible, and reset on reload. They are not connected to production services.

| Scenario  | Distinct fields and actual local task                                                                                                          | Application rejection and repair                                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| CRM       | Account owner, contact consent and explicitly labelled sample quote; assign Avery as the local owner; qualify/decline an opportunity           | Missing consent rejects qualification; record consent locally and submit again                                                            |
| AI Ops    | Per-record local input/expected-label cases; exact-match evaluation computes 2/3 matches for the three labelled samples; approve/reject review | Missing expected labels rejects review/evaluation; the repair writes labels to those local cases                                          |
| Dev Ops   | Sample commit reference, rollback checklist and environment; stage a local release plan, approve/reject it                                     | Unreviewed rollback checklist rejects the plan/task; mark it reviewed locally. No deployment or CI run is claimed                         |
| Agents    | Prompt revision, tool scope and schedule; enable a local schedule, approve/reject configuration                                                | Wildcard scope rejects the task/review; restrict the local configuration. No agent is executed                                            |
| Analytics | Actual in-memory order rows, count and sum; append amount 25, changing the first report from 3 rows/60 to 4 rows/85                            | Fewer than 3 rows rejects the snapshot; append enough data or use the explicit repair. Local samples stop at 12; review freezes mutations |
| Files     | MIME type, classification and storage provenance; approve/reject classification; open actual in-memory text in an application preview          | Unclassified text rejects approval. Host download reports the absent adapter and preserves content; it never claims file access           |

Each scenario includes an archived read-only record, a forbidden action, status/category/search controls and an application-rejected review. Review decisions disable both repeated approval and rejection, and freeze local mutating tasks. Files preview remains host/application-owned. Removal is explicitly confirmed, checks the current revision/grant again and corrects pagination after deletion. Revoking a grant while a confirmation is open demonstrates stale-confirmation rejection without deleting a record.

State controls supply loading, pending, disabled, error and invalid-page-size states, not network results. Records remain visible where applicable, and close/cancel remain available. Filtering to zero results produces the empty state. Analytics uses local arrays and AI matches use string comparisons; neither is service/model telemetry.

## Verification and target limits

Suites for the H5 and Wevu scenarios above:

- `apps/e2e/tests/h5/operations.e2e.ts`
- `apps/e2e/tests/weapp-native/operations.e2e.ts`

For each of six domains they exercise bounded first/last pages, archived/forbidden/no-op actions, task-specific visible results, approval, status/category/search filtering, empty results, application rejection, correction and reviewer rejection. Additional scenarios cover revoked grants, stale confirmation, confirmed deletion, loading/busy/disabled/error exits and page-size rejection. H5 captures each reviewed domain at 375px; a separate DevTools-only native scenario captures CRM detail where screenshots are supported. Tests interact with real controls and assert rendered record/detail changes, not page-method calls, `setData` or event counters.

Written scenarios do not establish passing validation. Generate installed source, register routes, run suites and inspect screenshots. Native headless results do not establish device behavior. DevTools requires a supported runtime and authorized local AppID/project. Real file operations need a host adapter and permissions; production CRM, evaluation, deployment, agent, analytics and persistence services require separate integration.

The workspace displays lists, details and review actions in a single mobile column. It does not guarantee support for a desktop console, unbounded datasets, virtual scrolling, multi-column editing, arbitrary charts, background agents, deployment execution or general file operations across hosts.
