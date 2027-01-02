# Rate 评分

## 演示

<FormComponentDemo example="rate" locale="zh" />

## 微信小程序 React {#weapp-react}

[微信 React](/guide/installation#weapp-react) 的 `VRate` 默认点选整星。`allowHalf` 开启半星，点每颗星的左半边选半分，右半边选整分。重复点按当前分值会清零，`allowClear={false}` 可关闭。点选不需要宿主插件。

```tsx
import { VRate } from '@varo-ui/react'
import { useState } from 'react'

export function ReviewScore() {
  const [score, setScore] = useState(3.5)
  return <VRate allowHalf swipeable value={score} onChange={setScore} />
}
```

- `swipeable` 需要[宿主插件](/guide/installation#weapp-react-hosts)。横滑时用 `wx.createSelectorQuery` 测量星星的位置并预览分值，松手且分值改变时才触发一次 `onChange(score)`。拖回原值不会清零；纵向滚动、取消或测量失败不提交。
- `value` 受控，`defaultValue` 只设置初值。`disabled` 和 `readOnly` 均禁止修改。`<VRate readOnly value={4.25} />` 按实际比例显示小数，不会取整或舍入到半星。
- `scoreLabel(score, selected)` 可自定义分值文本，包括半分。配合评价输入见[商品评价 Block](/components/review-card#retail-reviews)。

## 自定义数量

通过 `count` 控制评分图标数量。

## Props

| Prop         | 类型      | 默认值  | 描述                 |
| ------------ | --------- | ------- | -------------------- |
| `value`      | `number`  | `0`     | 当前评分             |
| `count`      | `number`  | `5`     | 图标数量             |
| `allowClear` | `boolean` | `true`  | 再次点击当前值时清空 |
| `disabled`   | `boolean` | `false` | 禁用                 |
| `readonly`   | `boolean` | `false` | 只读                 |
