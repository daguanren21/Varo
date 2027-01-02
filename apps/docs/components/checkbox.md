# Checkbox 复选按钮

## 演示

<FormComponentDemo example="checkbox" locale="zh" />

## 微信小程序 React {#weapp-react}

按[微信 React 接入说明](/guide/installation#weapp-react)加载全局样式。`varo add --target weapp-react checkbox` 会将单项与分组一起安装到 `src/components/ui/checkbox.tsx`，无需宿主扩展。npm 用法：

```tsx
import type { CheckboxGroupInstance } from '@varo-ui/react'
import { VCheckboxGroup } from '@varo-ui/react'
import { Button } from '@weapp-vite/react'
import { useRef, useState } from 'react'

const options = [
  { value: 'ticket', label: '车票' },
  { value: 'charger', label: '充电器' },
  { value: 'keys', label: '钥匙', disabled: true }
]

export function Packing() {
  const [packed, setPacked] = useState<string[]>(['keys'])
  const group = useRef<CheckboxGroupInstance>(null)
  return (
    <>
      <VCheckboxGroup<string>
        ref={group}
        options={options}
        value={packed}
        onChange={setPacked}
        selectAllLabel="全选当前项"
      />
      <Button onTap={() => group.current?.reverse()}>反选</Button>
    </>
  )
}
```

- `value` 是受控数组，`defaultValue` 仅用于非受控初始值。`onChange(next)` 收到新数组；受控模式需由父组件提交。单独使用 `VCheckbox` 时仍用 `checked` / `defaultChecked`。
- 独立的 `VCheckbox` 可用 `CheckboxInstance` 的 `toggle(checked?)` 请求切换。点按和方法调用共用[切换前确认](/components/switch#change-guard)：`beforeChange(next, current)` 返回 `boolean` 或 `Promise<boolean>`；拒绝或报错时调用 `onReject(next, error?)`。`disabled`、`readOnly` 锁定两种操作。
- `VCheckboxGroup` 管理组内选择。给组内子项传 `beforeChange`、`onReject` 或 `ref` 会报错；请通过组的 `value`、`onChange` 控制提交，批量操作使用组的 `ref`。
- 在 `options` 与直接子项 `<VCheckbox value="ticket">车票</VCheckbox>` 中二选一。值支持字符串、有限数字和布尔值，组内必须唯一。`0`、`'0'`、`false` 和 `''` 不会相互转换。`options` 可推断具体值类型；JSX 子项模式的回调接收 `CheckboxValue[]`，使用前按实际类型收窄。
- `selectAllLabel` 显示全选项，部分选中时显示半选。`ref` 提供 `toggle(true)`、`toggle(false)` 和 `reverse()`。批量操作只改变当前组内可编辑项，不丢弃禁用、只读或其他页的选中值。
- `min`、`max` 按全部已选值计数，包括锁定值和不在当前页的值。批量操作越界时整次拒绝，不会只选前几项。组和单项均可设 `disabled`、`readOnly`。`direction` 默认为 `vertical`，可设为 `horizontal`。
- 与 `VFormItem` 配合时把字段的 `value`、`onChange`、`disabled` 和 `invalid` 传给组。需要校验初始空数组时另写字段规则，`min` 不会自动替你选中项目。

## H5 与 Wevu 复选组 {#复选组}

通过 `VCheckboxGroup` 管理选中值、最大选择数量和排列方向。

## Props

| Prop            | 类型                          | 默认值      | 描述             |
| --------------- | ----------------------------- | ----------- | ---------------- |
| `checked`       | `boolean`                     | `undefined` | 单个复选框选中态 |
| `value`         | `string \| number \| boolean` | `true`      | 复选框值         |
| `label`         | `string`                      | `undefined` | 文案             |
| `disabled`      | `boolean`                     | `false`     | 禁用             |
| `indeterminate` | `boolean`                     | `false`     | 混合选中态       |
| `invalid`       | `boolean`                     | `false`     | 错误状态         |
| `readonly`      | `boolean`                     | `false`     | 只读但仍可聚焦   |
| `required`      | `boolean`                     | `false`     | 必填语义         |

## CheckboxGroup Props

| Prop        | 类型                                 | 默认值       | 描述         |
| ----------- | ------------------------------------ | ------------ | ------------ |
| `value`     | `Array<string \| number \| boolean>` | `[]`         | 当前选中值   |
| `max`       | `number`                             | `undefined`  | 最大选择数量 |
| `direction` | `'horizontal' \| 'vertical'`         | `'vertical'` | 排列方向     |
| `disabled`  | `boolean`                            | `false`      | 禁用整组     |

## Events

| Event            | Payload                                         | 描述                 |
| ---------------- | ----------------------------------------------- | -------------------- |
| `update:checked` | `boolean`                                       | 单个复选框选中态变化 |
| `update:value`   | `Array<string \| number \| boolean>`            | 复选组选中值变化     |
| `change`         | `boolean \| Array<string \| number \| boolean>` | 值变化               |
