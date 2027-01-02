# Range 区间选择器

## 演示

<FormComponentDemo example="range" locale="zh" />

## 微信小程序 React {#weapp-react}

按[宿主插件接入说明](/guide/installation#weapp-react-hosts)配置原生事件并加载全局样式。`varo add --target weapp-react range` 安装到 `src/components/ui/range.tsx`。npm 用法：

```tsx
import { VRange } from '@varo-ui/react'
import { useState } from 'react'

export function PriceFilter() {
  const [price, setPrice] = useState<[number, number]>([100, 400])
  return <VRange range max={500} step={10} value={price} onChange={setPrice} showValue />
}
```

- 默认是微信原生单滑块，值为 `number`，初始值为 `0`，支持 `ariaLabel`。`range` 开启同一轨道上的双滑块，`value` / `defaultValue` 接受只读或可写的 `[number, number]`，默认 `[min, max]`。非有限的左、右初值分别按 `min`、`max` 处理，再就近吸附、限制范围并排序。
- `value` 受控，`defaultValue` 仅在非受控初始化时读取。`onChanging` 预览拖动，松手且值改变时 `onChange` 请求提交；双滑块回调收到新的 `[下限, 上限]`。取消或父级拒绝提交会恢复已接受值。`showValue` 显示数值，`disabled` 或 `readOnly` 阻止修改。
- 双滑块用原生触摸视图，不是两个原生 `slider`。请在外部提供可见标签。拖动任一端点，不能越过另一端；重合时向左拖动下限、向右拖动上限。默认每次按下时通过 `wx.createSelectorQuery` 测量轨道；无法测量时不提交。也可传 `trackWidth={220}` 固定滑动距离为 220px，容器需另留左右各 22px 触控空间。
- 两种模式均要求 `min < max`，正数 `step` 能整除跨度。最多支持 15 位小数，缩放后的端点与跨度须为安全整数，步数不超过 2,147,483,647；不合法的配置抛出 `RangeError`。

## Props

| Prop        | 类型      | 默认值      | 描述                     |
| ----------- | --------- | ----------- | ------------------------ |
| `value`     | `number`  | `0`         | 当前值                   |
| `min`       | `number`  | `0`         | 最小值                   |
| `max`       | `number`  | `100`       | 最大值                   |
| `step`      | `number`  | `1`         | 步进                     |
| `ariaLabel` | `string`  | `undefined` | 滑块输入控件的无障碍名称 |
| `disabled`  | `boolean` | `false`     | 禁用                     |
