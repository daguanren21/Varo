# Switch 开关

`VSwitch` 是 Base Kit 的布尔值切换组件，适合设置项和表单字段。

## 演示

<FormComponentDemo example="switch" locale="zh" />

::: info 动效
Switch 的滑块在 180ms 内完成位移，移动方向可反转。按住时，滑块沿切换方向轻微拉伸；松开或快速反向操作时，从当前显示状态开始回移。启用减少动态效果后，滑块直接切换位置。
:::

## 微信小程序 React {#weapp-react}

按[微信 React 接入说明](/guide/installation#weapp-react)从 `@varo-ui/react` 或本地 `src/components/ui/switch` 导入 `VSwitch`。传 `label` 后文字与开关共用一个点击区域，长标签自动换行；省略时只显示开关。

```tsx
<VSwitch
  label="只看未备齐"
  checked={pendingOnly}
  onChange={setPendingOnly}
  size="sm"
  tone="success"
  classNames={{ track: 'filter-track', label: 'filter-label' }}
/>
```

`checked` 为受控值，`defaultChecked` 为非受控初始值。`disabled`、`readOnly` 或 `loading` 会同时锁定文字和开关。多行设置见[设置面板](/blocks/application-blocks#settings-panel-react)。

### 切换前确认 {#change-guard}

`ref` 类型为 `SwitchInstance`。`ref.current?.toggle()` 请求反转，`toggle(true)` 或 `toggle(false)` 请求指定状态。方法不返回成功标志；受控时仅在父组件更新 `checked` 后显示新状态。

- 点按和 `toggle` 都先调用可选的 `beforeChange(next, current)`，两参数均为布尔值。返回 `true` 或解析为 `true` 的 Promise 才触发 `onChange(next)`。返回 `false`、抛错或 Promise 拒绝时保留原值，并调用 `onReject(next, error?)`。
- 锁定或目标值等于当前值时不发起请求。同一目标等待确认时只校验一次。外部改值、切换受控模式、锁定或卸载会丢弃待处理结果，不触发任一回调。

## Props

三端都支持 `size`、`tone` 和 `classNames`。`tone` 只改变开启时的轨道和加载指示器颜色。

用 `classNames` 为 `root`、`track`、`thumb`、`spinner` 追加类名，React 还支持 `label`。仅加载时渲染 `spinner`，仅传入标签时渲染 `label`。根节点的工具类冲突时，以 H5 的 `class` 或 Wevu、React 的 `className` 为准。

| Prop         | 类型                                 | 默认值      | 描述             |
| ------------ | ------------------------------------ | ----------- | ---------------- |
| `modelValue` | `boolean`                            | `false`     | 当前值           |
| `disabled`   | `boolean`                            | `false`     | 禁用             |
| `loading`    | `boolean`                            | `false`     | 加载中并阻止切换 |
| `readonly`   | `boolean`                            | `false`     | 只读但仍可聚焦   |
| `size`       | `'sm' \| 'md' \| 'lg'`               | `'md'`      | 控件尺寸         |
| `tone`       | `'primary' \| 'success' \| 'danger'` | `'primary'` | 开启时的色调     |
| `classNames` | 各部位可选的 `ClassValue`            | —           | 按部位追加类名   |

## Events

| Event               | Payload   | 描述   |
| ------------------- | --------- | ------ |
| `update:modelValue` | `boolean` | 值更新 |
| `change`            | `boolean` | 值变化 |
