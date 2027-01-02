# PickerGroup 组合选择器

`VPickerGroup` 仅用于微信小程序 `weapp-react`。加载[全局样式](/guide/installation#weapp-react)。源码安装同时提供 [Picker](/components/picker)，从 `src/components/ui/picker-group` 导入组合选择器；npm 用法如下。

```bash
pnpm dlx @varo-ui/cli add --target weapp-react picker-group
```

```tsx
import type { PickerValue } from '@varo-ui/react'
import { VPickerGroup } from '@varo-ui/react'
import { useState } from 'react'

const items = [
  { title: '场次', columns: [{ label: '上午', value: 'am' }, { label: '下午', value: 'pm' }] },
  { title: '人数', columns: [{ label: '一人', value: 1 }, { label: '两人', value: 2 }] },
]

export function Booking() {
  const [value, setValue] = useState<readonly PickerValue[]>(['am', 1])
  return <VPickerGroup defaultVisible items={items} value={value} onChange={setValue} />
}
```

## 标签与统一确认

- `items` 中每项为 `{ title, columns }`，`columns` 支持单列或多列。`value` / `defaultValue` 按标签顺序保存，每项为单值或多列值数组。`active` / `defaultActive` 为从 0 开始的标签索引（默认 0）；`onActiveChange(index)` 请求切换。
- 切换标签保留各自草稿，`onDraftChange(index, draft)` 报告单次修改。替换已提交的值、改变标签数量或标题、取消或关闭都会丢弃草稿。列选项变化时仍保留有效选择，失效的列显示首个可用项。任一列没有可用选项、没有标签或设置 `confirmDisabled` 时不可确认。
- `visible` / `defaultVisible` 默认隐藏。确认仅在值改变时触发 `onChange(values)`，每次有效确认都触发 `onConfirm(selections)`，按标签顺序返回各自的 `{ value, option }`。取消触发 `onCancel`。两者都请求 `onVisibleChange(false)`。
- `disabled` 阻止切换、修改和确认，仍可取消。可设置 `title`、`confirmText`、`cancelText`。`id`、`className`、`style` 作用于根节点。无需确认栏时直接使用 `VPickerView`。
