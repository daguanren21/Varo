# Radio 单选按钮

## 演示

<FormComponentDemo example="radio" locale="zh" />

## 微信小程序 React {#weapp-react}

按[微信 React 接入说明](/guide/installation#weapp-react)加载样式，无需宿主插件。源码安装命令为 `varo add --target weapp-react radio`，从 `src/components/ui/radio` 导入。npm 示例：

```tsx
import { VRadioGroup } from '@varo-ui/react'
import { useState } from 'react'

const modes = ['高铁', '飞机', '自驾'] as const

export function TravelMode() {
  const [mode, setMode] = useState<typeof modes[number]>()
  return (
    <VRadioGroup
      direction="horizontal"
      shape="button"
      options={modes}
      value={mode}
      onChange={setMode}
    />
  )
}
```

- `options` 接受原始值或带 `value` 和 `label` 的选项对象，值必须唯一。对象可设置 `disabled`、`readOnly`、`className`。也可改用 `VRadio` 子节点，不能同时传两种来源。选项数组支持推导 `onChange(value)` 的值类型；自由组合的子节点可能提供字符串、数字或布尔值。
- `value` 控制选中值，`value={undefined}` 表示受控清空。省略 `value` 时才使用 `defaultValue` 初始化，不会自动选中第一项。需要默认选中第一项的紧凑切换控件可用 [VSegmented](/components/segmented)。
- `shape="button"` 隐藏圆点，用按钮表示选中状态。默认 `shape="round"`。单个 `VRadio` 可以覆盖组样式，用 `label` 或子节点提供文案，子节点优先。独立单选框使用 `checked` 或 `defaultChecked`。
- 整组或单项设置 `disabled`、`readOnly` 时不响应选择，重复点击已选值也不触发回调。

## 选中反馈

Radio 始终保留内点节点，选中时通过 180ms 的缩放和渐显动画显示 Varo 主色内点，避免切换状态时重建布局。按压时会短暂缩放；启用减少动态效果后，状态即时切换。

## Props

| Prop       | 类型                          | 默认值      | 描述             |
| ---------- | ----------------------------- | ----------- | ---------------- |
| `checked`  | `boolean`                     | `undefined` | 单个单选框选中态 |
| `value`    | `string \| number \| boolean` | 必填        | 单选框值         |
| `label`    | `string`                      | `undefined` | 文案             |
| `disabled` | `boolean`                     | `false`     | 禁用             |

## RadioGroup Props

| Prop        | 类型                          | 默认值       | 描述       |
| ----------- | ----------------------------- | ------------ | ---------- |
| `value`     | `string \| number \| boolean` | `undefined`  | 当前选中值 |
| `direction` | `'horizontal' \| 'vertical'`  | `'vertical'` | 排列方向   |
| `disabled`  | `boolean`                     | `false`      | 禁用整组   |
