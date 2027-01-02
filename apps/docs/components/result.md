# Result 结果反馈

`VResult` 仅支持微信小程序 `weapp-react`。用它展示一次操作的结果和下一步选择。需要展示多条过程记录时，使用[时间线](/components/timeline)。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)启用动态渲染。放在页面根部时，内置图标和按钮适用默认模板深度 4（含原始文本 `#text`），无需宿主插件。

- **可编辑源码**：执行 `pnpm dlx @varo-ui/cli add --target weapp-react result`，安装 CLI 列出的依赖。从 `src/components/ui/result` 具名导入组件和类型。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要同时加载包样式。
- **npm**：执行 `pnpm add @varo-ui/react`，在 `src/app.css` 中写入 `@import '@varo-ui/react/style.css';`。从 `@varo-ui/react` 具名导入。

保存为 `src/pages/result/view.tsx`，按[页面入口](/guide/installation#weapp-react-page)注册 `Page(createReactPage(ResultDemo))`。源码项目另装 `utils/react-page`。

点「查看明细」展开运费说明，再点「改为自提」。运费变为 `0`，明细仍然展开。两个按钮各自更新一项本地状态。

```tsx
import { VResult } from '@varo-ui/react'
import { useState } from 'react'

export function ResultDemo() {
  const [pickup, setPickup] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const detail = pickup ? '到店自提，免运费。' : '配送一件，运费 3 元。'
  return (
    <VResult
      resultId={pickup ? 'pickup' : 'delivery'}
      status="success"
      title="试算运费（元）"
      description={expanded ? detail : '仅在本机试算，不会下单。'}
      primary={{ text: expanded ? '收起明细' : '查看明细', onClick: () => setExpanded(value => !value) }}
      secondary={{ text: pickup ? '改为配送' : '改为自提', onClick: () => setPickup(value => !value) }}
    >
      {pickup ? 0 : 3}
    </VResult>
  )
}
```

## 内容与操作

- `VResultProps` 必传非空白字符串 `title`。`status` 使用 `ResultStatus`：`'info'`（默认）、`'success'`、`'warning'` 或 `'error'`。未知状态、空白标题或空白按钮文案会抛错。
- `icon` 可替换默认的 `VIcon`。`children` 显示在标题和可选的 `description` 之间，保留数字 `0`。长文本会换行。`icon` 和 `children` 都接受 `ReactNode`；自定义内容和外层容器的宿主节点也计入[模板深度](/guide/installation#weapp-react-depth)。
- `primary` 和 `secondary` 分别接受 `ResultAction`：`{ text: string, onClick: () => void, disabled?: boolean }`。省略哪项就隐藏哪个按钮。单项 `disabled` 只禁用该按钮，结果的 `disabled` 或 `busy` 同时锁定两项。按钮点击不会触发另一项或冒泡到父级。自定义内容中的交互由应用控制。
- 用 `resultId?: string` 区分文案和状态相同的不同结果。更换结果时传入新的业务标识。结果被替换、操作被移除或锁定后，旧点击不会在恢复可用时补发。应用仍须在执行前核对当前结果和权限。
- `id`、`className`、`style` 作用于根节点 `.varo-result`。`resultId` 不作为宿主 `id`。两个按钮的类名分别是 `.varo-result__primary`、`.varo-result__secondary`。

在[本地示例](/guide/installation#weapp-react-outcomes)中，进入「管理 → 已保存清单」查看本机清单的读取结果，或在「核对配送 → 选择收货地址 → 确认本地试算」后查看费用。组件不读写清单、不自动跳转或请求网络，试算不会下单或扣款。
