# DatePicker 日期选择器

## 演示

<FormComponentDemo example="date-picker" locale="zh" />

## Props

| Prop          | 类型      | 默认值         | 描述     |
| ------------- | --------- | -------------- | -------- |
| `visible`     | `boolean` | `false`        | 是否展示 |
| `value`       | `string`  | `undefined`    | 当前日期 |
| `month`       | `string`  | 根据当前值推导 | 展示月份 |
| `confirmText` | `string`  | `'Confirm'`    | 确认文案 |

## Events

| Event            | Payload               | 描述         |
| ---------------- | --------------------- | ------------ |
| `update:value`   | `string`              | 日期变化     |
| `update:visible` | `boolean`             | 展示状态变化 |
| `change`         | `string`              | 选择日期     |
| `confirm`        | `string \| undefined` | 点击确认     |

## 微信小程序 React

在 `weapp-react` 安装 `date-picker` 并加载[全局样式](/guide/installation#weapp-react)。从 `@varo-ui/react` 或安装后的 `src/components/ui/date-picker` 导入 `VDatePicker`。

```tsx
import { VDatePicker } from '@varo-ui/react'

export function Workdays() {
  return <VDatePicker defaultVisible mode="multiple" defaultValue={['2028-02-29', '2028-03-01']} />
}
```

- 默认 `mode="single"` 保持即时 `onChange(date)`。关闭不回滚，确认只提交当前有效值；受控时以父级实际传回的 `value` 为准。
- `mode="range"` 或 `"multiple"` 先编辑草稿，确认才提交，取消不改变已选值。类型、跨月顺序、含边界的 `minDate` / `maxDate`、月份与禁用规则见 [React 日历](/components/calendar#微信小程序-react)。
- `visible` / `defaultVisible` 默认隐藏。关闭按钮调用 `onCancel`，有效确认调用 `onConfirm(value)`；随后都请求 `onVisibleChange(false)` 并调用 `onClose`。文案可传 `closeText`（优先于 `cancelText`）、`confirmText`。`id`、`className`、`style` 作用于根节点。需要时分时使用 [DateTimePicker](/components/date-time-picker)。
