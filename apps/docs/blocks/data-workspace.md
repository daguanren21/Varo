# 移动数据工作区

四个 Registry Block 均可独立安装，支持稳定的 `h5`（Vue）、`weapp`（Wevu）和实验性的 `weapp-react`（微信小程序）。它们面向有限数据量的移动场景，不保证与桌面功能完全等价。源码维护在 `registry/blocks/{metrics-chart,schedule-calendar,task-board,data-grid}`，安装目录由生成器生成。

| Block               | 移动能力                                               | 明确限制                         |
| ------------------- | ------------------------------------------------------ | -------------------------------- |
| `metrics-chart`     | 带正负号的条形比较、精确数值/单位文本、受控分类详情    | 0–12 个分类，仅有限数值          |
| `schedule-calendar` | ISO 日期选择、有界日/滚动七日列表、注入事件/时段可用性 | 1970–2100 年，最多注入 50 个事件 |
| `task-board`        | 纵向列、详情、明确移动与批准按钮                       | 1–6 列，0–50 张卡片              |
| `data-grid`         | Base、Columns、Editing、Expansion、Filtering、Grouping | 1–8 列，每页 1–50 条，默认 20    |

这些 Block 不包含 canvas、任意图表类型、时区转换、重复日程、日历服务、拖放或虚拟滚动，也不保证设备性能。分页不提供虚拟化。

微信小程序 React 示例：[指标图表](#metrics-chart-react)、[日程](#schedule-calendar-react)、[任务看板](#task-board-react)、[数据表格](#data-grid-react)。

## 安装与 ownership

H5 和 Wevu 可独立安装 `blocks/metrics-chart`、`blocks/schedule-calendar`、`blocks/task-board` 或 `blocks/data-grid`。渲染器位于 `src/components/blocks/<name>.vue`，可移植类型/纯 helper 位于 `src/components/blocks/<name>-actions.ts`。

四个 Block 都依赖 `components/button`；日程还依赖已准入的 `utils/date-utils`，表格还依赖 `components/input`。日/周列表复用 Varo 按钮和平台中立日期 helper，不增加日期控件运行时，也不向 native 引入 H5 日历渲染器或修改共享基础组件。

Block 通过单个类型化 `intent` 对象请求操作。应用维护选中 ID、视图日期、记录、草稿、筛选/分组结果、权限及业务提交，提交前须重查状态与授权。事件不表示已完成、持久化或服务成功。

通用 props：`title?`、`loading?`、`busy?`、`disabled?`、`error?`；布尔值默认 false，error 默认空字符串。loading/busy/disabled 禁止新操作但保留内容。error 只显示反馈，仍可纠错；需锁定时由应用设置 busy/disabled。结构配置无效时显示原因并停止交互式数据展示，不裁剪、截断或自动重试。

Wevu 集合（含 TS 必填集合）用 `Array`/`[]` host metadata 在父绑定前初始化。表格可选 draft 使用 null metadata；缺省或 null 表示无编辑器，不创建内部草稿。单对象事件无需跨目标多参数适配。

## Metrics chart {#metrics-chart}

`metrics-chart-actions.ts` 导出 `MetricsChartProps`、`MetricCategory`、`MetricsChartIntent`。

| Prop         | 形状 / 默认值                                 |
| ------------ | --------------------------------------------- |
| `items`      | 必填 `MetricCategory[]`；Wevu 预绑定默认 `[]` |
| `unit`       | 必填非空白文本，每个数值均显示单位            |
| `selectedId` | 受控分类 ID，默认 `''`                        |
| `title`      | H5 和 Wevu 默认 `Metrics comparison`          |

分类形状：`{ id: string, label: string, value: number, detail?: string, disabled?: boolean }`。ID 非空且唯一，label 非空白，value 必须有限。空集合有效。零值条宽为零，但数值 `0` 和单位始终可读；负数保留符号。H5 和 Wevu 的空态显示 `No chart data`，负数标注 `Negative`。条宽按最大绝对值比较**绝对大小**，不是堆叠图，也不是以零居中的坐标轴。长标签完整换行，信息不只依赖颜色或几何形状。

`{ action: 'select', id }` 请求分类详情。缺失、禁用、已选中或全局锁定时不发出意图。外部替换不改写 `selectedId`；选中分类已删除时不显示旧详情，由应用替换选择。超过 12 类、缺少单位、重复 ID 或非有限数值拒绝整组配置。

```vue
<MetricsChart
  :items="metrics"
  unit="planned hours"
  :selected-id="selectedMetric"
  :busy="selectionPending"
  @intent="onMetricIntent"
/>
```

### 微信小程序 React {#metrics-chart-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/metrics-chart utils/react-page
```

按[微信 React 接入说明](/guide/installation#weapp-react)启用动态渲染，安装 CLI 列出的依赖。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。这个 Block 只提供可编辑源码，已包含选择操作所用的 `VButton`。直接放在页面根部时，默认[模板深度 4](/guide/installation#weapp-react-depth)（含原始文本 `#text`）即可，无需宿主插件。

从 `src/components/blocks/metrics-chart` 具名导入 `MetricsChart`。除 `MetricsChartProps` 外，还可传入 `onIntent?: (intent: MetricsChartIntent) => void`。Block 复用同目录 `metrics-chart-actions.ts` 的 `chartConfigurationError` 校验数据，用 `chartRows` 生成条宽、数值文本和选择状态。

默认标题是「指标对比」，空态显示「暂无图表数据」。图表提示「条长按数值的绝对值比较」，并标注「负值」「零值」「正值」。按钮显示「查看」或「已选」及对应分类和数值，选中项就地显示详情。

保存为 `src/pages/metrics-chart/view.tsx`，按[页面入口](/guide/installation#weapp-react-page)在同目录 `index.ts` 注册 `Page(createReactPage(MetricsChartDemo))`。点「查看」切换订单详情。

```tsx
import type { MetricsChartIntent, MetricsChartProps } from '../../components/blocks/metrics-chart-actions'
import { useState } from 'react'
import { MetricsChart } from '../../components/blocks/metrics-chart'

const chart: MetricsChartProps = {
  title: '每单件数',
  unit: '件',
  items: [
    { id: 'a', label: '订单 A', value: 2, detail: '随行杯、折叠伞' },
    { id: 'b', label: '订单 B', value: 1, detail: '背包' },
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

应用接受请求后才更新 `selectedId`。异步操作完成后需按 ID 重新核对当前记录和权限。刷新数据、切换选中项、禁用条目或解除锁定后，旧点击不会补发。与摘要看板组合的用法见[本地订单统计示例](/guide/installation#weapp-react-statistics)。

## Schedule calendar {#schedule-calendar}

`schedule-calendar-actions.ts` 导出 `ScheduleCalendarProps`、`ScheduleEvent`、`ScheduleIntent`。

| Prop                 | 契约                                             |
| -------------------- | ------------------------------------------------ |
| `minDate`、`maxDate` | 必填，有序、包含端点的严格 `YYYY-MM-DD` 日期边界 |
| `viewDate`           | 必填，当前可见列表起点，必须在边界内             |
| `selectedDate`       | 必填严格日历日期，与视图日期独立                 |
| `mode`               | 必填 `'day'` 或 `'week'`                         |
| `events`             | 必填 `ScheduleEvent[]`，最多 50 条               |
| `disabledDates`      | 日期字符串数组，默认 `[]`                        |
| `selectedEventId`    | 受控时段 ID，默认 `''`                           |
| `title`              | H5 和 Wevu 默认 `Schedule`                       |

事件形状：`{ id, date, label, available, detail?, disabled?, busy? }`。ID 唯一、日期有效、label 非空白。`available` 由应用注入，不通过时钟猜测。当前日期窗口之外的事件不显示，这是明确的日期筛选，不是数量截断。`week` 从 `viewDate` 开始展示连续最多七天，末端止于 `maxDate`，不暗示周一对齐。前后导航分别移动一天或七天，并停在包含端点的边界。禁用日期仍可浏览，不能选择；不可用、禁用或 busy 的事件不能选择。

意图：

- `{ action: 'view', date, mode }`：导航或模式请求，不修改选中日期。
- `{ action: 'date', date }`：选择当前窗口内可用且不同的日期。
- `{ action: 'choose', id, date }`：选择当前窗口内可用且不同的事件。

接受 choose 后是否同步选中日期由应用决定（demo 会同步）。替换 events、disabledDates 或 bounds **不会静默重置选择**。已选日期变为不可用或超出新边界时，继续显示日期与说明，由应用显式替换。`viewDate` 本身必须在边界内；非法视图配置明确拒绝。Block 不解释时间戳、时区，也不执行外部日历预约。

### 微信小程序 React {#schedule-calendar-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/schedule-calendar utils/react-page
```

按[微信 React 接入说明](/guide/installation#weapp-react)启用动态渲染，安装 CLI 列出的依赖。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。日程只提供可编辑源码，已包含 `VButton` 和 `utils/date-utils`。直接放在页面根部时，默认[模板深度 4](/guide/installation#weapp-react-depth)（含原始文本 `#text`）即可，无需宿主插件。

从 `src/components/blocks/schedule-calendar.tsx` 具名导入 `ScheduleCalendar`。它接受 `ScheduleCalendarProps & { onIntent?: (intent: ScheduleIntent) => void }`。从同目录的 `schedule-calendar-actions.ts` 导入 `ScheduleCalendarProps`、`ScheduleEvent`、`ScheduleIntent` 和日期与校验函数。视图、选中日期和时段均由应用控制；不更新 props 就不会改变选择。

`loading`、`busy` 或 `disabled` 会锁定操作，单独的 `error` 只显示提示。配置无效时显示原因，不提供交互。只有当前窗口内、日期可选、`available === true` 且未禁用、未处于 `busy` 的时段才能选，重复选择不发出请求。

按顺序将以下两段保存为 `src/pages/schedule/view.tsx` 和同目录的 `index.ts`。保留 `index.json`（可为 `{}`），在应用的 `pages` 中加入 `pages/schedule/index`。

```tsx
import type { ScheduleCalendarProps, ScheduleIntent } from '../../components/blocks/schedule-calendar-actions'
import { useState } from 'react'
import { ScheduleCalendar } from '../../components/blocks/schedule-calendar'
import { canChooseEvent, canSelectDate, scheduleConfigurationError, scheduleDates } from '../../components/blocks/schedule-calendar-actions'

const initial: ScheduleCalendarProps = {
  title: '出发班次',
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

试选 1 月 30 日的 `08:00`，切换日/周视图或翻页（`view`）不会改动选择。选另一天（`date`）时，本例主动清空时段；翻到下一周选 `14:00`（`choose`）则同时选中 2 月 6 日。示例只更新本地状态。若有异步操作，提交前还需按 ID 和日期重新核对最新记录和业务权限。将班次填入行程草稿的用法见[按班次选](/guide/installation#weapp-react-schedule)。

## Task board {#task-board}

`task-board-actions.ts` 导出 `TaskBoardProps`、`BoardColumn`、`BoardCard`、`BoardIntent`。

- `columns`：必填 `BoardColumn[]`，1–6 列。每列为 `{ id, label, disabled? }`。
- `cards`：必填 `BoardCard[]`，0–50 张。每张为 `{ id, title, columnId, allowedDestinationIds, detail?, canApprove?, disabled?, busy? }`。
- `selectedId`：受控详情 ID，默认 `''`。只显示当前 `cards` 中与它匹配的卡片详情。
- `title`：H5 和 Wevu 默认 `Task board`。

列 ID 和卡片 ID 各自唯一，ID、列名和卡片标题都不能是空白。`columnId` 和 `allowedDestinationIds` 中的每个 ID 都必须引用已有列。`allowedDestinationIds` 必须是字符串数组，没有移动权限时传 `[]`。超出数量限制、ID 重复、引用未知列或移动目标列表格式错误时，整个看板显示配置错误。`canApprove` 不是布尔值 `true` 时，仅该卡片不能批准；字符串 `'true'` 也不授予权限。

```ts
type BoardIntent
  = | { action: 'select', id: string }
    | { action: 'move', id: string, fromColumnId: string, toColumnId: string }
    | { action: 'approve', id: string, columnId: string }
```

`task-board-actions.ts` 中的 `boardIntentAllowed(props: TaskBoardProps, intent: BoardIntent): boolean` 按当前配置、锁定状态、卡片和列检查请求。全局锁定、卡片禁用或 `busy`、所在列禁用时不能操作。

- `select`：只接受与 `selectedId` 不同的卡片。
- `move`：`fromColumnId` 必须仍是所在列，`toColumnId` 必须是另一列、未禁用且已获授权。
- `approve`：`columnId` 必须仍是所在列，且卡片的 `canApprove === true`。批准后是否移动由应用决定。

应用提交前应使用最新 props 再调用该函数，并核对业务权限，尤其是异步操作完成后。拒绝时保留原数据，可用 `error` 说明原因。看板使用按钮，不支持拖放。H5 和 Wevu 会显示未获授权的批准和移动按钮，但将它们禁用。

### 微信小程序 React {#task-board-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/task-board utils/react-page
```

按[微信 React 接入说明](/guide/installation#weapp-react)启用动态渲染，安装 CLI 列出的依赖。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。看板只提供可编辑源码，不从 `@varo-ui/react` 导入。它只依赖 `VButton` 这一种控件，在页面根部使用默认[模板深度 4](/guide/installation#weapp-react-depth) 即可（含原始文本 `#text`），无需宿主插件。

从 `src/components/blocks/task-board.tsx` 具名导入 `TaskBoard`。它接受 `TaskBoardProps & { onIntent?: (intent: BoardIntent) => void }`。从同目录的 `task-board-actions.ts` 导入[上述类型和校验函数](#task-board)。只有应用更新 `selectedId` 或 `cards` 后，详情或卡片位置才会改变。

每张卡片都有查看按钮，当前选中项的查看按钮禁用。只显示已授权的批准按钮和指向其他已授权列的移动按钮。不传 `onIntent` 或设置 `loading`、`busy`、`disabled` 时，保留内容并禁用所有操作。单独设置 `error` 不锁定操作。

按顺序将以下两段保存为 `src/pages/task-board/view.tsx` 和同目录的 `index.ts`。保留 `index.json`（可为 `{}`），在应用的 `pages` 中加入 `pages/task-board/index`。

```tsx
import type { BoardIntent, TaskBoardProps } from '../../components/blocks/task-board-actions'
import { useState } from 'react'
import { TaskBoard } from '../../components/blocks/task-board'
import { boardIntentAllowed } from '../../components/blocks/task-board-actions'

const initial: TaskBoardProps = {
  title: '打包看板',
  columns: [
    { id: 'todo', label: '待打包' },
    { id: 'review', label: '待核对' },
    { id: 'packed', label: '已备齐' },
  ],
  cards: [
    { id: 'bottle', title: '水杯', detail: '拧紧杯盖', columnId: 'todo', allowedDestinationIds: ['review'] },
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

查看「水杯」的详情「拧紧杯盖」，将它移至「待核对」，再点「批准」。本例将它放入「已备齐」，保留选择；也可将它移回「待打包」。示例只更新本地状态。跨页处理清单物品的用法见[打包看板](/guide/installation#weapp-react-board)。

## Basic data grid {#data-grid}

`data-grid-actions.ts` 导出 `DataGridProps`、`GridColumn`、`GridRecord`、`GridDraft`、`GridIntent`。

| 维度      | 保留的移动行为                                            |
| --------- | --------------------------------------------------------- |
| Base      | 稳定 ID、始终显示的主字段、明确分页和总数                 |
| Columns   | 受控可见列；隐藏全部可选列仍保留主字段                    |
| Editing   | 受控文本字段、应用字段/提交错误、保存与取消，无自动持久化 |
| Expansion | 受控逐条长详情，明确展开/收起                             |
| Filtering | 受控查询意图，应用提供匹配记录和总数                      |
| Grouping  | 受控分组请求，标题使用应用指定的 `record.group`           |

列：`{ id: string, label: string, editable?: boolean, disabled?: boolean }`。禁用列不能切换可见性或编辑。记录：`{ id: string, primary: string, cells: Record<string,string>, detail: string, group?: string, canEdit?: boolean, disabled?: boolean, busy?: boolean }`。缺失单元格在 H5 和 Wevu 显示 `Not supplied`，不编造零值。开启 `grouped` 时每条记录必须具备非空白 `group`。渲染器用 `gridSections(records, grouped)` 仅在**当前页**内合并同名分组，标题按首次出现顺序排列。分组归属、筛选结果和跨页排序由应用负责。

必填受控 props：`records`、`columns`、`columnIds`、`expandedIds`、`query`、`grouped`、`page`、`total`。页码从 1 开始。`pageSize` 默认 20，允许 1–50。应用只传请求页，不能传完整数据集期待组件裁剪。页内条数可以不足 pageSize，但不能超出 pageSize 或声明总数的剩余数量。非法页码、总数、ID、列或边界明确拒绝。columnIds 唯一且引用已有列；expandedIds 可跨页保留。

可选 props：`draft?: { rowId, values: Record<string,string> } | null`、`fieldErrors?: Record<string,string>`（默认 `{}`）及通用 props。H5 和 Wevu 的 `title` 默认 `Basic data grid`。字段值都是字符串，应用负责解析数值并校验业务规则。例如 H5 和 Wevu 示例要求标题非空且唯一、工时为 0–8 整数。

应用接受任何意图前都要调用 `gridIntentAllowed(props, intent)`，异步提交前用最新 props 重查，并核对业务权限。

- 记录必须在当前页、未禁用、非 `busy` 且 `canEdit === true`。字段还要求对应列未禁用且 `editable === true`。字符串 `'true'` 不授予权限。`columnIds` 只控制展示，列按 `columns` 定义顺序显示，隐藏列不会隐藏可编辑字段。
- `save` 携带草稿值的副本。行 ID、全部字段名和字符串值必须与最新受控草稿一致，且至少一个值与记录不同。过期、缺字段、多字段或值类型错误的请求都会被拒绝。
- 任何已修改字段对应的列被禁用、移除或撤销编辑权限时，整次保存都会被拒绝，不会静默丢弃字段。未修改的只读值可以随其他有效修改一起提交。保留草稿后，应用可以恢复权限或回退该字段值，再次提交。

| 意图 action | Payload                               |
| ----------- | ------------------------------------- |
| `columns`   | `ids: string[]`                       |
| `expand`    | `id`、`expanded: boolean`             |
| `filter`    | `query: string`                       |
| `group`     | `grouped: boolean`                    |
| `page`      | `page: number`                        |
| `edit`      | `id`                                  |
| `field`     | `id`、`fieldId`、`value: string`      |
| `save`      | `id`、`values: Record<string,string>` |
| `cancel`    | `id`                                  |

应用接受 `edit` 后创建草稿，接受 `field` 后替换受控字段。保存校验失败时保留草稿并显示错误，成功后更新记录并清空草稿。编辑期间不能筛选、分组或翻页。`loading`、`busy`、`disabled`、配置无效或编辑中的记录缺失时仍可取消；记录缺失时会显示说明，不会创建替代记录供编辑。锁定期间仍可收起已展开的详情。

### 微信小程序 React {#data-grid-react}

```bash
pnpm dlx @varo-ui/cli add --target weapp-react blocks/data-grid utils/react-page
```

按[微信 React 接入说明](/guide/installation#weapp-react)启用动态渲染，安装 CLI 列出的依赖。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。表格只提供可编辑源码，已包含 `VButton` 和普通 `VInput`。直接放在页面根部时，默认[模板深度 4](/guide/installation#weapp-react-depth) 即可（含原始文本 `#text`），无需宿主插件。

从 `src/components/blocks/data-grid.tsx` 具名导入 `DataGrid`。它接受 `DataGridProps & { onIntent?: (intent: GridIntent) => void }`。从同目录的 `data-grid-actions.ts` 导入[上述类型和校验函数](#data-grid)。默认标题是「数据表格」，缺失单元格显示「未提供」。加载时不显示空态。表格只发出请求，应用更新 props 后才生效。不传 `onIntent` 时禁用所有操作，包括取消和收起。

按顺序将以下两段保存为 `src/pages/data-grid/view.tsx` 和同目录的 `index.ts`。保留 `index.json`（可为 `{}`），在应用的 `pages` 中加入 `pages/data-grid/index`。

```tsx
import type { DataGridProps, GridIntent, GridRecord } from '../../components/blocks/data-grid-actions'
import { useReducer } from 'react'
import { DataGrid } from '../../components/blocks/data-grid'
import { gridIntentAllowed } from '../../components/blocks/data-grid-actions'

type State = Omit<DataGridProps, 'records' | 'total' | 'pageSize'> & { rows: GridRecord[] }

const initial: State = {
  columns: [{ id: 'qty', label: '数量', editable: true }, { id: 'bag', label: '位置' }],
  columnIds: ['qty', 'bag'],
  expandedIds: [],
  query: '',
  grouped: false,
  page: 1,
  rows: [
    { id: 'a', primary: '水杯', cells: { qty: '1', bag: '侧袋' }, detail: '拧紧杯盖', group: '随身', canEdit: true },
    { id: 'b', primary: '折叠伞', cells: { qty: '1' }, detail: '装入伞套', group: '托运' },
    { id: 'c', primary: '保温杯', cells: { qty: '2', bag: '内袋' }, detail: '倒空杯子', group: '托运', canEdit: true },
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
      if (!qty || !/^[1-9]$/.test(qty)) { return { ...state, error: '数量须为 1 到 9 的整数' } }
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

翻到第 2 页，输入 `杯` 筛选，回到第 1 页后开启分组。展开「水杯」查看「拧紧杯盖」。隐藏「数量」列，编辑「水杯」的数量为 `0`，点「保存修改」查看错误；改为 `3` 再保存。重新显示该列，再改为 `4` 并取消，数量仍为 `3`。本例只更新内存。清单改名示例见[物品明细](/guide/installation#weapp-react-grid)。

## 本地 demo 与验证边界

playground 入口为 H5 `/?demo=data-workspace` 和 native `/blocks-lab/data-workspace/index`，由集成者接入。应用使用同一份 Alpha/Beta/Gamma/Delta 内存任务：图表汇总工时，看板移动和已接受的表格编辑会修改这份数据，选择日程日期可筛选表格。十二分类样例会为没有记录的分类计算零值。非法配置控件会传入 13 个分类、非法日历日期、51 张卡片或每页 51 条，并标注这些是错误输入示例，不是服务响应。

Alpha 未获批准时，应用拒绝将它移到 Done，批准后才允许移动；Beta 的目标授权受限，Gamma 被锁定。本地占用开关会使 Alpha 时段与应用台账冲突。表格字段错误或标题重复时保留草稿，纠正后再更新记录。loading/busy/disabled/empty/error 开关只改变传入的展示状态，不表示发生了网络任务。

H5/native 对应 E2E 源码含七个同名场景：图表值/零/详情/12 与 13 边界；日期导航和禁用日期；时段拒绝、日期筛选和选择保留；拒绝/批准移动与图表变化；表格全部展示维度和分页；拒绝/接受编辑与 busy 时取消；四个 Block 的状态、错误和配置路径。测试通过真实控件操作并断言渲染记录，不使用 setData、页面方法或事件计数器代替用户流程。H5 请求截图；native 仅 DevTools 模式请求截图。

用例已编写不表示验收通过。集成方需完成生成、路由、manifest/navigation、required-pair gate 和新构建，再验证 H5/native。原生验证需要已配置的受支持 native engine/DevTools 环境和有效本地 host 配置；本地 demo 无需服务密钥。视觉/设备表现、有限数值边界和 profile 认证须独立运行验证，不能从源码推断。
