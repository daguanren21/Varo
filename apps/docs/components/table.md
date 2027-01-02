# Table 数据表格

`VTable` 用于微信小程序 `weapp-react`，支持列排序、自定义单元格、跨页勾选和横向滚动。分页与请求由应用负责。

按[微信 React 接入说明](/guide/installation#weapp-react)加载全局样式。使用可编辑源码时，运行 `varo add --target weapp-react table`，从 `src/components/ui/table` 导入。普通表格不需要编译扩展。npm 示例：

```tsx
import type { VTableColumn } from '@varo-ui/react'
import { VTable } from '@varo-ui/react'
import { useState } from 'react'

const gear = [
  { id: 'coat', name: '冲锋衣', grams: 320, packed: false },
  { id: 'lamp', name: '头灯', grams: 90, packed: false },
  { id: 'hat', name: '防晒帽', grams: 55, packed: true },
]
const columns: VTableColumn<typeof gear[number]>[] = [
  { key: 'name', title: '物品' },
  { key: 'grams', title: '重量', align: 'right', sorter: true, render: row => `${row.grams} g` },
]

export function PackingTable() {
  const [keys, setKeys] = useState<string[]>([])
  return (
    <VTable
      data={gear}
      columns={columns}
      rowKey={row => row.id}
      striped
      selectable
      selectedKeys={keys}
      onSelectionChange={setKeys}
      isRowDisabled={row => row.packed}
      summary={`已选 ${keys.length} 件`}
    />
  )
}
```

## 行与列

- `rowKey(row)` 返回唯一且稳定的非空字符串或有限数字。数字 `1` 和字符串 `'1'` 是两行。不要使用页内序号。更新数据和列配置时使用新数组。
- `columns` 至少一列。`key` 为行数据中的字符串字段名，不能重复。`title` 是列标题，`align` 支持 `left`、`center`、`right`。`width` 为正数，表示首选宽度（px），可随剩余空间调整。
- `render(row, index)` 接收原始记录和排序后的页内序号，从 0 开始。默认显示字段文本，空值留空。自定义节点的交互由应用控制。

## 排序与选择

- `sorter: true` 启用本地排序。数字按数值、文字按字符串顺序比较，空值和 `NaN` 始终排在最后。相等项保留输入顺序。自定义比较传 `(left, right) => number`，返回升序比较结果。
- 点击列标题依次升序、降序、取消。`onSortChange` 返回 `{ key, order: 'asc' | 'desc' }` 或 `null`。`sort` 为受控值，`null` 表示受控且未排序；非受控时用 `defaultSort`。本地排序仅处理传入的 `data`。服务端排序用 `sorter: 'remote'`，应用按事件请求并替换 `data`，表格不再重排。
- `selectable` 显示复选框。用 `selectedKeys` 和 `onSelectionChange` 受控，或用 `defaultSelectedKeys` 初始化。表头全选只改变当前数据中允许选择的行，保留其他页和 `isRowDisabled` 锁定行的选择。

## 显示与滚动

`bordered` 开启边框，`striped` 开启斑马纹。`showHeader={false}` 隐藏表头和全选入口。`emptyText` 自定义空状态，`summary` 自定义表尾。`disabled` 禁用内置排序和选择；`loading` 还会用 `loadingText` 替换数据与表尾。`className`、`style` 和 `id` 作用于根节点。

宽表使用 `scrollX={420}` 为表头和数据行设置最小宽度（px）。需要配置[原生宿主插件](/guide/installation#weapp-react-hosts)，由同一个微信 `scroll-view` 横向滚动。复杂单元格超出默认层级时再[增加模板深度](/guide/installation#weapp-react-depth)。示例入口：添加物品 → 选套装 → 批量添加。
