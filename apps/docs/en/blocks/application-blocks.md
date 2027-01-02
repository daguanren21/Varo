# Application Blocks

All seven application Blocks below provide editable source for stable H5 (Vue) and Weapp (Wevu), plus experimental React variants for WeChat mini programs (`weapp-react`). Components handle controlled presentation; applications must connect account, authorization, booking and persistence services.

## Install and ownership

```bash
pnpm dlx @varo-ui/cli add --target h5 blocks/settings-panel
pnpm dlx @varo-ui/cli add --target weapp blocks/step-form
```

For H5 and Wevu, use any item below. Each installs `src/components/blocks/<name>.vue` and the pure `<name>-actions.ts` types and functions. Import from this installed directory, without referencing repository Registry source. Install the npm dependencies reported by the CLI separately. The table lists dependencies for these two targets. Blocks available on the experimental `weapp-react` profile use `.tsx` files. See their individual setup sections for dependencies.

| Unit                  | Direct component dependencies |
| --------------------- | ----------------------------- |
| `settings-panel`      | Button, Switch                |
| `onboarding-flow`     | Button                        |
| `step-form`           | Button, Input, Switch         |
| `status-timeline`     | Button                        |
| `summary-dashboard`   | Button                        |
| `appointment-booking` | Button                        |
| `people-manager`      | Button                        |

The manifests resolve each component's own utility, theme and headless dependencies. No full application, retail or Agent bundle is pulled in. Wevu consumers load the installed CSS globally through their `weapp.styles` configuration; native Blocks do not import H5/global CSS into component-local WXSS.

The application maintains records, controlled selection, validation results, permissions and pending state, and handles navigation and external operations. After receiving an event, re-read current data, especially after asynchronous validation. Keep rejected values and errors visible; apply accepted changes with immutable replacement. Events do not confirm service success. Blocks look up the current item and reject missing, disabled, busy, unsupported or unchanged mutations, but the application must still enforce authorization.

All units accept an optional `title`. Wevu collections default to empty before binding; callers must still supply required collections with stable, unique IDs. Text wraps without truncation or hover-only details. Blocks do not make network calls, persist data or fabricate metrics.

## settings-panel

`SettingEntry` is a discriminated union:

```ts
interface SettingOption { value: string, label: string, disabled?: boolean }
type SettingEntry = {
  id: string
  label: string
  description?: string
  disabled?: boolean
  pending?: boolean
  error?: string
} & (
  | { kind: 'boolean', value: boolean }
  | { kind: 'choice', value: string, options: SettingOption[] }
  | { kind: 'readonly', value: string }
)
interface SettingChange { id: string, value: string | boolean }
```

| Prop/event                | Contract                                                            |
| ------------------------- | ------------------------------------------------------------------- |
| `entries: SettingEntry[]` | Required, controlled values and eligible choices                    |
| `loading`, `disabled`     | Optional, default `false`; disable mutations, retain rows           |
| `error`                   | Optional application-level error; per-row errors remain independent |
| `change(SettingChange)`   | A proposed value, not a persisted preference                        |

Read-only entries have no control. Pending/disabled entries and disabled options cannot emit a change. Choosing the current value is a no-op. The pure `canChangeSetting(entry, value, blocked?)` helper is available to application handlers.

```vue
<script setup lang="ts">
import type { SettingChange, SettingEntry } from './components/blocks/settings-panel-actions'
import { shallowRef } from 'vue'
import { canChangeSetting } from './components/blocks/settings-panel-actions'
import SettingsPanel from './components/blocks/settings-panel.vue'

const entries = shallowRef<SettingEntry[]>([
  { id: 'alerts', kind: 'boolean', label: 'Local alerts', value: false },
])
function accept(change: SettingChange) {
  const entry = entries.value.find(item => item.id === change.id)
  if (!entry || !canChangeSetting(entry, change.value)) { return }
  if (entry.kind !== 'boolean' || typeof change.value !== 'boolean') { return }
  entries.value = [{ ...entry, value: change.value }]
}
</script>

<template>
  <SettingsPanel :entries="entries" @change="accept" />
</template>
```

For Wevu use `wevu` instead of `vue`; the event still has one object payload.

### React for WeChat mini programs {#settings-panel-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/settings-panel utils/react-page
```

Follow the [display preferences setup](/en/guide/installation#weapp-react-preferences) to enable dynamic rendering, install dependencies and load global styles. This editable Block is source-only. Do not import it from `@varo-ui/react`. The command includes `VSwitch` and [VSelector](/en/components/selector). At the page root it fits the default [template depth of 4](/en/guide/installation#weapp-react-depth), including raw text (`#text`), without a host plugin.

Import `SettingsPanel` and the `SettingsPanelProps` type by name from `src/components/blocks/settings-panel.tsx`. Pass `entries: readonly SettingEntry[]`. Optional props are `title`, `loading`, `disabled`, `error` and `onChange?: (change: SettingChange) => void`. The data types above and `canChangeSetting` come from the adjacent `settings-panel-actions.ts`, shared with Wevu.

- Use stable, unique, nonblank row IDs and nonblank labels. A `boolean` row renders a switch, a `choice` row renders a single-select `VSelector`, and a `readonly` row displays text only. For multiple selections, place a separate `VSelector` outside the panel.
- `loading`, `disabled` or omitting `onChange` locks the whole panel. A row's `pending` or `disabled` flag locks just that row. Loading, panel errors and row errors keep existing content visible. An `error` alone does not lock editing.
- A change requests `{ id, value }` without updating or saving the value. Replacing rows or options, changing the selection or locking a control invalidates old taps, even if the original state returns.

Save this as `src/pages/settings-panel/view.tsx`. Register `Page(createReactPage(SettingsPanelDemo))` in the adjacent `index.ts` using the [page entry guide](/en/guide/installation#weapp-react-page). The example finds the latest record by ID and replaces only that row after validation.

```tsx
import type { SettingChange, SettingEntry } from '../../components/blocks/settings-panel-actions'
import { useState } from 'react'
import { SettingsPanel } from '../../components/blocks/settings-panel'
import { canChangeSetting } from '../../components/blocks/settings-panel-actions'

const initial: SettingEntry[] = [
  { id: 'scope', kind: 'readonly', label: 'Applies to', value: 'Current page' },
  { id: 'pending', kind: 'boolean', label: 'Show unpacked items only', value: false },
  {
    id: 'limit',
    kind: 'choice',
    label: 'Item list',
    value: 'page',
    options: [{ value: 'page', label: 'First 4 items' }, { value: 'all', label: 'All' }],
  },
]

export function SettingsPanelDemo() {
  const [entries, setEntries] = useState(initial)

  function accept({ id, value }: SettingChange) {
    setEntries((current) => {
      const index = current.findIndex(item => item.id === id)
      const entry = current[index]
      if (!entry || !canChangeSetting(entry, value)) { return current }

      const next = current.slice()
      if (entry.kind === 'boolean' && typeof value === 'boolean') {
        next[index] = { ...entry, value }
      }
      else if (entry.kind === 'choice' && typeof value === 'string') {
        next[index] = { ...entry, value }
      }
      return next
    })
  }

  return <SettingsPanel title="Display settings" entries={entries} onChange={accept} />
}
```

For asynchronous work, look up the row by ID and recheck permissions, the record revision and `canChangeSetting(entry, value, loading || disabled)` on receipt and after awaiting. Keep the previous value on rejection. See the [local checklist walkthrough](/en/guide/installation#weapp-react-preferences) for a draft with a separate Apply action.

## onboarding-flow

```ts
interface OnboardingStep {
  id: string
  title: string
  description: string
  canContinue: boolean
}
interface OnboardingIntent {
  action: 'back' | 'next' | 'finish' | 'close'
  stepId: string
  position: number
}
```

Required props: `steps: OnboardingStep[]`, `position: number` (zero-based). Optional: `busy`, `disabled` (both `false`), `error`, `title`. H5 and Wevu event: `intent(OnboardingIntent)`.

`back` is unavailable at the first step. `next` appears before the last step and `finish` at the last; both require `canContinue === true`. Strings do not grant permission. Invalid positions show an empty state. `close` remains available while busy, disabled or empty, with `stepId` set to `''` if no step exists. The application decides when to hide the component, change steps or record completion. `canNavigateOnboarding` provides the same eligibility checks.

### React for WeChat mini programs {#onboarding-flow-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/onboarding-flow utils/react-page
```

Follow the [wizard setup](/en/guide/installation#weapp-react-wizard) to enable dynamic rendering, install dependencies and load global styles. This editable Block is source-only. Do not import it from `@varo-ui/react`. The command includes [VWizard](/en/components/wizard). At the page root it fits the default [template depth of 4](/en/guide/installation#weapp-react-depth), including raw text (`#text`), without a host plugin.

Import `OnboardingFlow` and the `OnboardingFlowProps` type by name from `src/components/blocks/onboarding-flow`. Use the props above plus optional `finishText` and `closeText`. Handle `onIntent?: (intent: OnboardingIntent) => void` instead of the SFC event. The step and intent types and `canNavigateOnboarding` come from `onboarding-flow-actions.ts`, shared with Wevu. `error` displays feedback without restricting navigation. Set the current step's `canContinue` to `false` to block Next or Finish.

Save this as `src/pages/onboarding-flow/view.tsx`. Register `Page(createReactPage(OnboardingFlowDemo))` in the adjacent `index.ts` using the [page entry guide](/en/guide/installation#weapp-react-page). Move between the two instructions and tap **Got it** or **Skip** to exit. The page displays the outcome without persisting it.

```tsx
import type { OnboardingIntent, OnboardingStep } from '../../components/blocks/onboarding-flow-actions'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { OnboardingFlow } from '../../components/blocks/onboarding-flow'
import { canNavigateOnboarding } from '../../components/blocks/onboarding-flow-actions'

const steps: OnboardingStep[] = [
  { id: 'edit', title: 'Trip details', description: 'Enter a destination and trip length.', canContinue: true },
  { id: 'apply', title: 'Review checklist', description: 'Save separately after applying changes.', canContinue: true },
]

export function OnboardingFlowDemo() {
  const [position, setPosition] = useState(0)
  const [result, setResult] = useState('')

  function decide({ action, position: from, stepId }: OnboardingIntent) {
    if (from !== position || stepId !== (steps[position]?.id ?? '')) { return }
    if (!canNavigateOnboarding(steps, position, action)) { return }
    if (action === 'finish' || action === 'close') {
      setResult(action === 'finish' ? 'Instructions completed' : 'Instructions skipped')
      return
    }
    setPosition(position + (action === 'next' ? 1 : -1))
  }

  if (result) { return <Text>{result}</Text> }
  return (
    <OnboardingFlow
      title="Instructions"
      steps={steps}
      position={position}
      onIntent={decide}
      finishText="Got it"
      closeText="Skip"
    />
  )
}
```

## step-form

```ts
interface StepFormOption { value: string, label: string, disabled?: boolean }
type StepFormField = {
  id: string
  label: string
  description?: string
  disabled?: boolean
} & (
  | { kind: 'text', placeholder?: string, maxLength?: number }
  | { kind: 'choice', options: StepFormOption[] }
  | { kind: 'boolean' }
)
interface StepFormStep {
  id: string
  title: string
  description?: string
  fields: StepFormField[]
  disabled?: boolean
}
type StepFormValues = Record<string, string | boolean>
type StepFormIntent
  = | { action: 'change', stepId: string, fieldId: string, value: string | boolean }
    | { action: 'previous' | 'next' | 'submit', stepId: string, position: number, values: StepFormValues }
```

Required: `steps`, `position` (zero-based), `values`. Field IDs must be unique across steps so values survive navigation. Optional: `errors: Record<string, string>` (default `{}`), submission `error`, `busy`, `disabled`, `title`. H5 and Wevu event: `intent(StepFormIntent)`.

Text changes carry strings, boolean fields carry booleans, and choice changes must match an enabled option. Only fields in the current step can change. Previous/next are bounded; submit is only available at the last step. A step's `disabled` flag blocks its editing and forward action, but still allows going back. Global `busy`/`disabled` block all form actions. Validation errors are shown without clearing values or optimistically advancing. The navigation payload includes a value snapshot; accept it only if it still belongs to the current application revision. Helpers: `canChangeStepField`, `canNavigateStepForm`.

An application submission handler should:

1. Apply field changes to its controlled value map.
2. On next/submit, set `busy`, await its actual validation callback, and inject field/submission errors on rejection.
3. Recheck the current step/revision after awaiting; clear `busy` in `finally`.
4. Advance `position` only after accepting validation. Submit through the application's service or local data owner; do not treat the event as success.

The H5 and Wevu versions compose a host form with VInput and VSwitch, without VForm's validation provider. H5 uses a semantic `<form>` and prevents default submission. Wevu uses a host `<form>` and VButton submit.

### React for WeChat mini programs {#step-form-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/step-form utils/react-page
```

Follow the [wizard setup](/en/guide/installation#weapp-react-wizard) to enable dynamic rendering, install dependencies and load global styles. This editable Block is source-only. Do not import it from `@varo-ui/react`. The command includes [VWizard](/en/components/wizard), `VInput`, `VSwitch` and single-select [VSelector](/en/components/selector) for `choice` fields. At the page root this example uses plain input and fits the default [template depth of 4](/en/guide/installation#weapp-react-depth), including raw text (`#text`), without a host plugin. Setting `maxLength` on a text field requires [varoReactHosts()](/en/guide/installation#weapp-react-hosts).

Import `StepForm` and the `StepFormProps` type by name from `src/components/blocks/step-form`. Use the props above plus optional `submitText`. Handle `onIntent?: (intent: StepFormIntent) => void` instead of the SFC event. The data types and both eligibility helpers come from `step-form-actions.ts`, shared with Wevu.

- `change` requests an edit to one field. `previous`, `next` and `submit` each include the current step ID, position and a snapshot of controlled values from **all steps**. React does not submit a DOM or Wevu `<form>`. The application receives a `submit` request.
- `errors` maps field IDs to feedback, and `error` displays a form-level message. Neither locks actions. Keep `position` and the existing input when validation fails.
- Changes to any step's fields, options or controlled values invalidate previously queued navigation taps. Editing the same text field does not remount the input. The application must still recheck all fields and permissions before submission.

Save this as `src/pages/step-form/view.tsx`. Register `Page(createReactPage(StepFormDemo))` in the adjacent `index.ts` using the [page entry guide](/en/guide/installation#weapp-react-page). Leave the destination blank and tap 下一步 (Next) to see the error. Enter a destination, choose a travel mode, toggle the filter, then go back to check your draft. **Show result** only displays the current selection.

```tsx
import type { StepFormIntent, StepFormStep, StepFormValues } from '../../components/blocks/step-form-actions'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { StepForm } from '../../components/blocks/step-form'
import { canChangeStepField, canNavigateStepForm } from '../../components/blocks/step-form-actions'

const steps: StepFormStep[] = [
  { id: 'trip', title: 'Trip', fields: [{ id: 'destination', kind: 'text', label: 'Destination' }] },
  {
    id: 'options',
    title: 'Checklist options',
    fields: [
      {
        id: 'mode',
        kind: 'choice',
        label: 'Travel mode',
        options: [{ value: 'Train', label: 'Train' }, { value: 'Plane', label: 'Plane' }],
      },
      { id: 'unpacked', kind: 'boolean', label: 'Show unpacked items only' },
    ],
  },
]

export function StepFormDemo() {
  const [position, setPosition] = useState(0)
  const [values, setValues] = useState<StepFormValues>({ destination: '', mode: 'Train', unpacked: false })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [result, setResult] = useState('')

  function decide(intent: StepFormIntent) {
    const step = steps[position]
    if (!step || step.id !== intent.stepId) { return }
    if (intent.action === 'change') {
      const field = step.fields.find(item => item.id === intent.fieldId)
      if (!field || !canChangeStepField(field, intent.value, values, step.disabled)) { return }
      setValues(current => ({ ...current, [intent.fieldId]: intent.value }))
      if (errors[intent.fieldId]) { setErrors({ ...errors, [intent.fieldId]: '' }) }
      return
    }
    if (intent.position !== position || !canNavigateStepForm(steps, position, intent.action)) { return }
    if (intent.action === 'previous') {
      setPosition(position - 1)
      return
    }
    const { destination, mode, unpacked } = intent.values
    if (typeof destination !== 'string' || !destination.trim()) {
      setErrors({ destination: 'Enter a destination' })
      return
    }
    if (intent.action === 'next') { setPosition(position + 1) }
    else { setResult(`${destination.trim()} · ${mode} · ${unpacked ? 'Unpacked only' : 'All items'}`) }
  }

  if (result) { return <Text>{result}</Text> }
  return (
    <StepForm
      title="Checklist setup"
      steps={steps}
      position={position}
      values={values}
      errors={errors}
      submitText="Show result"
      onIntent={decide}
    />
  )
}
```

## status-timeline

```ts
interface TimelineEntry {
  id: string
  title: string
  detail: string
  timeLabel: string
  status: 'pending' | 'active' | 'complete' | 'error'
  statusLabel: string
  canRetry?: boolean
  canDetail?: boolean
  disabled?: boolean
  busy?: boolean
}
interface TimelineIntent { action: 'retry' | 'detail', id: string }
```

Required: `entries`. Optional: `loading`, `disabled`, `error`, `title`. H5 and Wevu event: `intent(TimelineIntent)`.

Records appear in supplied order with application-provided timestamps and status labels. The Block does not sort, localize, measure or generate them. `loading` and `error` keep existing content visible. Retry requires `status === 'error'` and `canRetry === true`. Detail independently requires `canDetail === true`. Entry-level `busy` or `disabled` and global `loading` or `disabled` block both actions. `error` alone does not lock actions.

### React for WeChat mini programs

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/status-timeline utils/react-page
```

Enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react) and install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. This editable Block is source-only. Do not import it from `@varo-ui/react` or add the package stylesheet. The command includes [VTimeline](/en/components/timeline) and `VButton`, which the Block composes. At the page root it fits the default [template depth of 4](/en/guide/installation#weapp-react-depth), including raw text (`#text`), without a host plugin.

Import `StatusTimeline` and `StatusTimelineProps` by name from `src/components/blocks/status-timeline`. Pass `entries: readonly TimelineEntry[]` and the optional props above. Use `onIntent?: (intent: TimelineIntent) => void` instead of the SFC event. Import `TimelineEntry`, `TimelineIntent` and `canRequestTimeline` from the adjacent `status-timeline-actions.ts`, shared with Wevu.

Save the example as `src/pages/history/view.tsx`. Register `Page(createReactPage(StatusTimelineDemo))` in the adjacent `index.ts` using the [page entry guide](/en/guide/installation#weapp-react-page). Tap the detail action to toggle unit prices. Retry recalculates the subtotal from local prices, then revokes retry permission while keeping details available.

```tsx
import type { TimelineEntry, TimelineIntent } from '../../components/blocks/status-timeline-actions'
import { useState } from 'react'
import { StatusTimeline } from '../../components/blocks/status-timeline'
import { canRequestTimeline } from '../../components/blocks/status-timeline-actions'

const prices = [12, 8]

export function StatusTimelineDemo() {
  const [expanded, setExpanded] = useState(false)
  const [entry, setEntry] = useState<TimelineEntry>({
    id: 'subtotal',
    title: 'Subtotal',
    detail: 'Previous calculation incomplete',
    timeLabel: 'This estimate',
    status: 'error',
    statusLabel: 'Retry needed',
    canRetry: true,
    canDetail: true,
  })

  function decide({ id, action }: TimelineIntent) {
    if (id !== entry.id || !canRequestTimeline(entry, action)) { return }
    if (action === 'detail') {
      setExpanded(value => !value)
      return
    }
    const total = prices.reduce((sum, price) => sum + price, 0)
    setEntry({ ...entry, status: 'complete', statusLabel: 'Calculated', detail: `Subtotal: ¥${total}`, canRetry: false })
  }

  return (
    <StatusTimeline
      entries={[entry]}
      onIntent={decide}
      title={expanded ? `Unit prices (CNY): ${prices.join(', ')}` : 'Estimate history'}
    />
  )
}
```

Each detail or retry tap requests just that action without bubbling to a parent. Taps from replaced records, revoked permissions or locked actions are not replayed when enabled again. Look up the current entry by ID and recheck `canRequestTimeline(entry, action, loading || disabled)` on receipt and after any asynchronous work. The Block does not fetch data, retry or open details automatically. In the [local example](/en/guide/installation#weapp-react-outcomes), tap 查看试算过程 on the [estimate result](/en/components/result).

## summary-dashboard

```ts
interface SummaryMetric { id: string, label: string, value: string, context: string }
interface SummaryRow { id: string, title: string, detail: string }
interface SummaryPeriod { id: string, label: string, disabled?: boolean }
type SummaryIntent = { action: 'period', id: string } | { action: 'retry' }
```

Required: `metrics`, `summaries`, `periods`, `period: string`. Optional: `loading`, `disabled`, `error`, `canRetry` (all boolean flags default to `false`), `title`. H5 and Wevu event: `intent(SummaryIntent)`.

The application supplies formatted metric strings with their context; the Block provides no charts, aggregation or generated trends. Controlled `period` can represent an application-defined period or filter. Current and disabled options cannot be selected. Retry requires a nonempty error and explicit `canRetry`, and is blocked while loading or disabled. Rows and metrics remain visible during loading or errors. `canSelectSummaryPeriod` checks selection. Wevu metrics stack vertically, H5 can use two columns on wider screens, and React wraps metrics to fit.

### React for WeChat mini programs {#summary-dashboard-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/summary-dashboard utils/react-page
```

Enable dynamic rendering as described in [React on WeChat](/en/guide/installation#weapp-react) and install the dependencies reported by the CLI. In `src/app.css`, import `./styles/varo.css` first, then all installed `./styles/varo-*.css` files. Do not also load the package stylesheet. This source-only Block includes `VButton` and [VStatistic](/en/components/statistic). At the page root it fits the default [template depth of 4](/en/guide/installation#weapp-react-depth), including raw text (`#text`), without a host plugin.

Import `SummaryDashboard` and the `SummaryDashboardProps` type by name from `src/components/blocks/summary-dashboard`. Handle requests with `onIntent?: (intent: SummaryIntent) => void`. The data types above and the selection helper come from the adjacent `summary-dashboard-actions.ts`. The default heading is 数据概览 and the empty message is 暂无汇总数据. The active filter button is disabled. Loading keeps existing metrics and rows visible.

Save the example as `src/pages/summary-dashboard/view.tsx`. Register `Page(createReactPage(SummaryDashboardDemo))` in the adjacent `index.ts` using the [page entry guide](/en/guide/installation#weapp-react-page). Switch from **All** to **Awaiting payment** to update the order count and rows together.

```tsx
import type { SummaryIntent } from '../../components/blocks/summary-dashboard-actions'
import { useState } from 'react'
import { SummaryDashboard } from '../../components/blocks/summary-dashboard'
import { canSelectSummaryPeriod } from '../../components/blocks/summary-dashboard-actions'

const periods = [{ id: 'all', label: 'All' }, { id: 'pending', label: 'Awaiting payment' }]
const orders = [
  { id: 'a', title: 'Travel cup', detail: 'Awaiting payment', pending: true },
  { id: 'b', title: 'Folding umbrella', detail: 'Completed', pending: false },
]

export function SummaryDashboardDemo() {
  const [period, setPeriod] = useState('all')
  const rows = period === 'all' ? orders : orders.filter(order => order.pending)

  function select(intent: SummaryIntent) {
    if (intent.action === 'period' && canSelectSummaryPeriod(periods, period, intent.id)) {
      setPeriod(intent.id)
    }
  }

  return (
    <SummaryDashboard
      title="Order summary"
      periods={periods}
      period={period}
      summaries={rows}
      onIntent={select}
      metrics={[{ id: 'count', label: 'Orders', value: String(rows.length), context: 'Current filter' }]}
    />
  )
}
```

The application filters, calculates and formats values. The Block preserves input order. Set `loading` or `disabled` during refresh to lock filtering and retry; `error` alone does not lock filtering. Retry only sends `{ action: 'retry' }`. Recheck the error and `canRetry` before acting. Old taps are not replayed after a filter change, permission withdrawal or unlock. See the [local order statistics example](/en/guide/installation#weapp-react-statistics) for a dashboard with a chart.

## appointment-booking

```ts
interface BookingDate { id: string, label: string, disabled?: boolean }
interface BookingSlot {
  id: string
  dateId: string
  label: string
  detail?: string
  available: boolean
  busy?: boolean
}
type BookingIntent
  = | { action: 'date', dateId: string }
    | { action: 'slot' | 'submit', dateId: string, slotId: string }
    | { action: 'cancel' }
```

Required: `dates: BookingDate[]`, `slots: BookingSlot[]`, controlled `dateId: string` and `slotId: string`, `statusLabel: string` and `canSubmit: boolean`. Use `''` for no selection. Optional: `canCancel`, `loading`, `busy`, `disabled` (booleans default to `false`), `error` and `title` (strings). H5 and Wevu event: `intent(BookingIntent)`.

- `date` and `slot` request changes. Clear `slotId` when accepting a date change, even if the same slot ID exists on both dates. Only slots for the selected date appear. Repeated selections are no-ops.
- `loading`, `busy` or `disabled` locks selection and submission. `error` alone does not. `canSelectBookingSlot(dates, slots, dateId, slotId, blocked)` requires an unlocked, enabled date and an available, non-busy slot matching both IDs. `submit` also requires `canSubmit` to be true.
- `cancel` is available only when `canCancel` is true, even if other actions are locked. Cancelling a booking is separate from closing an editor and discarding a draft. The application owns authorization and confirmation. Recheck authoritative availability before submitting, report conflicts through `error` and update availability and `statusLabel` only after success.

### React for WeChat mini programs {#appointment-booking-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/appointment-booking utils/react-page
```

Follow the [appointment setup guide](/en/guide/installation#weapp-react-appointments) to enable dynamic rendering, install dependencies and load global styles. This editable Block is source-only. Do not import it from `@varo-ui/react`. The command includes [VTimeSelect](/en/components/time-select) and `VButton`. At the page root it fits the default [template depth of 4](/en/guide/installation#weapp-react-depth), including raw text (`#text`), without a host plugin.

Import `AppointmentBooking` and the `AppointmentBookingProps` type by name from `src/components/blocks/appointment-booking.tsx`. In addition to the props above, use `submitText` and `cancelText` to customize the button labels and `onIntent?: (intent: BookingIntent) => void` to receive requests. Import the data types and `canSelectBookingSlot` from the adjacent `appointment-booking-actions.ts`, shared with Wevu.

Save the example as `src/pages/appointment-booking/view.tsx`. Register `Page(createReactPage(AppointmentBookingDemo))` in the adjacent `index.ts` using the [page entry guide](/en/guide/installation#weapp-react-page). The example keeps the draft separate from the confirmed booking. Choosing another date leaves the booking intact until the application accepts a new `submit` request.

```tsx
import type { BookingDate, BookingIntent, BookingSlot } from '../../components/blocks/appointment-booking-actions'
import { useState } from 'react'
import { AppointmentBooking } from '../../components/blocks/appointment-booking'
import { canSelectBookingSlot } from '../../components/blocks/appointment-booking-actions'

const dates: BookingDate[] = [{ id: 'sat', label: 'Saturday' }, { id: 'sun', label: 'Sunday' }]
const slots: BookingSlot[] = [
  { id: 'am', dateId: 'sat', label: '09:00', available: true },
  { id: 'pm', dateId: 'sat', label: '14:00', available: false },
  { id: 'am', dateId: 'sun', label: '09:00', available: true },
]
const empty = { dateId: '', slotId: '' }

export function AppointmentBookingDemo() {
  const [draft, setDraft] = useState(empty)
  const [booking, setBooking] = useState<typeof empty>()
  const { dateId, slotId } = draft
  const unchanged = booking?.dateId === dateId && booking.slotId === slotId
  const canSubmit = !unchanged && canSelectBookingSlot(dates, slots, dateId, slotId)

  function decide(intent: BookingIntent) {
    if (intent.action === 'cancel') {
      if (!booking) { return }
      setBooking(undefined)
      setDraft(empty)
      return
    }
    if (intent.action === 'date') {
      if (intent.dateId !== dateId && dates.some(date => date.id === intent.dateId && !date.disabled)) {
        setDraft({ dateId: intent.dateId, slotId: '' })
      }
      return
    }
    if (intent.dateId !== dateId) { return }
    if (intent.action === 'slot') {
      if (intent.slotId !== slotId && canSelectBookingSlot(dates, slots, dateId, intent.slotId)) {
        setDraft({ dateId, slotId: intent.slotId })
      }
      return
    }
    if (canSubmit && intent.slotId === slotId) { setBooking(draft) }
  }

  return (
    <AppointmentBooking
      title="Pickup appointment"
      dates={dates}
      slots={slots}
      dateId={dateId}
      slotId={slotId}
      statusLabel={!booking ? 'Choose a time' : unchanged ? 'Booked locally' : 'Original booking still active'}
      canSubmit={canSubmit}
      canCancel={!!booking}
      onIntent={decide}
      submitText={booking ? 'Confirm change' : 'Confirm booking'}
      cancelText="Cancel booking"
    />
  )
}
```

Dates and slots follow the [TimeSelect data rules](/en/components/time-select). A refresh never submits or corrects the selection. A listed slot that becomes unavailable stays visibly selected but cannot be submitted. Stale taps are not replayed after a date change, target replacement or permission withdrawal. Recheck the current selection, availability and permissions on receipt and after asynchronous work. The [pickup walkthrough](/en/guide/installation#weapp-react-appointments) shows a drawer with local data only.

## people-manager

```ts
interface PersonChoice { value: string, label: string, disabled?: boolean }
interface ManagedPerson {
  id: string
  name: string
  detail: string
  role: string
  roleLabel: string
  status: string
  statusLabel: string
  roleChoices: PersonChoice[]
  statusChoices: PersonChoice[]
  canDetail: boolean
  canApprove: boolean
  canRemove: boolean
  disabled?: boolean
  busy?: boolean
  error?: string
}
interface PeopleFilter { id: string, label: string, disabled?: boolean }
type PersonMutation
  = | { action: 'role' | 'status', id: string, value: string }
    | { action: 'approve' | 'remove' | 'detail', id: string }
type PeopleIntent = PersonMutation
  | { action: 'filter', id: string }
  | { action: 'close' } | { action: 'more' }
```

Required: `people`, `filters`, controlled `filter`, `detailId` (`''` closes detail). Optional: `hasMore`, `loading`, `disabled`, `error`, `title`. H5 and Wevu event: `intent(PeopleIntent)`.

Supply data one page at a time. The demo uses two rows per page; at most 20 is recommended for this mobile layout. The component displays every supplied record without truncation. `hasMore` controls the `more` request; the application handles paging, filtering and fetching. This is not virtualization. Detail appears only for a current record with `canDetail`; it can still be closed while pending or after the record disappears.

The application supplies allowed role/status choices and approval/removal permissions. The Block does not infer permissions or approvable statuses from role names. Unchanged values and missing, disabled or busy records cannot be modified. `canRequestPerson` provides the same checks. Revoke `canApprove` after acceptance to prevent repeat approval. The application handles deletion confirmation: the demo confirms, rechecks the record, then removes it locally. Filter changes should clear details and pending confirmations for records no longer on the current page.

### React for WeChat mini programs {#people-manager-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/people-manager utils/react-page
```

Follow the [collaborator setup guide](/en/guide/installation#weapp-react-people) to enable dynamic rendering, install dependencies and load global styles. This Block is source-only. Do not import it from `@varo-ui/react`. The command includes [VContactCard](/en/components/contact-card), [VSelector](/en/components/selector) and `VButton`. At the page root it fits the default [template depth of 4](/en/guide/installation#weapp-react-depth), including raw text (`#text`), without a host plugin.

Import `PeopleManager` and the `PeopleManagerProps` type by name from `src/components/blocks/people-manager.tsx`. Use the props above with `people: readonly ManagedPerson[]`, `filters: readonly PeopleFilter[]` and `onIntent?: (intent: PeopleIntent) => void` for requests. Import the data types and `canRequestPerson` from `people-manager-actions.ts`, shared with Wevu.

- Filter and page in the application. Supply only visible records and fields the viewer may see. Never pass unauthorized data and rely on hidden details to protect it. Use `detail: ''` when access is denied. `filter` only marks the selection; `more` only requests additional rows.
- Details require a supplied row matching `detailId` with `canDetail === true`. The user can still request `close` if the row disappears, access is revoked or actions are locked. `loading` and `disabled` lock other actions. Row-level `busy` and `disabled` lock only that row. `error` only displays feedback.
- `role` and `status` require a different, enabled choice from the corresponding list. Pass an empty list to allow no changes. `approve` and `remove` require `canApprove === true` and `canRemove === true` respectively. Strings do not grant access. `canRequestPerson` does not replace authorization. Recheck visibility, revision and permissions by ID on receipt, at removal confirmation and after asynchronous work.

Save this as `src/pages/people-manager/view.tsx`. Register `Page(createReactPage(PeopleManagerDemo))` in the adjacent `index.ts` using the [page entry guide](/en/guide/installation#weapp-react-page). This page has one filter and one page of data. Open Lin's details, switch roles, then try canceling or confirming removal. Changes stay in page memory.

```tsx
import type { ManagedPerson, PeopleFilter, PeopleIntent } from '../../components/blocks/people-manager-actions'
import { useState } from 'react'
import { PeopleManager } from '../../components/blocks/people-manager'
import { canRequestPerson } from '../../components/blocks/people-manager-actions'
import { VButton } from '../../components/ui/button'

const filters: PeopleFilter[] = [{ id: 'all', label: 'All' }]
const initial: ManagedPerson[] = [{
  id: 'lin',
  name: 'Lin',
  detail: 'Folder collaborator',
  role: 'view',
  roleLabel: 'View only',
  status: 'active',
  statusLabel: 'Active',
  roleChoices: [{ value: 'view', label: 'View only' }, { value: 'edit', label: 'Organize' }],
  statusChoices: [],
  canDetail: true,
  canApprove: false,
  canRemove: true,
}]

export function PeopleManagerDemo() {
  const [state, setState] = useState({ people: initial, detailId: '', removing: false })

  function decide(intent: PeopleIntent) {
    setState((current) => {
      if (intent.action === 'close') { return { ...current, detailId: '', removing: false } }
      if (current.removing || intent.action === 'filter' || intent.action === 'more') { return current }
      const row = current.people.find(item => item.id === intent.id)
      if (!row || row.canDetail !== true || !canRequestPerson(row, intent)) { return current }
      if (intent.action === 'detail') { return { ...current, detailId: row.id } }
      if (row.id !== current.detailId) { return current }
      if (intent.action === 'remove') { return { ...current, removing: true } }
      if (intent.action !== 'role') { return current }
      const role = row.roleChoices.find(option => option.value === intent.value)
      if (!role) { return current }
      const next = { ...row, role: role.value, roleLabel: role.label }
      return { ...current, people: current.people.map(item => item === row ? next : item) }
    })
  }

  function finish(confirmed: boolean) {
    setState((current) => {
      if (current !== state || !current.removing) { return current }
      const row = current.people.find(item => item.id === current.detailId)
      if (!confirmed || !row || row.canDetail !== true
        || !canRequestPerson(row, { action: 'remove', id: current.detailId })) {
        return { ...current, removing: false }
      }
      return { people: current.people.filter(item => item !== row), detailId: '', removing: false }
    })
  }

  return (
    <>
      <PeopleManager
        title="Collaborators"
        people={state.people}
        filters={filters}
        filter="all"
        detailId={state.detailId}
        disabled={state.removing}
        onIntent={decide}
      />
      {state.removing && (
        <>
          <VButton onClick={() => finish(false)}>Cancel</VButton>
          <VButton tone="danger" onClick={() => finish(true)}>Confirm removal</VButton>
        </>
      )}
    </>
  )
}
```

## Complete local demos and E2E

- H5: `/?demo=application-blocks` → `ApplicationBlocksDemo.vue` and `useApplicationBlocksDemo.ts`.
- Native: `/blocks-lab/application/index` → the native composition and `use-application-demo.ts`.
- Scenarios: `apps/e2e/tests/{h5,weapp-native}/application-blocks.e2e.ts`.

Both demos have a button for each Block and labelled controls for injected disabled/pending/empty states. Switching sections preserves local state; reloading resets it. The form awaits local validation, rejects reserved or duplicate names, preserves input across steps and inserts an in-memory row after accepted consent. Timeline retry validates and imports another row, and Summary counts these rows and the people list. Booking uses a separate local ledger to demonstrate a conflict, then accepts and cancels another reservation. People provides paging, filters, permitted edits/approval and cancelable deletion confirmation. No network, email, authentication, payment or booking API is simulated.

The paired scenarios exercise controlled settings rejection; bounded onboarding/close; invalid, previous and successful form paths; timeline retry; derived summary/filter/error; booking conflict/acceptance/cancel; people grants/paging/edit/approval/removal; and empty/pending/disabled evidence. Tests operate on rendered controls and observable state, not `setData`, page-method stand-ins, source-text assertions or fake geometry.

Applications must connect real account storage, booking, authorization and asynchronous server validation. See [runtime evidence limits](/en/guide/installation#deterministic-e2e-and-evidence-boundaries) for headless, DevTools and device requirements.
