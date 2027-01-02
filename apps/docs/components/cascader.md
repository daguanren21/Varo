# Cascader 级联选择器

## 演示

<FormComponentDemo example="cascader" locale="zh" />

## Props

| Prop          | 类型                      | 默认值      | 描述         |
| ------------- | ------------------------- | ----------- | ------------ |
| `visible`     | `boolean`                 | `false`     | 是否展示     |
| `value`       | `Array<string \| number>` | `[]`        | 当前选中路径 |
| `options`     | `CascaderOption[]`        | `[]`        | 级联选项     |
| `title`       | `string`                  | `undefined` | 标题         |
| `confirmText` | `string`                  | `'Confirm'` | 确认文案     |
| `cancelText`  | `string`                  | `'Cancel'`  | 取消文案     |

## Events

| Event            | Payload                      | 描述         |
| ---------------- | ---------------------------- | ------------ |
| `update:value`   | `Array<string \| number>`    | 选中路径变化 |
| `update:visible` | `boolean`                    | 展示状态变化 |
| `change`         | `{ value, labels, options }` | 选择项变化   |
| `confirm`        | `{ value, labels, options }` | 点击确认     |
| `cancel`         | `void`                       | 点击取消     |

## 微信小程序 React {#weapp-react}

`VCascader` 在页面中展示可确认的路径选择面板。以下 API 仅适用于实验性 `weapp-react`。只需按分类直接多选时，使用 [VTreeSelect](/components/tree-select)。

按[微信 React 接入指南](/guide/installation#weapp-react)启用动态渲染并加载全局样式。搜索使用内置 `Input`，不需要扩展宿主插件。

- npm：从 `@varo-ui/react` 导入，在 `src/app.css` 导入 `@varo-ui/react/style.css`。
- 可编辑源码：执行 `pnpm dlx @varo-ui/cli add --target weapp-react cascader button utils/react-page`，安装 CLI 列出的依赖。改从 `src/components/ui/cascader.tsx` 和 `src/components/ui/button.tsx` 导入。先引入 `./styles/varo.css`，再引入已安装的 `./styles/varo-*.css`，不要叠加包样式。

### 搜索城市、按需加载区县

把示例放到页面 `view.tsx`，按[页面入口](/guide/installation#weapp-react-page)注册 `Page(createReactPage(Destination))`。搜索「杭州」后点「浙江 / 杭州」，选择「西湖区」再确认。重新打开后可以直接搜索已加载的区。

```tsx
import type { CascaderLoadContext } from '@varo-ui/react'
import { VButton, VCascader } from '@varo-ui/react'
import { useState } from 'react'

const options = [{
  label: '浙江',
  value: 'zj',
  children: [
    { label: '杭州', value: 'hz', hasChildren: true },
    { label: '宁波', value: 'nb', hasChildren: true },
  ],
}]
const districts: Record<string, string[]> = { hz: ['西湖区', '拱墅区'], nb: ['海曙区', '鄞州区'] }

async function loadChildren({ path }: CascaderLoadContext) {
  return districts[path[1]].map(label => ({ label, value: label }))
}

export function Destination() {
  const [visible, setVisible] = useState(true)
  const [title, setTitle] = useState('选择目的地')
  return (
    <>
      {!visible && <VButton onClick={() => setVisible(true)}>{title}</VButton>}
      <VCascader
        options={options}
        title="目的地"
        visible={visible}
        onVisibleChange={setVisible}
        searchable
        searchPlaceholder="搜索城市或已加载的区"
        loadChildren={loadChildren}
        onConfirm={({ labels }) => setTitle(labels.join(' / '))}
      />
    </>
  )
}
```

### React 选择与加载规则

- `options` 是只读 `CascaderOption[]`。每项包含 `label: string`、`value: string | number` 和可选的 `disabled`、`children`、`hasChildren`。同级键必须唯一，可以在不同父节点下重复。`value` / `defaultValue` 保存从根到叶的键数组，`visible` / `defaultVisible` 控制面板（默认关闭）。省略受控属性使用内部状态。
- 选择改变草稿时调用 `onDraftChange({ value, labels, options })`。只有完整、可用的叶子路径能确认。确认时路径变化才调用 `onChange(value)`，随后调用 `onConfirm({ value, labels, options })` 和 `onVisibleChange(false)`。取消丢弃草稿，调用 `onCancel()` 并请求关闭。`disabled`、`readOnly` 阻止选择、搜索、加载和确认，不阻止取消。
- `searchable` 默认关闭。打开后按标签搜索已有节点，忽略首尾空白和大小写。结果显示完整路径，不展开禁用分支，也不会为了搜索遍历请求未加载的数据。输入或点清空触发 `onSearch(query)`。搜索期间不能确认旧路径；点结果返回分级面板，选中分支会继续下钻。
- `loadChildren({ level, option, path })` 返回 `Promise<readonly CascaderOption[]>`。`level` 是待加载层级，从 0 开始，`path` 是父路径。根列表为空时以 `{ level: 0, path: [] }` 请求根；需按需加载的分支设 `hasChildren: true` 并省略 `children`。显式 `children: []` 表示已加载。声明为分支的节点即使返回空数组也不能确认，不会循环请求。
- 加载失败保留层级，显示重试，并调用 `onLoadError({ level, option, path, error })`。离开分支、替换数据源或加载函数、锁定、关闭或卸载后，过期响应和错误不会覆盖当前状态。组件不取消业务请求本身。请保持 `loadChildren` 和 `options` 引用稳定；用新数组替换非空数据源会清除加载缓存并重新校验路径，不能确认缺失或禁用的后代。
- `title`、`placeholder`、`searchPlaceholder`、`emptyText`、`loadingText`、`errorText`、`retryText`、`confirmText`、`cancelText` 可覆盖对应文案。`id`、`className`、`style` 作用于面板根节点。
