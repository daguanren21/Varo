# Picker 选择器

## 演示

<FormComponentDemo example="picker" locale="zh" />

多列之间保留间距；选中项使用浅底色和文字强调，悬停不会显示选中样式。打开或更新选择时，当前选项保持可见。原生按钮宽度随所在列变化，确认操作不会被裁切。

## Props

| Prop              | 类型                                 | 默认值      | 描述                             |
| ----------------- | ------------------------------------ | ----------- | -------------------------------- |
| `visible`         | `boolean`                            | `false`     | 是否展示                         |
| `value`           | `string \| number \| Array`          | `undefined` | 当前选中值                       |
| `columns`         | `PickerOption[] \| PickerOption[][]` | `[]`        | 单列或多列选项                   |
| `title`           | `string`                             | `undefined` | 标题                             |
| `confirmText`     | `string`                             | `'Confirm'` | 确认文案                         |
| `cancelText`      | `string`                             | `'Cancel'`  | 取消文案                         |
| `confirmDisabled` | `boolean`                            | `false`     | 根据业务约束禁用确认，取消仍可用 |

## Events

| Event            | Payload                           | 描述           |
| ---------------- | --------------------------------- | -------------- |
| `update:value`   | `string \| number \| Array`       | 确认后提交值   |
| `update:visible` | `boolean`                         | 展示状态变化   |
| `change`         | `{ value, option, columnIndex? }` | 草稿选择变化   |
| `confirm`        | `{ value, option }`               | 确认并提交     |
| `cancel`         | `void`                            | 取消并恢复原值 |

## 无有效选项与动态列

原地修改或替换列数据时，每列仍然可用的草稿选择都会保留，包括 `0` 和 `''`。草稿选项被移除或禁用后，仅该列改选第一个可用选项，其他列继续保留草稿；此过程不发送选择或提交事件。任意一列为空或没有可用选项时，确认按钮不可用，尝试确认也不会发送 `update:value`、`confirm` 或关闭事件。

用户尚未选择选项时，新到达的列数据仍按父级 `value` 解析。父级 `value` 变化、取消以及关闭或重新打开选择器时，会按照当前列数据恢复父级值。确认不可用时仍可取消。

`confirmDisabled` 用于组合组件的跨列约束。例如 [TimeField](/components/time-field) 在确认前校验完整的 `HH:mm`，而不只检查每列是否存在选项。普通有效选择的事件结构保持不变。

## 微信小程序 React

在 `weapp-react` 安装 `picker` 即可使用 `VPicker` 和内嵌的 `VPickerView`。从 `@varo-ui/react` 或安装后的 `src/components/ui/picker` 导入，加载[全局样式](/guide/installation#weapp-react)。

```tsx
import { VPickerView } from '@varo-ui/react'

export function Guests() {
  return <VPickerView columns={[{ label: '一位', value: 1 }, { label: '两位', value: 2 }]} defaultValue={1} />
}
```

- 两者共用 `columns`、`value` / `defaultValue`、`disabled`、`id`、`className`、`style`。单列值为字符串或数字，多列按列顺序组成数组。找不到可用值时显示该列首个可用项。禁用或重复点击不触发事件。
- `VPickerView` 常显，无标题或确认栏。点选时 `onDraftChange({ value, option, columnIndex? })` 报告草稿，列不可用时对应值为 `undefined`。全部列有效时立即 `onChange(value)`，受控时由父级更新显示。
- `VPicker` 用 `visible` / `defaultVisible` 控制展示；选择只改草稿。确认时仅值变化才 `onChange(value)`，然后 `onConfirm({ value, option })`。取消触发 `onCancel` 并撤销草稿，两者都请求 `onVisibleChange(false)`。跨标签统一确认见 [PickerGroup](/components/picker-group)。
