# Segmented 分段选择器

`VSegmented` 用于切换一个设置值，例如柜型或行程范围，仅支持微信小程序 `weapp-react`。要切换内容面板请使用 [Tabs](/components/tabs)；没有默认选择的表单字段可使用 [RadioGroup](/components/radio#weapp-react)。

按[微信 React 接入说明](/guide/installation#weapp-react)加载全局样式，不需要宿主插件。运行 `varo add --target weapp-react segmented` 安装可编辑源码，从 `src/components/ui/segmented` 导入。npm 示例：

```tsx
import { VSegmented } from '@varo-ui/react'
import { useState } from 'react'

const sizes = [
  { value: 0, label: '小柜' },
  { value: 1, label: '大柜' },
  { value: 2, label: '特大柜', disabled: true },
]

export function SizePicker() {
  const [size, setSize] = useState(0)
  return <VSegmented block options={sizes} value={size} onChange={setSize} />
}
```

## 选择规则

- `options` 接受字符串、有限数字、布尔值或 `{ value, label, disabled?, readOnly?, className? }`。`label` 支持 React 节点。每个值必须唯一，`0`、`'0'`、`false` 和 `''` 互不相同。为不便直接显示的值提供明确的标签。
- `value` 由应用控制。点击可选的新值时，`onChange(value, index)` 给出值和当前数组下标；父组件接受新值后才改变高亮。显式传 `value={undefined}` 或传入不存在的值时不高亮。
- 非受控时使用 `defaultValue`。未指定初值或已选值被移除时，自动采用第一个未禁用且非只读的选项，不发出变更事件。临时清空数组时保留上次的值；选项恢复后，如果仍有对应项，继续选中它。更新选项时请替换数组，排序不会改变已有的选中值。
- 整组或单项 `disabled`、`readOnly` 均阻止交互；重复点击选中项不会触发回调。

## 外观

`type="button"` 为默认样式，`type="text"` 用下划线标记选中项。`block` 让各项等分容器宽度。`activeColor` 设置选中背景或下划线文字颜色，`inactiveColor` 设置未选文字颜色。`className`、`style`、`id` 应用于根节点。

示例入口：寄存演练 → 费用试算。更换柜型会重算金额，保留已输入的时长。
