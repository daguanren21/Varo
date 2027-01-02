# Calendar 日历

## 演示

<FormComponentDemo example="calendar" locale="zh" />

## Props

| Prop          | 类型      | 默认值      | 描述                                  |
| ------------- | --------- | ----------- | ------------------------------------- |
| `visible`     | `boolean` | `false`     | 是否展示日历                          |
| `value`       | `string`  | `undefined` | 当前选中日期，格式 `YYYY-MM-DD`       |
| `month`       | `string`  | 当前月份    | 展示月份，格式 `YYYY-MM`              |
| `minDate`     | `string`  | `undefined` | 最小可选日期（含），格式 `YYYY-MM-DD` |
| `maxDate`     | `string`  | `undefined` | 最大可选日期（含），格式 `YYYY-MM-DD` |
| `confirmText` | `string`  | `'Confirm'` | 确认按钮文案                          |

范围外的日期不可选择。如果传入的 `value` 超出范围，或范围变化后当前选择不再有效，日历保留该值且不触发选择或值更新事件，但会禁用确认。选择范围内的日期、传入有效的 `value`，或调整范围使当前选择有效后，才能确认。省略某个边界表示该方向不受限制。

## Events

| Event            | Payload               | 描述         |
| ---------------- | --------------------- | ------------ |
| `update:visible` | `boolean`             | 展示状态变化 |
| `update:value`   | `string`              | 选中日期变化 |
| `select`         | `string`              | 选择日期     |
| `confirm`        | `string \| undefined` | 点击确认     |

## 微信小程序 React

`weapp-react` 安装 `calendar`，从 `@varo-ui/react` 或安装后的 `src/components/ui/calendar` 导入 `VCalendarCard`、`VCalendar`。加载[全局样式](/guide/installation#weapp-react)。

```tsx
import type { CalendarRange } from '@varo-ui/react'
import { VCalendar } from '@varo-ui/react'
import { useState } from 'react'

export function Schedule() {
  const [dates, setDates] = useState<CalendarRange>(['2028-02-29', '2028-03-02'])
  return <VCalendar defaultVisible mode="range" value={dates} onChange={setDates} />
}
```

- `VCalendarCard` 内嵌显示，选择后立即 `onChange`。`VCalendar` 用 `visible` / `defaultVisible` 控制显示（默认隐藏），先编辑草稿。确认时仅值变化才 `onChange`，有效确认总会 `onConfirm`。取消触发 `onCancel`，两种操作都请求 `onVisibleChange(false)`。取消、外部关闭或替换值会丢弃草稿。
- `mode` 决定 `value` / `defaultValue` 和回调类型。默认 `single` 为 `YYYY-MM-DD` 字符串。`range` 第一次点选起点，第二次按日期先后排列两端，支持反向、跨月和同一天；第三次重新开始。卡片接受并返回 `CalendarRangeDraft`（空数组、单元素或日期对）；面板接受空数组或日期对，仅提交完整 `CalendarRange`。`multiple` 用日期数组，点击切换，修改后按日期升序返回，空选择不可确认。`onSelect` 始终仅报告本次点选的日期。
- `minDate` / `maxDate` 含边界。无效、越界、倒序区间或重复的多选值不可确认。`month` / `defaultMonth` / `onMonthChange` 使用 `YYYY-MM`，年份 1000–9999。错误边界、月份或不是七项的 `weekdays` 会抛出 `RangeError`。周日排首位。
- `disabled` / `readOnly` 阻止翻页、选择和确认，仍可取消。可传 `confirmText`、`cancelText` 覆盖语言配置。`id`、`className`、`style` 作用于根节点。
