# Application Blocks

下表中的 7 个应用区块均提供稳定的 H5（Vue）和 Weapp（Wevu）源码，以及实验性的微信小程序 React（`weapp-react`）源码。组件负责受控展示；账号、授权、预约和持久化服务需由应用接入。

## 安装与所有权

```bash
pnpm dlx @varo-ui/cli add --target h5 blocks/settings-panel
pnpm dlx @varo-ui/cli add --target weapp blocks/step-form
```

H5 和 Wevu 可将名称替换为下表任一单元，每项安装 `src/components/blocks/<name>.vue` 和纯类型/函数文件 `<name>-actions.ts`。从安装目录导入，不直接引用仓库 Registry 源码。npm 依赖需按 CLI 报告另行安装。下表列出这两个目标的依赖；实验性 `weapp-react` 区块使用 `.tsx`，依赖见各自的接入说明。

| 单元                  | 直接组件依赖          |
| --------------------- | --------------------- |
| `settings-panel`      | Button、Switch        |
| `onboarding-flow`     | Button                |
| `step-form`           | Button、Input、Switch |
| `status-timeline`     | Button                |
| `summary-dashboard`   | Button                |
| `appointment-booking` | Button                |
| `people-manager`      | Button                |

组件自身的工具、主题和 headless 依赖由 manifest 递归解析，不引入整套应用、零售或 Agent 组件。Wevu 消费者通过 `weapp.styles` 全局加载安装样式；Block 不在组件局部 WXSS 中导入 H5 或全局 CSS。

应用维护记录、受控选中值、校验结果、权限和 pending 状态，执行导航及外部操作。收到事件后，应用需重新读取当前数据，尤其是在异步校验后；拒绝时保留受控值与错误，接受后以不可变替换更新。事件不表示服务成功。Block 会重新查找当前项，阻止不存在、禁用、忙碌、不支持或无变化的修改，但应用仍须独立鉴权。

所有单元接受可选 `title`。Wevu 集合在绑定前默认为空，调用方仍须传入必填集合，ID 必须稳定且唯一。文本会换行，不截断，也无需悬停查看详情。Block 不请求网络、不持久化数据或编造指标。

## settings-panel

`SettingEntry` 使用判别联合：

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

| 属性/事件                 | 契约                                   |
| ------------------------- | -------------------------------------- |
| `entries: SettingEntry[]` | 必填；包含受控值与可选项               |
| `loading`、`disabled`     | 可选，默认 `false`；禁止修改但保留记录 |
| `error`                   | 可选应用级错误；每行 `error` 独立保留  |
| `change(SettingChange)`   | 请求修改值，不表示偏好已保存           |

只读项没有编辑控件。pending/disabled 项及禁用选项不能触发修改，选择当前值是 no-op。应用可复用纯函数 `canChangeSetting(entry, value, blocked?)`。

```vue
<script setup lang="ts">
import type { SettingChange, SettingEntry } from './components/blocks/settings-panel-actions'
import { shallowRef } from 'vue'
import { canChangeSetting } from './components/blocks/settings-panel-actions'
import SettingsPanel from './components/blocks/settings-panel.vue'

const entries = shallowRef<SettingEntry[]>([
  { id: 'alerts', kind: 'boolean', label: '本地提醒', value: false },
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

Wevu 调用方使用 `wevu` 而不是 `vue`；事件同样只携带一个对象。

### 微信小程序 React {#settings-panel-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/settings-panel utils/react-page
```

按[显示设置接入说明](/guide/installation#weapp-react-preferences)启用动态渲染、安装依赖并加载全局样式。这个 Block 只提供可编辑源码，不从 `@varo-ui/react` 导入。命令已包含 `VSwitch` 和 [VSelector](/components/selector)。直接放在页面根部时，默认[模板深度 4](/guide/installation#weapp-react-depth)（含原始文本 `#text`）即可，无需宿主插件。

从 `src/components/blocks/settings-panel.tsx` 具名导入 `SettingsPanel` 和类型 `SettingsPanelProps`。必传 `entries: readonly SettingEntry[]`，可选 `title`、`loading`、`disabled`、`error` 和 `onChange?: (change: SettingChange) => void`。上面的数据类型和 `canChangeSetting` 来自同目录与 Wevu 共用的 `settings-panel-actions.ts`。

- 每行的 `id` 必须稳定、唯一且非空白，`label` 不能是空白。`boolean` 行用开关，`choice` 行用单选 `VSelector`，`readonly` 行只显示文本。多选设置应在面板外单独使用 `VSelector`。
- `loading`、`disabled` 或未传 `onChange` 会锁定整个面板。行的 `pending`、`disabled` 只锁定该行。加载、面板错误和行错误都保留已有内容，`error` 本身不禁止修改。
- 变更只请求 `{ id, value }`，不会自行改值或保存。替换行或选项、更改选中值或锁定后，即使恢复原状也不会补发旧点击。

保存为 `src/pages/settings-panel/view.tsx`，按[页面入口](/guide/installation#weapp-react-page)在同目录 `index.ts` 注册 `Page(createReactPage(SettingsPanelDemo))`。示例按 ID 找到最新记录，校验通过后只替换对应的行。

```tsx
import type { SettingChange, SettingEntry } from '../../components/blocks/settings-panel-actions'
import { useState } from 'react'
import { SettingsPanel } from '../../components/blocks/settings-panel'
import { canChangeSetting } from '../../components/blocks/settings-panel-actions'

const initial: SettingEntry[] = [
  { id: 'scope', kind: 'readonly', label: '生效范围', value: '当前页面' },
  { id: 'pending', kind: 'boolean', label: '只看未备齐', value: false },
  {
    id: 'limit',
    kind: 'choice',
    label: '物品列表',
    value: 'page',
    options: [{ value: 'page', label: '前 4 件' }, { value: 'all', label: '全部' }],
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

  return <SettingsPanel title="显示设置" entries={entries} onChange={accept} />
}
```

异步处理时，应用应在收到请求和等待结束后都按 ID 重新核对权限、记录版本和 `canChangeSetting(entry, value, loading || disabled)`，拒绝时保留原值。需要先编辑草稿再应用时，参见[本地清单示例](/guide/installation#weapp-react-preferences)。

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

必填：`steps: OnboardingStep[]`、从零开始的 `position: number`。可选：`busy`、`disabled`（均默认 `false`）、`error`、`title`。H5 和 Wevu 事件：`intent(OnboardingIntent)`。

第一步不能后退；最后一步之前提供 next，最后一步提供 finish，两者均要求当前步骤 `canContinue === true`，字符串不算授权。越界位置显示空态。close 在 busy/disabled 和空态中仍可使用；无当前步骤时 `stepId` 为 `''`。应用决定是否隐藏组件、切换步骤或记录完成，组件不自行推进。`canNavigateOnboarding` 提供相同的校验规则。

### 微信小程序 React {#onboarding-flow-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/onboarding-flow utils/react-page
```

按[向导接入说明](/guide/installation#weapp-react-wizard)启用动态渲染、安装依赖并加载全局样式。这个 Block 只提供可编辑源码，不从 `@varo-ui/react` 导入。命令已包含 [VWizard](/components/wizard)。直接放在页面根部时，默认[模板深度 4](/guide/installation#weapp-react-depth)（含原始文本 `#text`）即可，无需宿主插件。

从 `src/components/blocks/onboarding-flow` 具名导入 `OnboardingFlow` 和类型 `OnboardingFlowProps`。属性同上，可另传 `finishText`、`closeText`，用 `onIntent?: (intent: OnboardingIntent) => void` 代替 SFC 事件。步骤和请求类型、`canNavigateOnboarding` 来自与 Wevu 共用的 `onboarding-flow-actions.ts`。`error` 只显示反馈，不限制导航。需要阻止当前步前进或完成时，将该步的 `canContinue` 设为 `false`。

保存为 `src/pages/onboarding-flow/view.tsx`，按[页面入口](/guide/installation#weapp-react-page)在同目录 `index.ts` 注册 `Page(createReactPage(OnboardingFlowDemo))`。前后切换两页说明，点「知道了」或「跳过」退出。是否完成只显示在当前页面，不写入存储。

```tsx
import type { OnboardingIntent, OnboardingStep } from '../../components/blocks/onboarding-flow-actions'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { OnboardingFlow } from '../../components/blocks/onboarding-flow'
import { canNavigateOnboarding } from '../../components/blocks/onboarding-flow-actions'

const steps: OnboardingStep[] = [
  { id: 'edit', title: '填写行程', description: '输入目的地和天数。', canContinue: true },
  { id: 'apply', title: '核对清单', description: '应用后仍需单独保存清单。', canContinue: true },
]

export function OnboardingFlowDemo() {
  const [position, setPosition] = useState(0)
  const [result, setResult] = useState('')

  function decide({ action, position: from, stepId }: OnboardingIntent) {
    if (from !== position || stepId !== (steps[position]?.id ?? '')) { return }
    if (!canNavigateOnboarding(steps, position, action)) { return }
    if (action === 'finish' || action === 'close') {
      setResult(action === 'finish' ? '已读完说明' : '已跳过说明')
      return
    }
    setPosition(position + (action === 'next' ? 1 : -1))
  }

  if (result) { return <Text>{result}</Text> }
  return (
    <OnboardingFlow
      title="使用说明"
      steps={steps}
      position={position}
      onIntent={decide}
      finishText="知道了"
      closeText="跳过"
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

必填：`steps`、从零开始的 `position`、`values`。字段 ID 需跨步骤唯一，以便往返时保留值。可选：`errors: Record<string, string>`（默认 `{}`）、提交错误 `error`、`busy`、`disabled`、`title`。H5 和 Wevu 事件：`intent(StepFormIntent)`。

文本事件携带字符串，布尔字段携带布尔值，choice 必须匹配启用选项；只能修改当前步骤内字段。previous/next 不越界，只有最后一步可 submit。步骤的 `disabled` 阻止编辑与前进，但允许返回上一步；全局 busy/disabled 禁止全部表单操作。注入校验错误不清空字段，也不乐观推进。导航事件附带值快照，应用需确认其仍属于当前数据版本。纯函数：`canChangeStepField`、`canNavigateStepForm`。

应用处理流程：

1. 接受 change 时更新受控值映射。
2. next/submit 时设置 busy，等待真正的校验回调；拒绝则注入字段/提交错误。
3. await 后重新确认步骤和数据版本，`finally` 清理 busy。
4. 校验通过后才更新 position。通过应用服务或本地数据所有者执行提交，不把收到事件当成成功。

H5 和 Wevu 版本组合宿主表单、VInput 和 VSwitch，不使用 VForm 校验 provider。H5 使用语义 `<form>` 并阻止浏览器默认提交；Wevu 使用宿主 `<form>` 和 VButton submit。

Wevu 分步表单的校验与本地提交回归见[原生 E2E](https://github.com/daguanren21/Varo/blob/main/apps/e2e/tests/weapp-native/application-blocks.e2e.ts)；宿主要求见[证据边界](/guide/installation#确定性-e2e-与证据边界)。

### 微信小程序 React {#step-form-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/step-form utils/react-page
```

按[向导接入说明](/guide/installation#weapp-react-wizard)启用动态渲染、安装依赖并加载全局样式。这个 Block 只提供可编辑源码，不从 `@varo-ui/react` 导入。命令已包含 [VWizard](/components/wizard)、`VInput`、`VSwitch` 和用于 `choice` 的单选 [VSelector](/components/selector)。示例直接放在页面根部，普通输入使用默认[模板深度 4](/guide/installation#weapp-react-depth)（含原始文本 `#text`），无需宿主插件。给文本字段设置 `maxLength` 时需注册 [varoReactHosts()](/guide/installation#weapp-react-hosts)。

从 `src/components/blocks/step-form` 具名导入 `StepForm` 和类型 `StepFormProps`。属性同上，可另传 `submitText`，用 `onIntent?: (intent: StepFormIntent) => void` 代替 SFC 事件。数据类型与两个校验函数来自与 Wevu 共用的 `step-form-actions.ts`。

- `change` 只请求修改一个字段。`previous`、`next`、`submit` 都携带当前步骤 ID、位置及**所有步骤**的受控值快照。React 不使用 DOM 或 Wevu 的 `<form>` 提交；`submit` 只是应用收到的请求。
- `errors` 按字段 ID 显示，`error` 显示表单级反馈。两者不自动锁定操作；校验不通过时由应用保留 `position` 和已有输入。
- 更新任一步骤的字段、选项或受控值后，之前的导航点击失效。编辑同一文本字段不会因值变化重新挂载输入框。提交前，应用仍须重新检查全部字段和权限。

保存为 `src/pages/step-form/view.tsx`，按[页面入口](/guide/installation#weapp-react-page)在同目录 `index.ts` 注册 `Page(createReactPage(StepFormDemo))`。先留空目的地并点「下一步」查看错误。填好后选择出行方式、切换筛选，再返回检查草稿。点「查看结果」仅显示本次选择。

```tsx
import type { StepFormIntent, StepFormStep, StepFormValues } from '../../components/blocks/step-form-actions'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'
import { StepForm } from '../../components/blocks/step-form'
import { canChangeStepField, canNavigateStepForm } from '../../components/blocks/step-form-actions'

const steps: StepFormStep[] = [
  { id: 'trip', title: '行程', fields: [{ id: 'destination', kind: 'text', label: '目的地' }] },
  {
    id: 'options',
    title: '清单选项',
    fields: [
      {
        id: 'mode',
        kind: 'choice',
        label: '出行方式',
        options: [{ value: '高铁', label: '高铁' }, { value: '飞机', label: '飞机' }],
      },
      { id: 'unpacked', kind: 'boolean', label: '只看未备齐' },
    ],
  },
]

export function StepFormDemo() {
  const [position, setPosition] = useState(0)
  const [values, setValues] = useState<StepFormValues>({ destination: '', mode: '高铁', unpacked: false })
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
      setErrors({ destination: '请输入目的地' })
      return
    }
    if (intent.action === 'next') { setPosition(position + 1) }
    else { setResult(`${destination.trim()} · ${mode} · ${unpacked ? '只看未备齐' : '全部物品'}`) }
  }

  if (result) { return <Text>{result}</Text> }
  return (
    <StepForm
      title="清单设置"
      steps={steps}
      position={position}
      values={values}
      errors={errors}
      submitText="查看结果"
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

必填：`entries`。可选：`loading`、`disabled`、`error`、`title`。H5 和 Wevu 事件：`intent(TimelineIntent)`。

组件按传入顺序显示记录，时间和状态文案由应用提供，不排序、测量、推算进度或生成时间。`loading` 和 `error` 保留已有内容。重试要求 `status === 'error'` 且 `canRetry === true`，详情独立要求 `canDetail === true`。单项 `busy`、`disabled` 或全局 `loading`、`disabled` 阻止这两项操作。`error` 本身不锁定操作。

### 微信小程序 React

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/status-timeline utils/react-page
```

按[微信 React 接入说明](/guide/installation#weapp-react)启用动态渲染，安装 CLI 列出的依赖。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`。这个 Block 只提供可编辑源码，不从 `@varo-ui/react` 导入，也不要叠加包样式。它组合了随命令安装的 [VTimeline](/components/timeline) 和 `VButton`。在页面根部使用时，默认[模板深度 4](/guide/installation#weapp-react-depth)（含原始文本 `#text`）即可，无需宿主插件。

从 `src/components/blocks/status-timeline` 具名导入 `StatusTimeline` 和 `StatusTimelineProps`。传入 `entries: readonly TimelineEntry[]`，可选属性同上，事件改为 `onIntent?: (intent: TimelineIntent) => void`。`TimelineEntry`、`TimelineIntent` 和 `canRequestTimeline` 来自同目录的 `status-timeline-actions.ts`，与 Wevu 共用。

保存为 `src/pages/history/view.tsx`，按[页面入口](/guide/installation#weapp-react-page)在同目录 `index.ts` 注册 `Page(createReactPage(StatusTimelineDemo))`。点详情切换单价说明，点重试用本地价格重新计算小计。计算完成后撤销重试权限，详情仍可查看。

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
    title: '商品小计',
    detail: '上次计算未完成',
    timeLabel: '本次试算',
    status: 'error',
    statusLabel: '待重试',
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
    setEntry({ ...entry, status: 'complete', statusLabel: '已计算', detail: `小计 ${total} 元`, canRetry: false })
  }

  return (
    <StatusTimeline
      entries={[entry]}
      onIntent={decide}
      title={expanded ? `单价（元）：${prices.join('、')}` : '试算过程'}
    />
  )
}
```

详情和重试各自触发一次请求，不冒泡到父级。更换记录、撤销授权或锁定后，旧点击不会在恢复可用时补发。应用收到请求时及异步操作结束后都应按 ID 找到当前记录，用 `canRequestTimeline(entry, action, loading || disabled)` 重新核对权限。Block 不会自动请求数据、重试或打开详情。在[本地示例](/guide/installation#weapp-react-outcomes)中，从[试算结果](/components/result)点「查看试算过程」。

## summary-dashboard

```ts
interface SummaryMetric { id: string, label: string, value: string, context: string }
interface SummaryRow { id: string, title: string, detail: string }
interface SummaryPeriod { id: string, label: string, disabled?: boolean }
type SummaryIntent = { action: 'period', id: string } | { action: 'retry' }
```

必填：`metrics`、`summaries`、`periods`、`period: string`。可选：`loading`、`disabled`、`error`、`canRetry`、`title`；布尔值均默认 false。H5 和 Wevu 事件：`intent(SummaryIntent)`。

应用传入格式化的指标字符串及其上下文；Block 不提供图表、聚合计算或趋势推算。受控 period 可表示应用定义的时间范围或筛选条件，当前值和禁用项不可选择。retry 要求非空错误和显式 canRetry，loading/disabled 时不可用。加载或错误时保留行与指标。`canSelectSummaryPeriod` 提供选择检查。Wevu 指标纵向排列，H5 在宽视口可使用两列，React 按可用宽度换行。

### 微信小程序 React {#summary-dashboard-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/summary-dashboard utils/react-page
```

按[微信 React 接入说明](/guide/installation#weapp-react)启用动态渲染，安装 CLI 列出的依赖。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。这个 Block 只提供可编辑源码，已包含 `VButton` 和 [VStatistic](/components/statistic)。直接放在页面根部时，默认[模板深度 4](/guide/installation#weapp-react-depth)（含原始文本 `#text`）即可，无需宿主插件。

从 `src/components/blocks/summary-dashboard` 具名导入 `SummaryDashboard` 和类型 `SummaryDashboardProps`，用 `onIntent?: (intent: SummaryIntent) => void` 接收请求。上面的数据类型和选择检查来自同目录的 `summary-dashboard-actions.ts`。默认标题是「数据概览」，空态显示「暂无汇总数据」。当前筛选按钮禁用，加载时仍显示已有指标和明细。

保存为 `src/pages/summary-dashboard/view.tsx`，按[页面入口](/guide/installation#weapp-react-page)在同目录 `index.ts` 注册 `Page(createReactPage(SummaryDashboardDemo))`。从「全部」切到「待付款」，订单数和明细一起更新。

```tsx
import type { SummaryIntent } from '../../components/blocks/summary-dashboard-actions'
import { useState } from 'react'
import { SummaryDashboard } from '../../components/blocks/summary-dashboard'
import { canSelectSummaryPeriod } from '../../components/blocks/summary-dashboard-actions'

const periods = [{ id: 'all', label: '全部' }, { id: 'pending', label: '待付款' }]
const orders = [
  { id: 'a', title: '随行杯', detail: '待付款', pending: true },
  { id: 'b', title: '折叠伞', detail: '已完成', pending: false },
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
      title="订单概览"
      periods={periods}
      period={period}
      summaries={rows}
      onIntent={select}
      metrics={[{ id: 'count', label: '订单数', value: String(rows.length), context: '当前筛选' }]}
    />
  )
}
```

应用负责筛选、计算和格式化，Block 按传入顺序展示。刷新时设置 `loading` 或 `disabled` 锁定筛选和重试；`error` 本身不锁定筛选。重试只发出 `{ action: 'retry' }`，应用需重新核对错误和 `canRetry` 后再执行。切换筛选、撤销重试权限或解除锁定后，旧点击不会补发。与条形图组合的用法见[本地订单统计示例](/guide/installation#weapp-react-statistics)。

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

必填：`dates: BookingDate[]`、`slots: BookingSlot[]`、受控的 `dateId: string`、`slotId: string`、`statusLabel: string`、`canSubmit: boolean`。未选中使用 `''`。可选：`canCancel`、`loading`、`busy`、`disabled`（布尔值默认 `false`）、`error`、`title`（字符串）。H5 和 Wevu 事件：`intent(BookingIntent)`。

- `date` 和 `slot` 只请求变更。切换日期时应用应清空 `slotId`，即使两天有同名时段。只展示所选日期的时段，重复选择不发事件。
- `loading`、`busy` 或 `disabled` 锁定选择与提交，`error` 本身不锁定。`canSelectBookingSlot(dates, slots, dateId, slotId, blocked)` 要求未锁定、日期存在且启用、时段同时匹配两个 ID、`available` 为真且不忙。`submit` 还要求 `canSubmit` 为真。
- `cancel` 仅在 `canCancel` 为真时可用，即使其他操作已锁定。取消预约与关闭编辑界面、放弃草稿是不同操作。应用负责鉴权和确认；提交前重新查询权威数据，冲突时通过 `error` 告知用户，成功后才更新可用性和 `statusLabel`。

### 微信小程序 React {#appointment-booking-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/appointment-booking utils/react-page
```

按[预约接入说明](/guide/installation#weapp-react-appointments)启用动态渲染、安装依赖并加载全局样式。这个 Block 只提供可编辑源码，不从 `@varo-ui/react` 导入。命令已包含 [VTimeSelect](/components/time-select) 和 `VButton`。直接放在页面根部时，默认[模板深度 4](/guide/installation#weapp-react-depth)（含原始文本 `#text`）即可，无需宿主插件。

从 `src/components/blocks/appointment-booking.tsx` 具名导入 `AppointmentBooking` 和类型 `AppointmentBookingProps`。除上述属性外，可用 `submitText`、`cancelText` 设置按钮文字，通过 `onIntent?: (intent: BookingIntent) => void` 接收请求。数据类型和 `canSelectBookingSlot` 来自同目录与 Wevu 共用的 `appointment-booking-actions.ts`。

保存为 `src/pages/appointment-booking/view.tsx`，按[页面入口](/guide/installation#weapp-react-page)在同目录 `index.ts` 注册 `Page(createReactPage(AppointmentBookingDemo))`。示例把草稿和已确认的预约分开保存，改选日期不会改动原预约。只有应用接受新的 `submit` 才替换预约。

```tsx
import type { BookingDate, BookingIntent, BookingSlot } from '../../components/blocks/appointment-booking-actions'
import { useState } from 'react'
import { AppointmentBooking } from '../../components/blocks/appointment-booking'
import { canSelectBookingSlot } from '../../components/blocks/appointment-booking-actions'

const dates: BookingDate[] = [{ id: 'sat', label: '周六' }, { id: 'sun', label: '周日' }]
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
      title="预约取件"
      dates={dates}
      slots={slots}
      dateId={dateId}
      slotId={slotId}
      statusLabel={!booking ? '请选择时段' : unchanged ? '已在本地预约' : '改约前保留原预约'}
      canSubmit={canSubmit}
      canCancel={!!booking}
      onIntent={decide}
      submitText={booking ? '确认改约' : '确认预约'}
      cancelText="取消预约"
    />
  )
}
```

日期和时段需遵守[时段选择的数据约束](/components/time-select)。刷新数据不会自动提交或修正选择；已选时段变为不可用时仍有选中提示，但不能提交。更换日期、替换目标或撤销权限后，旧点击不会补发。应用在收到请求和异步操作结束后都应重新核对当前选择、可用性和权限。带抽屉的[取件演练](/guide/installation#weapp-react-appointments)只操作本地数据。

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

必填：`people`、`filters`、受控 `filter`、`detailId`（`''` 表示关闭详情）。可选：`hasMore`、`loading`、`disabled`、`error`、`title`。H5 和 Wevu 事件：`intent(PeopleIntent)`。

应用应按页传入数据；示例每页两条，移动布局建议每页不超过 20 条。组件显示全部传入记录，不截断。hasMore 控制 more 请求，应用负责分页、筛选和获取数据；这里不提供虚拟化。详情仅显示当前存在且 canDetail 为真的记录，pending 或记录消失时仍可关闭。

应用提供允许的角色、状态选项及审批、删除权限。Block 不根据角色名推断权限或可审批状态；相同 role/status 值及不存在、disabled、busy 的记录均不能修改。`canRequestPerson` 提供相同检查。接受审批后应撤销 canApprove，防止重复审批。应用负责删除确认：示例确认后重新检查记录，再从本地列表删除。筛选变化时，清除已不属于当前页的详情和待确认操作。

### 微信小程序 React {#people-manager-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/people-manager utils/react-page
```

按[协作者接入说明](/guide/installation#weapp-react-people)启用动态渲染、安装依赖并加载全局样式。此 Block 只提供可编辑源码，不从 `@varo-ui/react` 导入。命令已包含 [VContactCard](/components/contact-card)、[VSelector](/components/selector) 和 `VButton`。直接放在页面根部时，默认[模板深度 4](/guide/installation#weapp-react-depth)（含原始文本 `#text`）即可，无需宿主插件。

从 `src/components/blocks/people-manager.tsx` 具名导入 `PeopleManager` 和类型 `PeopleManagerProps`。属性同上，集合为 `people: readonly ManagedPerson[]` 和 `filters: readonly PeopleFilter[]`，请求通过 `onIntent?: (intent: PeopleIntent) => void` 传递。数据类型和 `canRequestPerson` 来自与 Wevu 共用的 `people-manager-actions.ts`。

- 应用先筛选、分页，只传当前可见且获准展示的记录和字段。不要把未授权数据传给组件再靠隐藏详情保护；无权查看的 `detail` 传 `''`。`filter` 只标记选中项，`more` 只请求追加数据。
- 仅当 `detailId` 对应当前记录且 `canDetail === true` 时显示详情。已打开的详情即使记录消失、权限撤销或操作锁定，仍可请求 `close`。`loading`、`disabled` 锁定其他操作，`busy`、行级 `disabled` 只锁定该行。`error` 仅作反馈。
- `role`、`status` 只能改为对应选项中启用且不同的值。不给修改权限时传空选项数组。`approve`、`remove` 分别要求 `canApprove === true`、`canRemove === true`，字符串不算授权。`canRequestPerson` 不代替应用鉴权；收到请求、确认移除及异步等待结束后，都要按 ID 复核可见性、记录版本和权限。

将示例保存为 `src/pages/people-manager/view.tsx`，按[页面入口](/guide/installation#weapp-react-page)在同目录 `index.ts` 注册 `Page(createReactPage(PeopleManagerDemo))`。此页只有一个筛选项、一页数据。展开小林，切换角色，再尝试取消或确认移除。所有修改仅保存在本页内存中。

```tsx
import type { ManagedPerson, PeopleFilter, PeopleIntent } from '../../components/blocks/people-manager-actions'
import { useState } from 'react'
import { PeopleManager } from '../../components/blocks/people-manager'
import { canRequestPerson } from '../../components/blocks/people-manager-actions'
import { VButton } from '../../components/ui/button'

const filters: PeopleFilter[] = [{ id: 'all', label: '全部' }]
const initial: ManagedPerson[] = [{
  id: 'lin',
  name: '小林',
  detail: '资料夹协作者',
  role: 'view',
  roleLabel: '仅查看',
  status: 'active',
  statusLabel: '协作中',
  roleChoices: [{ value: 'view', label: '仅查看' }, { value: 'edit', label: '可整理' }],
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
        title="协作者"
        people={state.people}
        filters={filters}
        filter="all"
        detailId={state.detailId}
        disabled={state.removing}
        onIntent={decide}
      />
      {state.removing && (
        <>
          <VButton onClick={() => finish(false)}>取消</VButton>
          <VButton tone="danger" onClick={() => finish(true)}>确认移除</VButton>
        </>
      )}
    </>
  )
}
```

## 完整本地演示与 E2E

- H5：`/?demo=application-blocks`，由 `ApplicationBlocksDemo.vue` 和 `useApplicationBlocksDemo.ts` 组成。
- 原生：`/blocks-lab/application/index`，由原生页面与 `use-application-demo.ts` 组成。
- 场景：[H5](https://github.com/daguanren21/Varo/blob/main/apps/e2e/tests/h5/application-blocks.e2e.ts)、[原生](https://github.com/daguanren21/Varo/blob/main/apps/e2e/tests/weapp-native/application-blocks.e2e.ts)。

两端均有各区块入口，以及标明为注入状态的 disabled/pending/empty 控件。切换区块保留本地状态，重载则重置。多步表单等待本地校验，拒绝保留姓名和重复姓名，保留往返输入，同意后插入内存记录。时间线 retry 校验姓名后导入另一条记录，摘要统计这些记录和人员列表。预约使用独立本地账本演示冲突，再接受或取消另一个时段。人员管理提供分页、筛选、获准的修改与审批，以及可取消的删除确认。这些演示不模拟网络、邮件、认证、支付或预约服务成功。

两端对应场景覆盖受控设置拒绝、引导边界与退出、表单无效/返回/成功路径、时间线重试、真实衍生摘要与筛选/错误、预约冲突/接受/取消、人员授权/分页/编辑/审批/删除，以及空态/pending/disabled 下的证据保留。测试通过实际控件操作并读取可观察状态，不使用 setData、页面方法代替操作、实现文本断言或虚构几何。
