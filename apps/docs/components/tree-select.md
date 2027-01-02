# TreeSelect 分类选择器

`VTreeSelect` 在左侧切换分类，右侧直接单选或多选。各分类共享一份选择。需要逐层选择一条完整路径并确认时，使用 [VCascader](/components/cascader#weapp-react)。

仅用于微信小程序的实验性 `weapp-react`。按[接入指南](/guide/installation#weapp-react)配置动态渲染和全局样式。页面根部使用默认[模板深度 4](/guide/installation#weapp-react-depth) 即可，无需扩展宿主插件。

- npm：从 `@varo-ui/react` 导入组件和类型，在 `src/app.css` 导入 `@varo-ui/react/style.css`。
- 可编辑源码：执行 `pnpm dlx @varo-ui/cli add --target weapp-react tree-select utils/react-page`，安装 CLI 列出的依赖。组件和类型从 `src/components/ui/tree-select.tsx` 导入。先引入 `./styles/varo.css`，再引入已安装的 `./styles/varo-*.css`，不要叠加包样式。

## 跨分类多选

把示例放到页面 `view.tsx`，按[页面入口](/guide/installation#weapp-react-page)注册 `Page(createReactPage(Interests))`。切换到「人文」再选一项，两个分类共用的名额就满了；回到「自然」仍能查看和取消「湖泊」。

```tsx
import { VTreeSelect } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

const options = [
  { value: 0, label: '自然', children: [{ value: '湖泊', label: '湖泊' }] },
  { value: 1, label: '人文', children: [
    { value: '古镇', label: '古镇' },
    { value: '剧院', label: '剧院' },
  ] },
]

export function Interests() {
  const [active, setActive] = useState<string | number>(0)
  const [value, setValue] = useState(['湖泊'])
  return (
    <>
      <Text>
        偏好：
        {value.join('、')}
      </Text>
      <VTreeSelect
        options={options}
        active={active}
        onActiveChange={setActive}
        multiple
        min={1}
        max={2}
        value={value}
        onChange={setValue}
      />
    </>
  )
}
```

## 数据与交互

`VTreeSelectProps<T>` 的 `T` 是字符串、有限数字或其联合。`options` 必传，为只读 `TreeSelectGroup<T>[]`。每组包含 `value: string | number`、`label: string`、可选的 `disabled` 和 `children: readonly TreeSelectOption<T>[]`；每项包含 `value: T`、`label: string` 和可选的 `disabled`。分类键在左侧唯一，选项值在所有分类间唯一。标签不能为空或纯空白。`0`、`'0'` 和 `''` 互不相同。

- 分类：`active` / `defaultActive` 是分类键，不是下标。`onActiveChange(key)` 只请求切换分类，不改变选项。非受控时默认显示首个可用分类；受控键缺失或已禁用时右侧显示 `emptyText`，不擅自切换。
- 单选：省略 `multiple`，`value` / `defaultValue` 为 `T`，`onChange(value)` 返回单值。不会自动选第一项，再点已选项不会清空。
- 多选：`multiple` 为 `true` 时使用只读值数组；`onChange(values)` 返回完整的新数组。`min`、`max` 是非负整数，最小值不得超过最大值。按所有已选值去重计数，包括暂时隐藏、禁用或不再出现在 `options` 中的项。达到数量限制后，只允许朝可用范围内调整，不会自动补选或删选。
- 分类和选项分别受控。省略对应属性使用内部状态；显式传 `undefined` 表示受控清空。受控时需由父组件回传新值，没有对应回调则只展示。更新数组时使用不可变替换。
- `disabled` 或 `readOnly` 锁定整个组件。空分类也使用 `emptyText`。`id`、`className`、`style` 作用于根节点。
