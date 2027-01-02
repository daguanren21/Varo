# Mobile data workspace

All four Registry Blocks install independently and support stable `h5` (Vue) and `weapp` (Wevu) as well as experimental `weapp-react` (WeChat). They target small mobile datasets without promising desktop parity. Source lives in `registry/blocks/{metrics-chart,schedule-calendar,task-board,data-grid}`; the generator produces installed copies.

| Block               | Mobile capability                                                                         | Explicit limit                              |
| ------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------- |
| `metrics-chart`     | Signed bar comparison, exact text values/units, controlled category detail                | 0–12 categories; finite numbers only        |
| `schedule-calendar` | ISO date selection, bounded day/rolling-seven-day views, injected event/slot availability | Years 1970–2100; at most 50 injected events |
| `task-board`        | Vertical columns, details, explicit move and approval buttons                             | 1–6 columns; 0–50 cards                     |
| `data-grid`         | Base, Columns, Editing, Expansion, Filtering, Grouping                                    | 1–8 columns; page size 1–50, default 20     |

These Blocks do not include canvas, arbitrary chart types, timezone conversion, recurrence, calendar integration, drag-and-drop or virtual scrolling, and make no device-performance guarantee. Pagination does not provide virtualization.

React examples for WeChat: [Metrics chart](#metrics-chart-react), [Schedule calendar](#schedule-calendar-react), [Task board](#task-board-react) and [Data grid](#data-grid-react).

## Install and ownership

For H5 and Wevu, install the individual `blocks/metrics-chart`, `blocks/schedule-calendar`, `blocks/task-board`, or `blocks/data-grid` entry. Each installs a renderer at `src/components/blocks/<name>.vue` and portable types/helpers at `src/components/blocks/<name>-actions.ts`.

All four Blocks depend on `components/button`; schedule also uses admitted `utils/date-utils`, and grid uses `components/input`. Day/week lists reuse Varo buttons and platform-neutral date helpers without another date-picker runtime, native imports of H5 renderers or changes to shared base components.

Blocks request actions through a single typed `intent` object. Applications maintain selected IDs, view dates, records, drafts, filter/group results, permissions and accepted changes, rechecking state and authorization before committing. Events do not establish completion, persistence or service success.

Common props are `title?`, `loading?`, `busy?`, `disabled?`, `error?`; booleans default to false and error to an empty string. Loading, busy and disabled states block new actions but retain content. Errors display feedback while allowing correction; use busy/disabled when locking is needed. Invalid structural configuration shows a reason and stops interactive data rendering, without clipping, truncation or automatic retries.

Wevu collections, including required props, use `Array`/`[]` host metadata before parent binding. Grid's optional draft uses null metadata: absent or null means no editor, with no internal draft. Single-object events need no multi-argument adaptation across targets.

## Metrics chart {#metrics-chart}

`MetricsChartProps`, `MetricCategory`, `MetricsChartIntent` are exported from `metrics-chart-actions.ts`.

| Prop         | Shape / default                                            |
| ------------ | ---------------------------------------------------------- |
| `items`      | Required `MetricCategory[]`; Wevu pre-binding default `[]` |
| `unit`       | Required nonblank text, shown with every value             |
| `selectedId` | Controlled category ID; default `''`                       |
| `title`      | H5 and Wevu default: `Metrics comparison`                  |

A category is `{ id: string, label: string, value: number, detail?: string, disabled?: boolean }`. IDs must be nonempty and unique, labels nonblank and values finite. Empty data is valid. Zero renders a zero-width bar with visible `0` and unit; negative numbers retain their sign. H5 and Wevu show `No chart data` for empty data and label negative values `Negative`. Bar widths compare **absolute magnitude** against the largest absolute value, not a stacked or zero-centered axis. Values and long labels remain text, so color and geometry are not the sole information source.

`{ action: 'select', id }` requests category detail. Missing, disabled, already-selected or globally locked categories emit nothing. External replacement never changes `selectedId`; a missing selected category has no detail until the application replaces it. More than 12 categories, missing units, duplicate IDs or non-finite values reject the entire chart configuration.

```vue
<MetricsChart
  :items="metrics"
  unit="planned hours"
  :selected-id="selectedMetric"
  :busy="selectionPending"
  @intent="onMetricIntent"
/>
```

### React for WeChat mini programs {#metrics-chart-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/metrics-chart utils/react-page
```

Enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react) and install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. Do not also load the package stylesheet. This source-only Block includes `VButton` for selection. At the page root it fits the default [template depth of 4](/en/guide/installation#weapp-react-depth), including raw text (`#text`), without a host plugin.

Import `MetricsChart` by name from `src/components/blocks/metrics-chart`. In addition to `MetricsChartProps`, pass `onIntent?: (intent: MetricsChartIntent) => void` to handle requests. The Block uses `chartConfigurationError` from the adjacent `metrics-chart-actions.ts` to validate data and `chartRows` to derive bar widths, value labels and selection state.

The default heading is 指标对比 and the empty message is 暂无图表数据. The chart explains that bar lengths compare absolute values (条长按数值的绝对值比较) and labels values 负值, 零值 or 正值. Each button shows 查看 or 已选 with the category and value. The selected row displays its detail inline.

Save the example as `src/pages/metrics-chart/view.tsx`. Register `Page(createReactPage(MetricsChartDemo))` in the adjacent `index.ts` using the [page entry guide](/en/guide/installation#weapp-react-page). Tap 查看 to switch order details.

```tsx
import type { MetricsChartIntent, MetricsChartProps } from '../../components/blocks/metrics-chart-actions'
import { useState } from 'react'
import { MetricsChart } from '../../components/blocks/metrics-chart'

const chart: MetricsChartProps = {
  title: 'Items per order',
  unit: 'pcs',
  items: [
    { id: 'a', label: 'Order A', value: 2, detail: 'Travel cup and folding umbrella' },
    { id: 'b', label: 'Order B', value: 1, detail: 'Backpack' },
  ],
}

export function MetricsChartDemo() {
  const [selectedId, setSelectedId] = useState('')

  function select({ id }: MetricsChartIntent) {
    if (chart.items.some(item => item.id === id && !item.disabled)) { setSelectedId(id) }
  }

  return <MetricsChart {...chart} selectedId={selectedId} onIntent={select} />
}
```

The application updates `selectedId` only after accepting a request. Recheck the current record and permissions by ID after asynchronous work. Old taps are not replayed after a data refresh, selection change, item disablement or unlock. See the [local order statistics example](/en/guide/installation#weapp-react-statistics) for a chart with a dashboard.

## Schedule calendar {#schedule-calendar}

`ScheduleCalendarProps`, `ScheduleEvent`, `ScheduleIntent` are exported from `schedule-calendar-actions.ts`.

| Prop                 | Contract                                                     |
| -------------------- | ------------------------------------------------------------ |
| `minDate`, `maxDate` | Required inclusive bounds, ordered strict `YYYY-MM-DD` dates |
| `viewDate`           | Required in-bounds start of the visible list                 |
| `selectedDate`       | Required strict calendar date; independent of `viewDate`     |
| `mode`               | Required `'day'` or `'week'`                                 |
| `events`             | Required injected `ScheduleEvent[]`, maximum 50              |
| `disabledDates`      | Date strings, default `[]`                                   |
| `selectedEventId`    | Controlled slot ID, default `''`                             |
| `title`              | H5 and Wevu default: `Schedule`                              |

Event shape: `{ id, date, label, available, detail?, disabled?, busy? }`. IDs are unique; dates and labels are valid. `available` is supplied by the application, not inferred from time. Events outside the current view are not displayed; this is explicit date filtering, not count truncation. `week` starts at `viewDate` and shows up to seven consecutive dates, ending at `maxDate`; it does not imply Monday alignment. Previous/next steps by one or seven dates and clamps to the inclusive bounds. Disabled dates may be viewed, but not chosen. A disabled/unavailable/busy event cannot be chosen.

Intents:

- `{ action: 'view', date, mode }`: navigation or mode request; does not change selection.
- `{ action: 'date', date }`: choose a visible, available, different date.
- `{ action: 'choose', id, date }`: choose a visible, available, different event.

The application may select the event's date when accepting `choose` (as the demo does). Replacement of events, disabled dates or bounds **does not silently reset selection**. A selected date made unavailable or out of bounds remains visible with an explanatory status. The application must explicitly replace it. `viewDate` itself must remain in bounds; invalid view configuration is rejected. The Block does not interpret instants, timestamps or time zones and does not book an external calendar.

### React for WeChat mini programs {#schedule-calendar-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/schedule-calendar utils/react-page
```

Enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react) and install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then every installed `./styles/varo-*.css` file. Do not also load the package stylesheet. This source-only Block includes `VButton` and `utils/date-utils`. At the page root it fits the default [template depth of 4](/en/guide/installation#weapp-react-depth), including raw text (`#text`), without a host plugin.

Import `ScheduleCalendar` by name from `src/components/blocks/schedule-calendar.tsx`. It accepts `ScheduleCalendarProps & { onIntent?: (intent: ScheduleIntent) => void }`. Import `ScheduleCalendarProps`, `ScheduleEvent`, `ScheduleIntent` and the date and validation helpers from the adjacent `schedule-calendar-actions.ts`. The application controls the view, selected date and slot. Requests alone do not change the selection.

`loading`, `busy` or `disabled` locks interactions. An `error` alone displays feedback. Invalid configuration shows a reason instead of interactive controls. A slot must be visible, on a selectable date, have `available === true` and be neither disabled nor busy. Selecting the same slot again sends no request.

Save the following snippets as `src/pages/schedule/view.tsx` and the adjacent `index.ts`, respectively. Keep `index.json` beside them (`{}` is sufficient) and add `pages/schedule/index` to the application's `pages` list.

```tsx
import type { ScheduleCalendarProps, ScheduleIntent } from '../../components/blocks/schedule-calendar-actions'
import { useState } from 'react'
import { ScheduleCalendar } from '../../components/blocks/schedule-calendar'
import { canChooseEvent, canSelectDate, scheduleConfigurationError, scheduleDates } from '../../components/blocks/schedule-calendar-actions'

const initial: ScheduleCalendarProps = {
  title: 'Departures',
  mode: 'week',
  minDate: '2028-01-30',
  maxDate: '2028-02-08',
  viewDate: '2028-01-30',
  selectedDate: '2028-01-30',
  disabledDates: ['2028-01-31'],
  events: [
    { id: 'a', date: '2028-01-30', label: '08:00', available: true },
    { id: 'b', date: '2028-01-30', label: '10:00', available: false },
    { id: 'c', date: '2028-02-01', label: '09:00', available: true, disabled: true },
    { id: 'd', date: '2028-02-01', label: '12:00', available: true, busy: true },
    { id: 'e', date: '2028-02-06', label: '14:00', available: true },
  ],
}

export function ScheduleDemo() {
  const [schedule, setSchedule] = useState(initial)

  function decide(intent: ScheduleIntent) {
    setSchedule((current) => {
      if (current.loading || current.busy || current.disabled) { return current }
      const { date } = intent
      if (intent.action === 'view') {
        const next = { ...current, viewDate: date, mode: intent.mode }
        return scheduleConfigurationError(next) ? current : next
      }
      if (intent.action === 'date') {
        if (date === current.selectedDate || !canSelectDate(current, date) || !scheduleDates(current).includes(date)) { return current }
        return { ...current, selectedDate: date, selectedEventId: '' }
      }
      if (!canChooseEvent(current, intent.id) || !current.events.some(item => item.id === intent.id && item.date === date)) { return current }
      return { ...current, selectedDate: date, selectedEventId: intent.id }
    })
  }

  return <ScheduleCalendar {...schedule} onIntent={decide} />
}
```

```ts
import { createReactPage } from '../../lib/varo-react-page'
import { ScheduleDemo } from './view'

Page(createReactPage(ScheduleDemo))
```

Choose `08:00` on January 30. Switching day/week modes or paging (`view`) preserves the selection. In this example, selecting a different date (`date`) clears the slot. Advance one week and choose `14:00` (`choose`) to select February 6 and its slot together. This changes local state only. After asynchronous work, recheck the latest record and permissions by ID and date before committing. See [choosing a departure](/en/guide/installation#weapp-react-schedule) to fill an itinerary draft.

## Task board {#task-board}

`TaskBoardProps`, `BoardColumn`, `BoardCard`, `BoardIntent` are exported from `task-board-actions.ts`.

- `columns`: required `BoardColumn[]`, 1–6 columns. Each column is `{ id, label, disabled? }`.
- `cards`: required `BoardCard[]`, 0–50 cards. Each card is `{ id, title, columnId, allowedDestinationIds, detail?, canApprove?, disabled?, busy? }`.
- `selectedId`: controlled detail ID, default `''`. Only a matching card in the current `cards` array shows its detail.
- `title`: H5 and Wevu default to `Task board`.

Column IDs and card IDs must each be unique. IDs, column labels and card titles must be nonblank. `columnId` and every entry in `allowedDestinationIds` must reference existing columns. `allowedDestinationIds` must be a string array; use `[]` to grant no moves. Out-of-range counts, duplicate IDs, unknown columns or a malformed destination list reject the entire board. Only the boolean `true` grants approval. Other `canApprove` values, including the string `'true'`, prevent approval of that card without rejecting the board.

Intents:

```ts
type BoardIntent
  = | { action: 'select', id: string }
    | { action: 'move', id: string, fromColumnId: string, toColumnId: string }
    | { action: 'approve', id: string, columnId: string }
```

`boardIntentAllowed(props: TaskBoardProps, intent: BoardIntent): boolean` in `task-board-actions.ts` checks the current configuration, locks, card and columns. A global lock, a disabled or busy card, or a disabled source column blocks all actions on that card.

- `select`: the card ID must differ from `selectedId`.
- `move`: `fromColumnId` must still be the card's column. `toColumnId` must be a different, enabled column in the card's grants.
- `approve`: `columnId` must still be the card's column and `canApprove === true`. The application decides whether approval moves the card.

Before committing, call the helper again with the latest props and recheck business permissions, especially after asynchronous work. On rejection, keep the data unchanged and use `error` to explain why. The board uses buttons, not drag-and-drop. H5 and Wevu show disabled buttons for moves and approvals that have not been granted.

### React for WeChat mini programs {#task-board-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/task-board utils/react-page
```

Enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react) and install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then every installed `./styles/varo-*.css` file. Do not also load the package stylesheet. The board is editable source only, not an export of `@varo-ui/react`. Its only control is `VButton`. At the page root it fits the default [template depth of 4](/en/guide/installation#weapp-react-depth), including raw text (`#text`), without a host plugin.

Import `TaskBoard` by name from `src/components/blocks/task-board.tsx`. It accepts `TaskBoardProps & { onIntent?: (intent: BoardIntent) => void }`. Import the [types and validation helper above](#task-board) from the adjacent `task-board-actions.ts`. Only application updates to `selectedId` or `cards` change the displayed detail or card position.

Each card has an inspect button, disabled for the current selection. The board shows approval only when granted and move buttons only for granted columns other than the source. Omitting `onIntent` or setting `loading`, `busy` or `disabled` keeps the content visible but disables all actions. An `error` alone does not lock the board.

Save the following snippets as `src/pages/task-board/view.tsx` and the adjacent `index.ts`, respectively. Keep `index.json` beside them (`{}` is sufficient) and add `pages/task-board/index` to the application's `pages` list.

```tsx
import type { BoardIntent, TaskBoardProps } from '../../components/blocks/task-board-actions'
import { useState } from 'react'
import { TaskBoard } from '../../components/blocks/task-board'
import { boardIntentAllowed } from '../../components/blocks/task-board-actions'

const initial: TaskBoardProps = {
  title: 'Packing board',
  columns: [
    { id: 'todo', label: 'To pack' },
    { id: 'review', label: 'In review' },
    { id: 'packed', label: 'Packed' },
  ],
  cards: [
    { id: 'bottle', title: 'Bottle', detail: 'Tighten the cap', columnId: 'todo', allowedDestinationIds: ['review'] },
  ],
}

export function TaskBoardDemo() {
  const [board, setBoard] = useState(initial)

  function decide(intent: BoardIntent) {
    setBoard((current) => {
      if (!boardIntentAllowed(current, intent)) { return current }
      if (intent.action === 'select') { return { ...current, selectedId: intent.id } }
      const columnId = intent.action === 'approve' ? 'packed' : intent.toColumnId
      const cards = current.cards.map(card => card.id !== intent.id
        ? card
        : {
            ...card,
            columnId,
            canApprove: columnId === 'review',
            allowedDestinationIds: columnId === 'todo' ? ['review'] : ['todo'],
          })
      return { ...current, cards }
    })
  }

  return <TaskBoard {...board} onIntent={decide} />
}
```

```ts
import { createReactPage } from '../../lib/varo-react-page'
import { TaskBoardDemo } from './view'

Page(createReactPage(TaskBoardDemo))
```

Inspect Bottle to see “Tighten the cap”, move it to In review, then tap 批准 (Approve). This example puts it in Packed and keeps it selected. You can move it back to To pack. The example updates local state only. See the [packing board](/en/guide/installation#weapp-react-board) for checklist items across multiple pages.

## Basic data grid {#data-grid}

`DataGridProps`, `GridColumn`, `GridRecord`, `GridDraft`, `GridIntent` are exported from `data-grid-actions.ts`.

| Dimension | Supported behavior                                                                                 |
| --------- | -------------------------------------------------------------------------------------------------- |
| Base      | Stable-ID records, always-visible primary text, explicit page controls and totals                  |
| Columns   | Controlled visible-column IDs; hiding all optional columns does not hide primary labels            |
| Editing   | Controlled text fields, application field/submission errors, save/cancel; no automatic persistence |
| Expansion | Controlled per-record long detail, open/close controls                                             |
| Filtering | Controlled text query intent; application supplies matching rows and total                         |
| Grouping  | Controlled group-mode request; visible headings use application-assigned `record.group`            |

Column: `{ id: string, label: string, editable?: boolean, disabled?: boolean }`. Disabled columns cannot change visibility or be edited. Record: `{ id: string, primary: string, cells: Record<string,string>, detail: string, group?: string, canEdit?: boolean, disabled?: boolean, busy?: boolean }`. H5 and Wevu display `Not supplied` for missing cells, not zero. When `grouped` is enabled, each row needs a nonblank `group`. The renderer uses `gridSections(records, grouped)` to collect rows with the same label on the **current page** in order of first appearance. The application owns group assignment, filtering and cross-page ordering.

Required controlled props: `records`, `columns`, `columnIds`, `expandedIds`, `query`, `grouped`, `page`, `total`. `page` is one-based. `pageSize` defaults to 20 (1–50). Supply only the requested page, never a full dataset to be clipped. Records may be fewer than the page size, but may not exceed either it or the remaining declared total. Invalid page, total, IDs, columns or bounds reject explicitly. Column IDs are unique and refer to declared columns. Expansion IDs may persist across pages.

Optional props: `draft?: { rowId, values: Record<string,string> } | null`, `fieldErrors?: Record<string,string>` (default `{}`), and the common props. H5 and Wevu default `title` to `Basic data grid`. Field values are strings. The application parses numbers and validates business rules. For example, the H5 and Wevu demos require a unique nonblank title and integer hours from 0 to 8.

Call `gridIntentAllowed(props, intent)` before accepting any request. Before committing asynchronous work, check again with the latest props and recheck business permissions.

- The row must be on the current page, enabled, not `busy` and have `canEdit === true` to allow editing. The field also needs an enabled column with `editable === true`. The string `'true'` grants neither permission. `columnIds` controls visibility only. Cells follow `columns` definition order, and hiding a column does not hide its editable field.
- `save` carries a copy of the draft values. The row ID, complete set of keys and all string values must match the latest controlled draft, and at least one value must differ from the record. Stale requests, missing or extra keys and non-string values are rejected.
- If any changed field's column is disabled, removed or no longer editable, the entire save is rejected rather than silently dropping that field. Unchanged read-only values may accompany other valid changes. Keep the draft and restore permission or revert that field before saving again.

Intents:

| Action    | Payload                               |
| --------- | ------------------------------------- |
| `columns` | `ids: string[]`                       |
| `expand`  | `id`, `expanded: boolean`             |
| `filter`  | `query: string`                       |
| `group`   | `grouped: boolean`                    |
| `page`    | `page: number`                        |
| `edit`    | `id`                                  |
| `field`   | `id`, `fieldId`, `value: string`      |
| `save`    | `id`, `values: Record<string,string>` |
| `cancel`  | `id`                                  |

The application creates a draft on `edit` and replaces controlled draft values on `field`. If validation fails on save, keep the draft and show the errors. On success, update the record and clear the draft. Filtering, grouping and paging are disabled during editing. Cancel remains available while loading, busy or disabled, when configuration is invalid or when the edited row disappears. A missing row displays an explanation instead of creating a replacement record to edit. Already-expanded details can still be collapsed while locked.

### React for WeChat mini programs {#data-grid-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/data-grid utils/react-page
```

Enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react) and install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then every installed `./styles/varo-*.css` file. Do not also load the package stylesheet. This source-only Block includes `VButton` and a standard `VInput`. At the page root it fits the default [template depth of 4](/en/guide/installation#weapp-react-depth), including raw text (`#text`), without a host plugin.

Import `DataGrid` by name from `src/components/blocks/data-grid.tsx`. It accepts `DataGridProps & { onIntent?: (intent: GridIntent) => void }`. Import the [types and validation helper above](#data-grid) from the adjacent `data-grid-actions.ts`. The default title is 数据表格 and missing cells read 未提供. Loading suppresses the empty message. Requests take effect only when the application updates props. Omitting `onIntent` disables every action, including cancel and collapse.

Save the following snippets as `src/pages/data-grid/view.tsx` and the adjacent `index.ts`, respectively. Keep `index.json` beside them (`{}` is sufficient) and add `pages/data-grid/index` to the application's `pages` list.

```tsx
import type { DataGridProps, GridIntent, GridRecord } from '../../components/blocks/data-grid-actions'
import { useReducer } from 'react'
import { DataGrid } from '../../components/blocks/data-grid'
import { gridIntentAllowed } from '../../components/blocks/data-grid-actions'

type State = Omit<DataGridProps, 'records' | 'total' | 'pageSize'> & { rows: GridRecord[] }

const initial: State = {
  columns: [{ id: 'qty', label: 'Quantity', editable: true }, { id: 'bag', label: 'Location' }],
  columnIds: ['qty', 'bag'],
  expandedIds: [],
  query: '',
  grouped: false,
  page: 1,
  rows: [
    { id: 'a', primary: 'Travel cup', cells: { qty: '1', bag: 'Side pocket' }, detail: 'Tighten the lid', group: 'Carry-on', canEdit: true },
    { id: 'b', primary: 'Umbrella', cells: { qty: '1' }, detail: 'Use the sleeve', group: 'Checked' },
    { id: 'c', primary: 'Steel cup', cells: { qty: '2', bag: 'Inner pocket' }, detail: 'Empty the cup', group: 'Checked', canEdit: true },
  ],
}

function pageProps({ rows, ...grid }: State): DataGridProps {
  const matches = grid.query ? rows.filter(row => row.primary.includes(grid.query)) : rows
  const pageSize = 2
  const start = (grid.page - 1) * pageSize
  return { ...grid, pageSize, total: matches.length, records: matches.slice(start, start + pageSize) }
}

function decide(state: State, intent: GridIntent): State {
  const props = pageProps(state)
  if (!gridIntentAllowed(props, intent)) { return state }
  switch (intent.action) {
    case 'filter': return { ...state, query: intent.query, page: 1 }
    case 'group': return { ...state, grouped: intent.grouped }
    case 'page': return { ...state, page: intent.page }
    case 'columns': return { ...state, columnIds: intent.ids }
    case 'expand': {
      const ids = state.expandedIds
      return { ...state, expandedIds: intent.expanded ? [...ids, intent.id] : ids.filter(id => id !== intent.id) }
    }
    case 'edit': {
      const row = props.records.find(item => item.id === intent.id)!
      return { ...state, draft: { rowId: row.id, values: { ...row.cells } } }
    }
    case 'field': {
      const values = { ...state.draft!.values, [intent.fieldId]: intent.value }
      return { ...state, draft: { rowId: intent.id, values }, error: '' }
    }
    case 'cancel': return { ...state, draft: null, error: '' }
    case 'save': {
      const qty = intent.values['qty']
      if (!qty || !/^[1-9]$/.test(qty)) { return { ...state, error: 'Enter a whole number from 1 to 9.' } }
      const rows = state.rows.map(row => row.id === intent.id ? { ...row, cells: { ...row.cells, qty } } : row)
      return { ...state, rows, draft: null, error: '' }
    }
  }
}

export function DataGridDemo() {
  const [state, dispatch] = useReducer(decide, initial)
  return <DataGrid {...pageProps(state)} onIntent={dispatch} />
}
```

```ts
import { createReactPage } from '../../lib/varo-react-page'
import { DataGridDemo } from './view'

Page(createReactPage(DataGridDemo))
```

Go to page 2, filter by `cup` to return to page 1, then enable grouping. Expand Travel cup to see “Tighten the lid”. Hide Quantity, edit Travel cup's quantity to `0` and tap 保存修改 (Save changes) to see the error. Change it to `3` and save again. Show the column, edit the value to `4` and cancel. The quantity stays at `3`. This example updates memory only. See [item details](/en/guide/installation#weapp-react-grid) for checklist renaming.

## Local demo and verification boundaries

The playground integrator connects H5 `/?demo=data-workspace` and native `/blocks-lab/data-workspace/index`. The demo uses one in-memory list of Alpha/Beta/Gamma/Delta tasks: the chart sums their hours, board moves and accepted grid edits update those records, and selecting a schedule date can filter the grid. The optional twelve-category sample calculates zero for categories without records. Invalid-configuration controls supply 13 categories, an invalid calendar date, 51 cards or a page size of 51. These inputs are labelled as error examples, not service responses.

The application rejects moving Alpha to Done until it has been explicitly approved. Beta has restricted destinations, and Gamma is locked. A local occupancy toggle makes Alpha's schedule slot conflict with the application ledger. Grid field errors or duplicate titles keep the draft open; corrected data can then be saved. Loading, busy, disabled, empty and error toggles only supply display states and do not represent network work.

Matching H5/native E2E source covers seven scenarios: chart values/zero/detail/12-versus-13 bounds; date navigation and disabled dates; rejected slot/date filtering/selection preservation; rejected and approved board moves with changed chart totals; all grid view dimensions and page bounds; rejected/accepted edits and cancel while busy; and state/error/configuration paths for all four Blocks. Tests operate real controls and assert rendered records, not `setData`, page methods or event counters. H5 scenarios request screenshots; native screenshots are requested only in DevTools mode.

Written scenarios do not establish passing validation. Complete generation, routes, manifests/navigation, the required-pair gate and fresh builds, then validate H5/native. Native checks require a configured, supported native engine/DevTools environment and valid local host configuration; the local demo needs no service credentials. Visual/device behavior, finite-value boundaries and profile certification require independent execution, not source inspection.
