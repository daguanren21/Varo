# AddressList 收货地址列表

`VAddressList` 在微信小程序 `weapp-react` 中用[地址卡](/components/address-card)展示多条地址。应用控制当前选择，按权限开放选择、编辑和新增。只展示地址时，不传操作回调。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)将 `weapp.react.renderMode` 设为 `'dynamic'`。列表放在页面根部时，[宿主深度](/guide/installation#weapp-react-depth)可达 5（从 0 起，含 `#text`）。在 `weapp-vite.config.ts` 中只注册一次[宿主插件](/guide/installation#weapp-react-hosts) `varoReactHosts({ maxDepth: 8 })`。选择一种安装方式：

- **npm**：执行 `pnpm add @varo-ui/react`，在 `src/app.css` 中导入 `@varo-ui/react/style.css`。从 `@varo-ui/react/weapp-vite` 导入插件。
- **可编辑源码**：执行 `pnpm dlx @varo-ui/cli add --target weapp-react address-list`，安装 CLI 列出的依赖。从 `src/components/ui/address-list` 导入组件和类型，从 `./src/lib/varo-react-weapp-vite.ts` 导入插件。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要同时加载包样式。

以下 npm 示例只使用本地虚构数据。初始选中自提点，点驿站可切换选择。「默认」标记不会随选择移动。

```tsx
import type { AddressListItem } from '@varo-ui/react'
import { VAddressList } from '@varo-ui/react'
import { useState } from 'react'

const addresses: readonly AddressListItem[] = [
  { id: 'station', name: '示例旅客', phone: '000-000-0042', detail: '虚构驿站 A 柜', isDefault: true },
  { id: 'pickup', name: '示例旅客', phone: '000-000-0016', detail: '示例自提点' },
]

export function AddressListDemo() {
  const [selectedId, setSelectedId] = useState('pickup')
  return <VAddressList items={addresses} selectedId={selectedId} onSelect={setSelectedId} />
}
```

## 数据与选择

- `VAddressListProps` 只必传 `items: readonly AddressListItem[]`。每项的 `id`、`name`、`phone`、`detail` 必须是非空白字符串。`id` 必须唯一，最多一项可设 `isDefault: true`。禁用项也参与校验，违反约束时抛错。
- `selectedId` 指定当前选择。未传或找不到对应 ID 时不选中任何项，不自动选默认地址或第一项。`onSelect(id)` 可再次报告已选项；`onEdit(id)` 不改变选择。两个回调只接收字符串 ID，不接收地址对象。列表不会把业务 ID 写入宿主节点。
- `maskPhone` 默认为 `true`。超过 4 位数字时只显示 `****` 加末 4 位数字，否则显示 `****`。`maskPhone={false}` 显示原文。掩码不修改源数据，也不隐藏姓名和详细地址，请先校验查看权限。

## 操作与状态

- 选择与编辑分别授权。单项 `selectDisabled`、`editDisabled` 分别移除对应操作。单项 `disabled` 或与 `busyId` 匹配时锁定该行两项操作。用 `onAdd()` 开放新增，应用可在新增或编辑时打开[地址编辑表单](/components/address-edit)。
- `error` 保留现有地址，阻止选择、编辑和新增。仅出错且传入 `onRetry()` 时可重试。列表的 `loading` 或 `disabled` 锁定全部操作，包括重试。地址、选择、权限或锁定状态变化后，旧点击失效，即使新电话尾号相同。
- 单项 `actionText` 自定义选择文案。列表的 `editText`、`addText`、`emptyText` 分别设置编辑、新增和空列表提示。`id`、`className`、`style` 作用于外层容器。
