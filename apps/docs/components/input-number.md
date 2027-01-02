# InputNumber 数字输入框

## 演示

<FormComponentDemo example="input-number" locale="zh" />

H5 默认最小宽度为 128px，小程序端为 146px。小程序的加减按钮和数值输入区均保留至少 44px 的触控高度。需要铺满容器时，可通过 `class` 或父级布局设置宽度。

## 步进与精度

通过 `step` 控制步进，通过 `precision` 控制小数精度。

Wevu 小程序端在失焦时提交数值：编辑时保留输入文本，提交后按 `min`、`max` 和 `precision` 归一化显示。即使归一化后的数值未改变，也会纠正越界文本；不会重复触发 `update:value` 或 `change`。

H5 在输入时更新数值，失焦后将显示文本调整为已接受的数值，避免越界文本与实际筛选值不一致。

## 微信小程序 React {#weapp-react}

[微信 React](/guide/installation#weapp-react) 使用 `value` 或 `defaultValue`，有效输入通过 `onChange(number)` 请求更新。删除最后一位时暂时清空输入框，用上次接受的数值作提示，不提交 `0`。继续输入会替换旧值；要设为零，请显式输入 `0`。收到 `change`、`blur` 或 `confirm` 时结束空白编辑，后两种事件需要[宿主插件](/guide/installation#weapp-react-hosts)。参见[订单金额筛选](/blocks/order-filter#order-filter-react)。

```tsx
import { VInputNumber } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

export function Quantity({ stock }: { stock: number }) {
  const [quantity, setQuantity] = useState(0)
  const [error, setError] = useState('')
  return (
    <>
      <VInputNumber
        longPress
        min={0}
        precision={0}
        value={quantity}
        beforeChange={async next => next <= stock}
        onChange={(next) => { setQuantity(next); setError('') }}
        onReject={() => setError(`库存不足，最多可选 ${stock} 件`)}
      />
      {error && <Text>{error}</Text>}
    </>
  )
}
```

- 普通点按、输入和校验无需插件。`longPress` 需要宿主插件；按住加减键 500ms 开始步进，每步被接受后再等 150ms。松手、滑走、取消、校验被拒或到达边界时停止，不追加一次点按。受控模式需由父级回写 `value` 才会继续。
- `beforeChange(next, current)` 收到经范围和精度处理后的新值及当前值，返回 `boolean` 或 `Promise<boolean>`。仅 `true` 放行；`false`、抛错或 Promise 拒绝都保留原值，并调用 `onReject(next, error?)`。同值不校验、不触发 `onChange`。
- 同一候选值等待确认时，重复点按只校验一次。不同的新输入会取代旧请求。外部改值、切换受控模式、修改范围、精度或步进、`disabled`、`readOnly`、卸载均使待处理的结果失效，不触发 `onChange` 或 `onReject`。
- 长按首次步进时会发起独立校验。松手或取消手势会丢弃长按中尚未通过的步进，但不会取消应用已发出的网络请求。

## Props

| Prop                | 类型      | 默认值             | 描述                   |
| ------------------- | --------- | ------------------ | ---------------------- |
| `decreaseAriaLabel` | `string`  | `'Decrease value'` | 减少按钮的可访问名称   |
| `increaseAriaLabel` | `string`  | `'Increase value'` | 增加按钮的可访问名称   |
| `inputAriaLabel`    | `string`  | `'Numeric value'`  | 数值输入框的可访问名称 |
| `value`             | `number`  | `0`                | 当前值                 |
| `min`               | `number`  | `-Infinity`        | 最小值                 |
| `max`               | `number`  | `Infinity`         | 最大值                 |
| `step`              | `number`  | `1`                | 步进                   |
| `precision`         | `number`  | `undefined`        | 小数精度               |
| `disabled`          | `boolean` | `false`            | 禁用                   |
| `readonly`          | `boolean` | `false`            | 只读                   |
