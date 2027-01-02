# ContactCard 联系人卡片

`VContactCard` 仅适用于微信小程序的实验性 `weapp-react`。卡片展示应用传入的摘要，不读取通讯录或查询账号。需要筛选、分页或调整协作者角色时，使用[人员管理 Block](/blocks/application-blocks#people-manager-react)。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)安装宿主依赖并启用动态渲染。卡片在页面根部的宿主深度不超过 3（含原始文本 `#text`），默认[模板深度 4](/guide/installation#weapp-react-depth) 即可，无需宿主插件。

- **npm**：执行 `pnpm add @varo-ui/react`，在 `src/app.css` 中写入 `@import '@varo-ui/react/style.css';`。从 `@varo-ui/react` 具名导入 `VContactCard` 和类型 `VContactCardProps`，从 `@varo-ui/react/page` 导入 `createReactPage`。
- **可编辑源码**：执行 `pnpm dlx @varo-ui/cli add --target weapp-react contact-card utils/react-page`，另行安装 CLI 列出的依赖。下例的卡片和类型改从 `../../components/ui/contact-card` 导入，`VButton` 从 `../../components/ui/button` 导入，`createReactPage` 从 `../../lib/varo-react-page` 导入。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。

## 受控详情

将 npm 示例保存为 `src/pages/contact-card/view.tsx`，按[页面入口](/guide/installation#weapp-react-page)在同目录 `index.ts` 注册 `Page(createReactPage(ContactCardDemo))`。点「详情」展开本地说明，再点「收起」。

```tsx
import type { VContactCardProps } from '@varo-ui/react'
import { VButton, VContactCard } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

const contact: VContactCardProps = {
  contactId: 'lin',
  name: '小林',
  description: '仅查看',
  statusLabel: '协作中',
}

export function ContactCardDemo() {
  const [detailId, setDetailId] = useState('')
  const selected = detailId === contact.contactId
  return (
    <>
      <VContactCard {...contact} selected={selected} onDetail={setDetailId} />
      {selected && (
        <>
          <Text>小林不能整理资料夹。</Text>
          <VButton onClick={() => setDetailId('')}>收起</VButton>
        </>
      )}
    </>
  )
}
```

## 字段与权限

- `contactId` 和 `name` 必须是非空白字符串。`contactId` 只标识记录，不作为宿主属性或展示文本。可选的 `id`、`className`、`style` 作用于根节点。
- `avatar` 为头像地址，省略时显示姓名首字。`description`、`statusLabel`、`error` 均为展示文本。只传当前用户获准查看的数据，包括头像和错误信息；卡片不会自动脱敏。
- 不传 `onDetail` 时隐藏按钮。`detailText` 默认「详情」。点按钮只请求 `onDetail(contactId)`，不会改变选中状态或自动展示详情。卡片内点击不会冒泡到外层。
- `selected` 显示「已展开」。`selected`、`busy`、`disabled` 都会阻止详情请求，`error` 仅作反馈。应用负责核对当前记录和权限，异步读取后再次核对再展示。参见[资料夹协作者示例](/guide/installation#weapp-react-people)。
