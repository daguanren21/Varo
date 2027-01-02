# DateTimePicker 日期时间选择器

`VDateTimePicker` 仅用于微信小程序 `weapp-react`。加载[全局样式](/guide/installation#weapp-react)。源码安装同时带入日历、选择器和时间字段工具，从 `src/components/ui/date-time-picker` 导入；npm 用法如下。

```bash
pnpm dlx @varo-ui/cli add --target weapp-react date-time-picker
```

```tsx
import type { DateTimeRange } from '@varo-ui/react'
import { VDateTimePicker } from '@varo-ui/react'
import { useState } from 'react'

export function Visit() {
  const [times, setTimes] = useState<DateTimeRange>(['2028-02-29 23:45', '2028-03-01 00:15'])
  return (
    <VDateTimePicker
      defaultVisible
      mode="range"
      value={times}
      onChange={setTimes}
      min="2028-02-29 09:00"
      max="2028-03-01 17:30"
    />
  )
}
```

## 取值与提交

- 默认 `mode="single"`，`value` 或 `defaultValue` 为本地时间字符串，例如 `2028-02-29 09:30`。`mode="range"` 接受 `DateTimeRange`（只读起止对）或空数组。受控时由父级在 `onChange` 后更新 `value`。
- 只接受 `YYYY-MM-DD HH:mm`，年份 1000–9999，24 小时制。使用日历日期与钟面分钟，不做时区转换或夏令时校验。`min` / `max` 包含边界；非法或倒序边界抛出 `RangeError`。无效值不自动提交。
- 先选日期，再分别选小时和分钟。换日期或小时后，原时间不可用时，优先选该小时首个可用分钟，否则选当天最早可用时间。区间用开始、结束按钮分别编辑；另一端会限制可选日期与分钟。两端允许相等，不自动交换。
- 用 `visible` / `defaultVisible` 显示面板（默认隐藏）。只有完整有效且变化的值才在确认时触发 `onChange`，有效确认总会调用 `onConfirm`。取消调用 `onCancel`，两者都请求 `onVisibleChange(false)`。取消、外部关闭或替换值会撤销草稿。
- `disabled` / `readOnly` 禁止编辑与确认，仍可取消。`weekdays` 从周日开始；`startText`、`endText`、`confirmText`、`cancelText` 覆盖默认文案。`id`、`className`、`style` 作用于根节点。只需日期时，使用 [DatePicker](/components/date-picker)。
