# ConfigProvider 全局配置

`VConfigProvider` 仅用于微信小程序 React。按[接入指南](/guide/installation#weapp-react)加载全局样式。源码安装用 `varo add --target weapp-react config-provider empty pagination`，配置组件与 Hook 从 `src/components/ui/config-provider` 导入，其他组件从各自的本地文件导入。不要混用 npm 和安装源码的 Context。

```tsx
import { VConfigProvider, VEmpty, VPagination } from '@varo-ui/react'

export function Orders() {
  return (
    <VConfigProvider
      locale="en-US"
      size="lg"
      messages={{ empty: 'No orders' }}
      defaults={{ pagination: { mode: 'simple' } }}
    >
      <VEmpty />
      <VPagination pageCount={3} />
    </VConfigProvider>
  )
}
```

## 覆盖规则

- `locale` 为 `zh-CN`（默认）或 `en-US`，内置语言包导出为 `zhCN` 和 `enUS`。`messages` 接受部分 `VaroMessages`，`weekdays` 必须包含从周日开始的七项。嵌套时同一语言继承外层文案；切换语言会从对应内置包开始。业务内容和显式传入的文案不自动翻译。
- `size` 为 `sm`、`md` 或 `lg`。显式组件属性优先于 `defaults`，再使用全局尺寸和组件原有默认值。`defaults` 支持 `button` 的 `shape`、`size`、`variant`、`loadingText`，`input` 的 `size`、`clearable`，`empty` 的 `size`、`description` 和 `pagination.mode`。嵌套时按组件合并。
- `reducedMotion` 控制采用该配置的动效（例如 [Transition](/components/transition)）。`useVaroConfig()` 返回当前子树解析后的配置。该配置不会改变其他页面或兄弟节点。
- 传入 `theme` 后可附加 `variables`，规则见 [ThemeProvider](/guide/theme#weapp-react)。开启或移除主题时保留同一个 `view` 和子组件状态。已有 `VThemeProvider` 可通过 `config` 传入配置对象，例如 `{ locale: 'en-US' }`。

在示例「管理 → 窗口与交互 → 组件体验 → 语言与外观」切换语言和尺寸，分页位置不变。
