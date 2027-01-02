# CompareBar 比较栏

`VCompareBar` 在微信小程序 `weapp-react` 中展示已选商品，提供移出、清空和开始比较操作。列表完全由应用控制，组件不会自行增删商品。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)加载安装的全部全局样式。比较栏和比较结果 Block 单独使用均不需要宿主插件。执行 `varo add --target weapp-react compare-bar` 可安装按钮栏源码，从 `src/components/ui/compare-bar` 导入。npm 示例：

```tsx
import { VCompareBar } from '@varo-ui/react'
import { useState } from 'react'

export function Selection({ compare }: { compare: (ids: string[]) => void }) {
  const [items, setItems] = useState([
    { id: 'pack', label: '双肩包' },
    { id: 'case', label: '旅行箱' },
  ])
  return (
    <VCompareBar
      items={items}
      max={3}
      onCompare={compare}
      onRemove={id => setItems(list => list.filter(item => item.id !== id))}
      onClear={() => setItems([])}
    />
  )
}
```

- `items` 为只读 `CompareBarItem[]`，每项包含唯一且非空的 `id`、显示名称 `label` 和可选 `removable`。`removable={false}` 对应的商品不能移出，也不能通过清空移除；仍可参与比较。
- `min` 默认 2，`max` 默认不限制。两者须为正安全整数且 `min <= max`。超限时展示全部已选项并禁止开始比较，允许移出未锁定的商品。
- `onRemove(id)` 请求移出单项。`onClear(ids)` 和 `onCompare(ids)` 分别传入按展示顺序复制的 ID 数组。没有清空回调时隐藏清空按钮；缺少其他回调时禁用对应操作。`disabled`、`loading` 锁定全部操作。
- `compareText`、`clearText`、`loadingText`、`overflowText`、`removeText` 和 `countText(count, max)` 可定制文案。`removeText` 是移出按钮的辅助文本前缀。`id`、`className`、`style` 作用于容器。

## 商品比较 Block {#retail-comparison}

需要逐项比较时安装 `blocks/retail-comparison`。与比较栏一起安装：

```sh
pnpm dlx @varo-ui/cli add --target weapp-react compare-bar blocks/retail-comparison
```

`RetailComparison` 是项目内的 TSX，不从 npm 根入口导入。按[比较数据契约](/blocks/retail-tools#retail-comparison)提供商品与字段，商品价格传整数分。以下示例位于 `src/`，使用默认模板深度时将 Block 放在页面根部：

```tsx
import type { RetailComparisonEntry } from './components/blocks/retail-comparison.types'
import { RetailComparison } from './components/blocks/retail-comparison'

export function Results(props: {
  items: readonly RetailComparisonEntry[]
  onView: (id: string) => void
  onRemove: (id: string) => void
}) {
  return <RetailComparison {...props} fields={[{ id: 'spec', label: '规格' }]} />
}
```

商品 ID、字段 ID 各自非空且唯一。字段从 `values` 的自有属性读取，保留空字符串和换行，缺失时显示「未提供」。从 `retail-comparison.types.ts` 导入 `RETAIL_COMPARISON_LIMIT` 作为比较栏的 `max`，让选择和展示使用相同上限。超限时结果保留每件商品及操作，暂停展示字段；移出后自动恢复。

`onView(id)`、`onRemove(id)` 分别要求 `canView`、`canRemove` 显式为 `true`。`disabled`、`loading`、`busy` 锁定列表；单项 `disabled`、`busy` 只锁定该商品。`error` 保留当前数据。

在「添加物品 → 出行补给 → 商品比较」选择商品，点名称移出，或比较规格、库存和使用提示。比较不会修改购物车或收藏夹。
