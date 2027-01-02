# Textarea

## Demo

<FormComponentDemo example="textarea" locale="en" />

## React on WeChat {#weapp-react}

Import `VTextarea` from `@varo-ui/react` or install it with `varo add --target weapp-react textarea`. Register [varoReactHosts()](/en/guide/installation#weapp-react-hosts).

```tsx
import { VTextarea } from '@varo-ui/react'

export function Note() {
  return <VTextarea label="Meeting notes" rows={3} maxLength={100} showWordLimit clearable />
}
```

`confirmType` defaults to `return` for newlines. Choose `send`, `search`, `next`, `go` or `done` and handle confirmation with `onConfirm` for an action key. `adjustPosition`, `cursorSpacing`, `confirmHold`, `holdKeyboard` and `onKeyboardHeightChange` follow [VInput](/en/components/input#weapp-react). `onLineChange` reports line changes; its `height` describes the text, not the keyboard.

## Props

Textarea reuses the `VInput` props and sets `type="textarea"` internally.

| Prop          | Type               | Default | Description         |
| ------------- | ------------------ | ------- | ------------------- |
| `value`       | `string \| number` | `''`    | Current value       |
| `placeholder` | `string`           | `''`    | Placeholder         |
| `disabled`    | `boolean`          | `false` | Disable textarea    |
| `readonly`    | `boolean`          | `false` | Readonly state      |
| `clearable`   | `boolean`          | `false` | Show a clear button |

## Events

DOM event types below describe H5 only. Native SFCs use host events, not browser `FocusEvent` / `MouseEvent`; follow the installed SFC contract.

| Event          | Payload      | Description         |
| -------------- | ------------ | ------------------- |
| `update:value` | `string`     | Value changed       |
| `input`        | `string`     | Input value changed |
| `focus`        | `FocusEvent` | Textarea focused    |
| `blur`         | `FocusEvent` | Textarea blurred    |
| `clear`        | `MouseEvent` | Clear value         |
