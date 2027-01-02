# TimeSelect 时段选择

`VTimeSelect` 仅支持微信小程序的实验性 `weapp-react`。应用提供日期、时段和可用状态，选中值是一对 ID。若要按分钟步长选择 `HH:mm`，请用 [VTimeField（time-field）](/guide/installation#weapp-react-pickers)。若还需要提交与取消操作，请用[预约 Block](/blocks/application-blocks#appointment-booking-react)。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)安装宿主依赖并启用动态渲染。组件直接放在页面根部时，含原始文本 `#text` 的宿主深度不超过 3，默认[模板深度 4](/guide/installation#weapp-react-depth) 即可，无需宿主插件。

- **npm**：执行 `pnpm add @varo-ui/react`，在 `src/app.css` 中写入 `@import '@varo-ui/react/style.css';`。从 `@varo-ui/react` 具名导入 `VTimeSelect`、`VTimeSelectProps` 和下方数据类型。
- **可编辑源码**：执行 `pnpm dlx @varo-ui/cli add --target weapp-react time-select utils/react-page`，安装 CLI 列出的依赖。组件和类型改从 `src/components/ui/time-select.tsx` 具名导入。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。

保存为 `src/pages/time-select/view.tsx`，按[页面入口](/guide/installation#weapp-react-page)在同目录 `index.ts` 注册 `Page(createReactPage(TimeSelectDemo))`。先选周六的 09:00，再切到周日。即使两天都有 `am`，周日的 09:00 也要重新选择。

```tsx
import type { TimeSelectDate, TimeSelectSlot, TimeSelectValue } from '@varo-ui/react'
import { VTimeSelect } from '@varo-ui/react'
import { useState } from 'react'

const dates: readonly TimeSelectDate[] = [
  { id: 'sat', label: '周六' },
  { id: 'sun', label: '周日' },
]
const slots: readonly TimeSelectSlot[] = [
  { id: 'am', dateId: 'sat', label: '09:00', available: true },
  { id: 'pm', dateId: 'sat', label: '14:00', detail: '已约满', available: false },
  { id: 'am', dateId: 'sun', label: '09:00', available: true },
]

export function TimeSelectDemo() {
  const [value, setValue] = useState<TimeSelectValue>({ dateId: '', slotId: '' })
  return <VTimeSelect dates={dates} slots={slots} value={value} onChange={setValue} />
}
```

## 数据与选择

- `dates: readonly TimeSelectDate[]` 和 `slots: readonly TimeSelectSlot[]` 必填。日期为 `{ id: string, label: string, disabled?: boolean }`，时段为 `{ id: string, dateId: string, label: string, detail?: string, available: boolean, busy?: boolean }`。所有 ID、时段的 `dateId` 和按钮 `label` 都不能是空串或纯空白。日期 ID 必须唯一，时段 ID 在同一日期内必须唯一。
- `TimeSelectValue` 是 `{ dateId: string, slotId: string }`，`''` 表示对应项未选。默认不选日期或时段。省略 `value` 时可用 `defaultValue` 初始化非受控值；显式传 `value={undefined}` 是受控空值，受控时只显示父组件接受的值。
- `onChange?: (value: TimeSelectValue) => void`：切换日期请求 `{ dateId, slotId: '' }`，点可用时段请求完整的 ID 对。日期和时段都按传入顺序显示。仅显示当前已知日期的时段；未选日期、日期已移除或没有匹配项时不显示时段按钮。
- `disabled`、`readOnly` 或 `loading` 锁定全部选择。受控模式下不传 `onChange` 也只展示。禁用日期锁定当日时段；`available: false` 或 `busy: true` 的时段不可选。`available` 必须是布尔值，传入字符串会抛错。刷新后，仍在列表中的受控已选时段即使变成不可用，也会保留「已选」和不可用提示。刷新本身不会改选或触发回调。
- 重复选择、目标已移除或被替换、切换日期后到达的旧点击均不触发变更。原生 `Button` 点击不冒泡到外层。`id`、`className`、`style` 作用于根节点；日期和时段按钮分别使用 `.varo-time-select__date` 和 `.varo-time-select__slot`，选中时带 `.varo-active-true` 和「已选」文字。

选择不会占用时段。应用在确认前应按日期和时段 ID 重新核对可用性。参见[本地取件预约演练](/guide/installation#weapp-react-appointments)。
