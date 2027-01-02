# AddressEdit 地址编辑表单

`VAddressEdit` 在微信小程序 `weapp-react` 中新增或修改收货地址。应用持有草稿，决定何时更新[地址列表](/components/address-list)。**表单显示完整电话，即使只读也不掩码。** 只向获授权的用户展示，浏览地址时可改用[地址卡](/components/address-card)。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)将 `weapp.react.renderMode` 设为 `'dynamic'`。表单放在页面根部时，[宿主深度](/guide/installation#weapp-react-depth)最多为 5（从 0 起，含 `#text`）。在 `weapp-vite.config.ts` 中只注册一次[宿主插件](/guide/installation#weapp-react-hosts) `varoReactHosts({ maxDepth: 8 })`。放进 `VDrawer` 时让抽屉靠近页面根部。选择一种安装方式：

- **npm**：执行 `pnpm add @varo-ui/react`，在 `src/app.css` 中导入 `@varo-ui/react/style.css`。从 `@varo-ui/react/weapp-vite` 导入插件。
- **可编辑源码**：执行 `pnpm dlx @varo-ui/cli add --target weapp-react address-edit`，安装 CLI 列出的依赖。从 `src/components/ui/address-edit` 导入组件和类型，从 `./src/lib/varo-react-weapp-vite.ts` 导入插件。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要同时加载包样式。

以下 npm 示例只把虚构地址保存在内存中。修改柜号并保存，再修改一次后点「取消」，表单会恢复上次保存的内容。

```tsx
import type { AddressEditValue } from '@varo-ui/react'
import { VAddressEdit } from '@varo-ui/react'
import { useState } from 'react'

const initial: AddressEditValue = {
  name: '示例旅客',
  phone: '000-000-0042',
  detail: '虚构驿站 A 柜',
}

export function AddressEditDemo() {
  const [saved, setSaved] = useState(initial)
  const [draft, setDraft] = useState(saved)
  return (
    <VAddressEdit
      addressId="station"
      value={draft}
      onChange={setDraft}
      onSave={(next) => {
        setSaved(next)
        setDraft(next)
      }}
      onCancel={() => setDraft(saved)}
    />
  )
}
```

## 草稿与保存

- `VAddressEditProps` 只必传 `value: AddressEditValue`。`name`、`phone`、`detail` 是字符串，`isDefault` 是可选布尔值。新增时可用三个空字符串开始。编辑已有地址时用 `addressId` 标识记录，切换记录时由应用替换草稿。
- `onChange(next)` 给出完整的 `AddressEditValue`，包括默认地址选项的变化。应用将接受的值传回 `value`。输入保留首尾空白，不按长度截断。不传 `onChange` 时字段只读，但仍可用 `onSave` 保存有效值。
- 姓名、电话和详细地址任一为空或只有空白时，表单显示必填提示并阻止保存。只有点保存时，`onSave(next)` 才收到去掉三个字符串首尾空白的 `AddressEditValue`。表单不校验电话格式。若设为默认，应用负责取消其他地址的默认标记。

## 权限与状态

- 只提供允许的 `onSave`、`onCancel()` 和 `onDelete()`，缺少回调的按钮不显示。取消时由应用决定是否丢弃草稿；删除时由应用确认并移除记录。表单不自动保存、删除或持久化地址。不要记录含完整电话的回调数据。
- `busy` 或 `disabled` 锁定所有字段和操作。`error` 显示错误并保留草稿，不自动重试。`saveText`、`deleteText` 自定义保存、删除文案，`id`、`className`、`style` 作用于外层容器。
