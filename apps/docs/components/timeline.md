# Timeline 时间线

`VTimeline` 仅支持微信小程序 `weapp-react`，按应用传入的顺序展示记录。只需要最后的结果时用 [Result](/components/result)；需要逐条授权的详情和重试操作时用[状态时间线 Block](/blocks/application-blocks#status-timeline)。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)启用动态渲染。时间线放在页面根部时，默认模板深度 4（含原始文本 `#text`）即可，无需宿主插件。

- **可编辑源码**：执行 `pnpm dlx @varo-ui/cli add --target weapp-react timeline button`，安装 CLI 列出的依赖。从 `src/components/ui/timeline` 具名导入时间线和类型。示例的操作按钮来自 `src/components/ui/button`，只展示记录时可省略 `button`。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要同时加载包样式。
- **npm**：执行 `pnpm add @varo-ui/react`，在 `src/app.css` 中写入 `@import '@varo-ui/react/style.css';`。从 `@varo-ui/react` 具名导入。

保存为 `src/pages/timeline/view.tsx`，按[页面入口](/guide/installation#weapp-react-page)注册 `Page(createReactPage(TimelineDemo))`。源码项目另装 `utils/react-page`。

点第一条记录的摘要，标题会显示它的 ID。再点同一行的「查看算式」，标题只显示算式，不会同时选中摘要。

```tsx
import type { TimelineItem } from '@varo-ui/react'
import { VButton, VTimeline } from '@varo-ui/react'
import { useState } from 'react'

type Step = TimelineItem & { formula: string }
const items: readonly Step[] = [
  { id: 'items', title: '商品小计', status: 'complete', statusLabel: '已核对', detail: '随行杯\n折叠伞', formula: '12 + 8 = 20' },
  { id: 'total', title: '加上配送费', status: 'active', statusLabel: '待核对', formula: '20 + 3 = 23' },
]

export function TimelineDemo() {
  const [title, setTitle] = useState('试算过程（元）')
  return (
    <VTimeline
      items={items}
      title={title}
      onSelect={id => setTitle(`已选：${id}`)}
      renderAction={item => (
        <VButton disabled={item.busy || item.disabled} onClick={() => setTitle(item.formula)}>
          查看算式
        </VButton>
      )}
    />
  )
}
```

## 记录与交互

- `VTimelineProps<T extends TimelineItem = TimelineItem>` 必传 `items: readonly T[]`。每个 `TimelineItem` 必须有稳定、唯一的字符串 `id` 和字符串 `title`。空白 ID、重复 ID、空白标题或未知状态会抛错。
- `status` 使用 `TimelineStatus`：`'pending'`（默认）、`'active'`、`'complete'` 或 `'error'`。即使没有 `statusLabel` 也显示状态文字。`timeLabel` 和 `detail` 均为可选字符串。文本自然换行并保留原有换行符。组件不排序、不生成时间，也不推算进度。
- `title` 设置时间线标题，`emptyText` 设置空列表提示。`error` 保留已有记录和可用操作，不等于锁定。`id`、`className`、`style` 作用于根节点 `.varo-timeline`，记录 ID 不作为宿主 `id`。
- 提供 `onSelect(id)` 才能点选行摘要，回调收到记录 ID 而非下标。摘要点击不冒泡。`loading` 或全局 `disabled` 阻止所有摘要选择，单项 `busy` 或 `disabled` 只锁定该项。记录被替换、选择权限撤销或锁定后，旧点击不会在恢复可用时补发。
- `renderAction(item, index)` 收到原始 `T` 和从零开始的下标，返回的 `ReactNode` 与摘要并列。自定义操作的授权、禁用和过期点击检查由应用负责，包括加载或全局禁用期间。直接返回文字按钮 `VButton` 可用默认深度；多个按钮用 Fragment 并列。外层容器和插槽里的额外宿主都计入[模板深度](/guide/installation#weapp-react-depth)。

在[本地示例](/guide/installation#weapp-react-outcomes)中，确认本地试算后点「查看试算过程」。时间线不自动取数或重试，示例不会下单或扣款。
