# Wizard 步骤向导

`VWizard` 仅适用于微信小程序的实验性 `weapp-react`。它显示进度、当前步骤和操作按钮，步骤内容由应用提供。只需分步说明时用[引导流程](/blocks/application-blocks#onboarding-flow-react)，需要按字段收集数据时用[分步表单](/blocks/application-blocks#step-form-react)。

## 接入

按[微信 React 接入说明](/guide/installation#weapp-react)安装宿主依赖并启用动态渲染。以下两种方式任选一种：

- **npm**：执行 `pnpm add @varo-ui/react`，在 `src/app.css` 中写入 `@import '@varo-ui/react/style.css';`。从 `@varo-ui/react` 具名导入 `VWizard`、`VWizardProps` 和 `WizardStep`，从 `@varo-ui/react/page` 导入 `createReactPage`。
- **可编辑源码**：执行 `pnpm dlx @varo-ui/cli add --target weapp-react wizard utils/react-page`，复用下例时在同一条命令中追加 `input`。安装 CLI 列出的依赖。向导和类型改从 `../../components/ui/wizard` 导入，`VInput` 从 `../../components/ui/input` 导入，`createReactPage` 从 `../../lib/varo-react-page` 导入。在 `src/app.css` 中先导入 `./styles/varo.css`，再导入所有已安装的 `./styles/varo-*.css`，不要叠加包样式。

## 受控向导

将 npm 示例保存为 `src/pages/wizard/view.tsx`，按[页面入口](/guide/installation#weapp-react-page)在同目录 `index.ts` 注册 `Page(createReactPage(WizardDemo))`。输入目的地后点「下一步」，再回到上一步修改。草稿保留在页面中，点「完成」才显示确认结果。

```tsx
import type { WizardStep } from '@varo-ui/react'
import { VInput, VWizard } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

const steps: readonly WizardStep[] = [
  { id: 'trip', title: '填写行程', description: '请输入目的地。' },
  { id: 'review', title: '核对行程' },
]

export function WizardDemo() {
  const [current, setCurrent] = useState(0)
  const [destination, setDestination] = useState('')
  const [result, setResult] = useState('')
  if (result) { return <Text>{result}</Text> }

  return (
    <VWizard
      title="行程设置"
      steps={steps}
      current={current}
      onChange={setCurrent}
      nextDisabled={!destination.trim()}
      actionKey={destination}
      onFinish={() => setResult(`已确认：${destination.trim()}`)}
      onClose={() => setResult('已取消')}
    >
      {index => index === 0
        ? <VInput label="目的地" value={destination} onChange={setDestination} />
        : <Text>{destination.trim()}</Text>}
    </VWizard>
  )
}
```

向导直接放在页面根部，示例使用普通输入，默认[模板深度 4](/guide/installation#weapp-react-depth)（含原始文本 `#text`）即可，无需宿主插件。额外容器和子内容中的宿主节点也计入深度；多个控件可用 Fragment 并列。给 [VInput](/components/input#weapp-react) 设置 `maxLength` 时需注册 [varoReactHosts()](/guide/installation#weapp-react-hosts)。

## 步骤与操作

- `VWizardProps` 必传 `steps: readonly WizardStep[]`。每一步为 `{ id: string, title: string, description?: string }`。使用稳定且唯一的 ID；重复 ID、空白 ID 或空白步骤标题会抛错。可选 `title` 是整个向导的标题。`id`、`className`、`style` 作用于根节点 `.varo-wizard`。
- `current` 从 0 开始，进度从 1 开始显示当前步数和总数。受控时 `onChange(next)` 请求切换，由应用更新 `current`；未传 `onChange` 则不能切换。省略 `current` 时由向导管理位置，`defaultCurrent` 只用于初始化，默认 `0`。
- 空数组、越界或非整数位置显示空态提示，不跳到其他步骤，也不显示步骤内容和导航按钮。提供 `onClose` 时仍能关闭。
- `children` 接受 `ReactNode` 或 `(index: number) => ReactNode`。切换步骤 ID 时会重新挂载步骤内容，跨步骤保留的值放在父组件中。步骤内容、顺序、锁定状态或 `actionKey`（字符串或数字）变化后，旧按钮点击失效。用 `actionKey` 表示操作所针对的数据版本，不要改向导的 React `key`；仅更新 `actionKey` 不会重新挂载输入框。
- `previousText`、`nextText`、`finishText`、`closeText` 默认为「上一步」「下一步」「完成」「关闭」。第一步不能后退，最后一步仅在提供 `onFinish` 时才能完成。`onFinish()` 和 `onClose()` 不会自动推进、重置、隐藏向导或保存数据。
- `busy` 或 `disabled` 禁止后退、前进和完成，不影响关闭。`nextDisabled` 只禁止前进和完成。`error` 仅显示反馈，不锁定操作。自定义子控件的禁用、校验和异步结果处理由应用负责。

参见[快速设置示例](/guide/installation#weapp-react-wizard)，了解如何在分步表单和使用说明之间切换并保留草稿。
