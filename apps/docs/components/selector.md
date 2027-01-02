# Selector 平铺选择器

`VSelector` 把选项和说明直接排在页面上，支持单选和多选，仅适用于微信小程序的实验性 `weapp-react`。需要下拉搜索时用 [VSelect](/guide/installation#weapp-react-pickers)，需要自动选中首个可用项时用 [VSegmented](/components/segmented)，需要全选或反选时用 [VCheckboxGroup](/components/checkbox#weapp-react)。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)安装宿主依赖并启用动态渲染。放在页面根部时，含原始文本 `#text` 的宿主深度不超过 3，默认[模板深度 4](/guide/installation#weapp-react-depth) 即可，无需宿主插件。

- **npm**：执行 `pnpm add @varo-ui/react`，在 `src/app.css` 中写入 `@import '@varo-ui/react/style.css';`。从 `@varo-ui/react` 具名导入 `VSelector`、`VSelectorProps` 和 `VSelectorOption`。
- **可编辑源码**：执行 `pnpm dlx @varo-ui/cli add --target weapp-react selector utils/react-page`，安装 CLI 列出的依赖。组件和类型改从 `src/components/ui/selector.tsx` 具名导入。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。

## 受控单选与多选

保存为 `src/pages/selector/view.tsx`，按[页面入口](/guide/installation#weapp-react-page)在同目录 `index.ts` 注册 `Page(createReactPage(SelectorDemo))`。先把列表切到「全部」，再选「打包进度」。此时已选两项，必须先取消一项才能改选「待备齐数」。

```tsx
import type { VSelectorOption, VSelectorProps } from '@varo-ui/react'
import { VSelector } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

const listOptions: VSelectorProps<boolean>['options'] = [
  { value: false, label: '前 4 件', description: '可展开查看其余物品' },
  { value: true, label: '全部' },
]
type Part = 'days' | 'remaining' | 'progress'
const parts: readonly VSelectorOption<Part>[] = [
  { value: 'days', label: '行程天数' },
  { value: 'remaining', label: '待备齐数' },
  { value: 'progress', label: '打包进度' },
]

export function SelectorDemo() {
  const [expanded, setExpanded] = useState(false)
  const [summary, setSummary] = useState<Part[]>(['days'])
  return (
    <>
      <Text>物品列表</Text>
      <VSelector<boolean> options={listOptions} value={expanded} onChange={setExpanded} />
      <Text>顶部摘要（选 1 至 2 项）</Text>
      <VSelector<Part>
        multiple
        columns={3}
        options={parts}
        min={1}
        max={2}
        value={summary}
        onChange={setSummary}
      />
    </>
  )
}
```

## 数据与选择规则

`VSelectorProps<T>` 的 `T` 为 `string | number | boolean` 或其子集。必传 `options: readonly VSelectorOption<T>[]`。每项为 `{ value: T, label: string, description?: string, disabled?: boolean, readOnly?: boolean, className?: ClassValue }`。值必须唯一，数字必须有限，标签不能是空串或纯空白。`0`、`'0'`、`false` 和 `''` 互不相同。空数组不渲染控件。

| 模式                         | `value` / `defaultValue` | `onChange`              | 点击行为                                           |
| ---------------------------- | ------------------------ | ----------------------- | -------------------------------------------------- |
| 省略 `multiple` 或传 `false` | `T`                      | `(value: T) => void`    | 单选，不自动选首项；重复点已选项不会取消或触发回调 |
| `multiple={true}`            | `readonly T[]`           | `(values: T[]) => void` | 点按切换一项，返回完整的新数组                     |

- 省略 `value` 为非受控，可用 `defaultValue` 初始化。两种模式下，显式 `value={undefined}` 都表示受控清空。受控时只显示父组件接受的值，未传 `onChange` 则只展示。
- 仅多选支持 `min`、`max`。限制按全部已选值计数，包括筛选后不在 `options` 中的值，以及已禁用、只读的值。切换其他项不会丢弃这些值。达到上限不能再选，达到下限不能再取消；`min` 不会自动补选。
- 整组和单项都可用 `disabled` 或 `readOnly` 锁定。更新选项和选中数组时使用不可变替换。更改选中值、替换选项、调整数量限制或锁定后，即使恢复原状也不会补发旧点击。原生 `Button` 点击不冒泡到外层。
- `columns` 只接受 `1`、`2`、`3`、`4`，默认 `2`；空间不足时减少列数，长标签和说明会换行。`id`、`className`、`style` 作用于根节点。选项的 `className` 作用于 `.varo-selector__option` 按钮，选中时带 `.varo-active-true` 和「已选」文字。

[设置面板](/blocks/application-blocks#settings-panel-react)用单选处理 `choice` 行。若要同时编辑多选摘要，再统一应用草稿，参见[本地清单示例](/guide/installation#weapp-react-preferences)。
