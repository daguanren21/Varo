# Input

## 演示

<PlatformTabsDemo example="input" locale="zh" />

## 微信小程序 React {#weapp-react}

普通输入不需要宿主扩展。下面的键盘与长度设置需要注册 [varoReactHosts()](/guide/installation#weapp-react-hosts)。用 `varo add --target weapp-react input` 安装后从 `src/components/ui/input` 导入，或使用 npm 入口：

```tsx
import { VInput } from '@varo-ui/react'
import { useState } from 'react'

export function ItemName({ save }: { save: (name: string) => void }) {
  const [name, setName] = useState('')
  return (
    <VInput
      label="物品名称"
      ariaLabel="物品名称"
      value={name}
      onChange={setName}
      maxLength={24}
      showWordLimit
      clearable
      confirmType="done"
      onConfirm={() => {
        if (name.trim()) { save(name.trim()) }
      }}
    />
  )
}
```

- `value` / `defaultValue` 选择受控或非受控用法。`onChange` 接收字符串，`onInput`、`onFocus`、`onBlur`、`onClear`、`onConfirm` 接收含 `detail` 的小程序宿主事件。`disabled`、`readOnly` 会阻止编辑、清除和键盘确认。
- `confirmType` 可选 `done`、`search`、`send`、`next`、`go`。`autoFocus` 请求初始聚焦，`focus` 用于后续焦点切换。键盘外观与聚焦行为由微信决定。
- `adjustPosition` 默认 `true`，键盘弹出时由微信自动上推页面。`cursorSpacing` 是光标与键盘的期望距离，传非负有限数，单位 px，默认 `0`。`confirmHold` 请求确认后保留键盘，`holdKeyboard` 请求聚焦时点击其他区域不收起键盘，均默认 `false`。
- `onKeyboardHeightChange(event)` 接收微信控件原始事件，`event.detail` 包含 `height` 和 `duration`。同一高度可能上报多次，不会触发 `onChange`。页面布局请使用 [useKeyboardHeight](/guide/installation#weapp-react-keyboard)，避免与自动上推重复计算。实际避让效果需在手机上检查。
- `maxLength` 限制用户编辑；`showWordLimit` 与 `VTextarea` 一样按 UTF-16 单元计数，不会截断代理对。`0` 不接受新字符，`-1` 不限长。验证失败可用 `invalid` 和 `errorMessage`。
- `password` 或 `type="password"` 设置原生掩码，仅改变显示，不会加密输入。不要在日志或持久化状态中保存敏感值。

密码掩码需要 [varoReactHosts()](/guide/installation#weapp-react-login)。参见[登录表单演练](/blocks/build-your-own#login-form-react)，了解提交或查看找回帮助后如何清空密码。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const value = ref('')
</script>

<template>
  <VInput v-model:value="value" placeholder="请输入内容" />
  <VInput default-value="默认内容" />
</template>
```

## 外观与部位样式

`variant` 默认为 `outline`（描边），也可选 `filled`（填充）或 `underline`（下划线）。三种外观都保留聚焦和验证提示。

```vue
<template>
  <VInput variant="filled" label="姓名" :class-names="{ label: 'name-label', control: 'name-field' }" />
  <VInput variant="underline" invalid error-message="请填写姓名" />
</template>
```

`classNames` 可给 `root`、`label`、`body`、`control`、`clear`、`wordLimit`、`error` 追加类名；H5 和 Wevu 还支持 `prefix`、`suffix`。React 写法为 `classNames={ { control: 'name-field' } }`。根元素上冲突的工具类以 `className`（H5 为 `class`）为准。通过 CLI 安装后，可在 `src/components/ui/input.variants.ts` 编辑样式规则。

## 清空与字数统计

```vue
<template>
  <VInput v-model:value="value" clearable placeholder="请输入内容" />
  <VInput v-model:value="value" :max-length="20" show-word-limit />
  <VInput v-model:value="value" clearable clear-trigger="always" />
</template>
```

H5 的默认 `clear-trigger="focus"` 会在焦点位于输入框或其清空按钮内时保留清空按钮。可按 `Tab` 移到清空按钮，再按 `Enter` 或空格清空；清空后焦点返回输入框。焦点离开整个控件后，按钮才隐藏。

## 格式化输入

```vue
<script setup lang="ts">
const trim = (value: string) => value.trim()
const digits = (value: string) => value.replace(/\D/g, '')
</script>

<template>
  <VInput v-model:value="value" :formatter="trim" format-trigger="onBlur" />
  <VInput v-model:value="phone" :formatter="digits" :max-length="11" />
</template>
```

## 文本域

```vue
<template>
  <VInput type="textarea" :rows="3" placeholder="请输入备注" />
  <VInput type="textarea" :autosize="{ minRows: 2, maxRows: 5 }" />
</template>
```

## 对齐、前后缀与状态

```vue
<template>
  <VInput label="姓名" placeholder="请输入姓名" />
  <VInput prefix-icon="搜索" suffix-icon="完成" />
  <VInput align="right" value="右对齐" />
  <VInput readonly value="只读内容" />
  <VInput disabled value="禁用内容" />
  <VInput invalid error-message="请输入有效内容" />
</template>
```

## Props

| Prop            | 类型                                                | 默认值      | 描述                              |
| --------------- | --------------------------------------------------- | ----------- | --------------------------------- |
| `value`         | `string \| undefined`                               | `undefined` | 受控值                            |
| `defaultValue`  | `string`                                            | `''`        | 非受控初始值                      |
| `placeholder`   | `string \| undefined`                               | `undefined` | 占位文本                          |
| `type`          | `string`                                            | `'text'`    | 输入类型，`textarea` 会渲染文本域 |
| `size`          | `'sm' \| 'md' \| 'lg'`                              | `'md'`      | 尺寸                              |
| `variant`       | `'outline' \| 'filled' \| 'underline'`              | `'outline'` | 输入框外观                        |
| `classNames`    | `object`                                            | `undefined` | 按部位追加类名                    |
| `align`         | `'left' \| 'center' \| 'right'`                     | `'left'`    | 输入内容对齐                      |
| `disabled`      | `boolean`                                           | `false`     | 禁用                              |
| `readonly`      | `boolean`                                           | `false`     | 只读                              |
| `invalid`       | `boolean`                                           | `false`     | 非法状态                          |
| `clearable`     | `boolean`                                           | `false`     | 展示清空按钮                      |
| `clearTrigger`  | `'focus' \| 'always'`                               | `'focus'`   | 清空按钮显示时机                  |
| `maxLength`     | `number \| string`                                  | `undefined` | 最大输入长度                      |
| `showWordLimit` | `boolean`                                           | `false`     | 展示字数统计                      |
| `formatter`     | `(value: string) => string`                         | `undefined` | 输入格式化函数                    |
| `formatTrigger` | `'onInput' \| 'onBlur'`                             | `'onInput'` | 格式化触发时机                    |
| `rows`          | `number \| string`                                  | `undefined` | textarea 行数                     |
| `autosize`      | `boolean \| { minRows?: number; maxRows?: number }` | `false`     | textarea 自适应高度               |
| `label`         | `string`                                            | `undefined` | 左侧标签                          |
| `labelWidth`    | `number \| string`                                  | `undefined` | 标签宽度                          |
| `prefixIcon`    | `string`                                            | `undefined` | 前缀内容                          |
| `suffixIcon`    | `string`                                            | `undefined` | 后缀内容                          |
| `errorMessage`  | `string`                                            | `undefined` | 错误文案                          |

::: warning Weapp 受控空值
Weapp 无法区分省略 `value` 与 `:value="undefined"`，两者都会使用 `defaultValue`。受控空值请传入 `value=""`。
:::

::: info Weapp 原生 Props
`name`、`inputId`、`className`、`customStyle`、ARIA、表单、焦点、光标和键盘相关 props 会转发到原生控件；H5 可直接使用原生 attrs。
:::

## Events

| Event          | Payload                                       | 描述                                 |
| -------------- | --------------------------------------------- | ------------------------------------ |
| `update:value` | `string`                                      | 值实际改变且修改被接受时，触发一次   |
| `valueChange`  | `string`                                      | 与该次 `update:value` 对应，触发一次 |
| `clear`        | H5: `MouseEvent`；原生: 宿主事件（`unknown`） | 接受清空后触发一次                   |
| `focus`        | H5: `FocusEvent`；原生: 宿主事件（`unknown`） | 聚焦                                 |
| `blur`         | H5: `FocusEvent`；原生: 宿主事件（`unknown`） | 失焦                                 |

`disabled` / `readonly` 会阻止输入、格式化和清空操作修改值。格式化后值未变、输入与当前值相同或清空空值时，不会发出变化事件；清空空值也不会发出 `clear`。受控模式下，事件用于请求更新，父组件更新 `value` 后显示才会改变。

原生事件不是浏览器 DOM 对象，处理时不要依赖 `MouseEvent` / `FocusEvent` 方法。

## Slots

| Slot     | 描述       |
| -------- | ---------- |
| `label`  | 自定义标签 |
| `prefix` | 自定义前缀 |
| `suffix` | 自定义后缀 |

## Data Attributes

| Attribute        | 描述         |
| ---------------- | ------------ |
| `data-size`      | 当前尺寸     |
| `data-variant`   | 当前外观     |
| `data-align`     | 当前对齐方式 |
| `data-clearable` | 是否允许清空 |
| `data-focused`   | 是否聚焦     |
| `data-invalid`   | 是否非法     |
| `data-readonly`  | 是否只读     |
| `data-disabled`  | 是否禁用     |
