# Input

## Demo

<PlatformTabsDemo example="input" locale="en" />

## React on WeChat {#weapp-react}

Basic input needs no host extension. The keyboard and length options below require [varoReactHosts()](/en/guide/installation#weapp-react-hosts). Install editable source with `varo add --target weapp-react input` and import from `src/components/ui/input`, or use npm:

```tsx
import { VInput } from '@varo-ui/react'
import { useState } from 'react'

export function ItemName({ save }: { save: (name: string) => void }) {
  const [name, setName] = useState('')
  return (
    <VInput
      label="Item name"
      ariaLabel="Item name"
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

- Use `value` for controlled input or `defaultValue` for uncontrolled input. `onChange` receives a string. `onInput`, `onFocus`, `onBlur`, `onClear`, and `onConfirm` receive mini-program host events with `detail`. `disabled` and `readOnly` block edits, clearing, and keyboard confirmation.
- `confirmType` accepts `done`, `search`, `send`, `next`, and `go`. Use `autoFocus` to request initial focus and `focus` for later changes. WeChat controls the keyboard and focus behavior.
- `adjustPosition` defaults to `true` and lets WeChat move the page when the keyboard appears. `cursorSpacing` requests a gap between the cursor and keyboard in px (finite, non-negative, default `0`). `confirmHold` requests that the keyboard stay open after confirmation. `holdKeyboard` requests that it stay open when tapping elsewhere while focused. Both default to `false`.
- `onKeyboardHeightChange(event)` receives the native control event with `height` and `duration` in `event.detail`. Reports can repeat without triggering `onChange`. For page layout, use [useKeyboardHeight](/en/guide/installation#weapp-react-keyboard) and avoid compensating for automatic page movement twice. Check actual keyboard positioning on a phone.
- `maxLength` limits edits. Like `VTextarea`, `showWordLimit` counts UTF-16 units without splitting surrogate pairs. `0` prevents new characters and `-1` removes the limit. Use `invalid` and `errorMessage` for validation.
- `password` or `type="password"` enables native visual masking, not encryption. Keep sensitive values out of logs and persistent storage.

Password masking requires [varoReactHosts()](/en/guide/installation#weapp-react-login). See the [Login Form demo](/en/blocks/build-your-own#login-form-react) for clearing the password after submission or a request for help.

## Basic Usage

```vue
<script setup lang="ts">
import { ref } from 'vue'

const value = ref('')
</script>

<template>
  <VInput v-model:value="value" placeholder="Type here" />
  <VInput default-value="Default content" />
</template>
```

## Appearance and part styles

`variant` defaults to `outline`. Choose `filled` for a tinted background or `underline` for a bottom border. All three retain focus and validation feedback.

```vue
<template>
  <VInput variant="filled" label="Name" :class-names="{ label: 'name-label', control: 'name-field' }" />
  <VInput variant="underline" invalid error-message="Enter a name" />
</template>
```

Use `classNames` to add classes to `root`, `label`, `body`, `control`, `clear`, `wordLimit`, or `error`. H5 and Wevu also support `prefix` and `suffix`. In React, use `classNames={ { control: 'name-field' } }`. For conflicting root utilities, `className` (`class` on H5) wins. After CLI installation, edit `src/components/ui/input.variants.ts` to customize the rules.

## Clearable And Word Limit

```vue
<template>
  <VInput v-model:value="value" clearable placeholder="Type here" />
  <VInput v-model:value="value" :max-length="20" show-word-limit />
  <VInput v-model:value="value" clearable clear-trigger="always" />
</template>
```

On H5, the default `clear-trigger="focus"` keeps the clear action visible while focus is inside the input or its clear button. Use `Tab` to reach the button and `Enter` or Space to clear the value; focus then returns to the input. The button hides when focus leaves the entire control.

## Formatting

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

## Textarea

```vue
<template>
  <VInput type="textarea" :rows="3" placeholder="Notes" />
  <VInput type="textarea" :autosize="{ minRows: 2, maxRows: 5 }" />
</template>
```

## Alignment, Affixes, And State

```vue
<template>
  <VInput label="Name" placeholder="Type a name" />
  <VInput prefix-icon="Search" suffix-icon="Done" />
  <VInput align="right" value="Right aligned" />
  <VInput readonly value="Readonly content" />
  <VInput disabled value="Disabled content" />
  <VInput invalid error-message="Enter a valid value" />
</template>
```

## Props

| Prop            | Type                                                | Default     | Description                               |
| --------------- | --------------------------------------------------- | ----------- | ----------------------------------------- |
| `value`         | `string \| undefined`                               | `undefined` | Controlled value                          |
| `defaultValue`  | `string`                                            | `''`        | Initial uncontrolled value                |
| `placeholder`   | `string \| undefined`                               | `undefined` | Placeholder text                          |
| `type`          | `string`                                            | `'text'`    | Input type; `textarea` renders a textarea |
| `size`          | `'sm' \| 'md' \| 'lg'`                              | `'md'`      | Input size                                |
| `variant`       | `'outline' \| 'filled' \| 'underline'`              | `'outline'` | Input appearance                          |
| `classNames`    | `object`                                            | `undefined` | Additional classes by part                |
| `align`         | `'left' \| 'center' \| 'right'`                     | `'left'`    | Text alignment                            |
| `disabled`      | `boolean`                                           | `false`     | Disabled state                            |
| `readonly`      | `boolean`                                           | `false`     | Readonly state                            |
| `invalid`       | `boolean`                                           | `false`     | Invalid state                             |
| `clearable`     | `boolean`                                           | `false`     | Show a clear control                      |
| `clearTrigger`  | `'focus' \| 'always'`                               | `'focus'`   | When the clear control is visible         |
| `maxLength`     | `number \| string`                                  | `undefined` | Maximum input length                      |
| `showWordLimit` | `boolean`                                           | `false`     | Show word count                           |
| `formatter`     | `(value: string) => string`                         | `undefined` | Value formatter                           |
| `formatTrigger` | `'onInput' \| 'onBlur'`                             | `'onInput'` | Formatter trigger                         |
| `rows`          | `number \| string`                                  | `undefined` | Textarea rows                             |
| `autosize`      | `boolean \| { minRows?: number; maxRows?: number }` | `false`     | Textarea autosize                         |
| `label`         | `string`                                            | `undefined` | Left label                                |
| `labelWidth`    | `number \| string`                                  | `undefined` | Label width                               |
| `prefixIcon`    | `string`                                            | `undefined` | Prefix content                            |
| `suffixIcon`    | `string`                                            | `undefined` | Suffix content                            |
| `errorMessage`  | `string`                                            | `undefined` | Error message                             |

::: warning Controlled empty values on Weapp
Weapp cannot distinguish an omitted `value` from `:value="undefined"`; both use `defaultValue`. Pass `value=""` for a controlled empty value.
:::

::: info Native Weapp props
`name`, `inputId`, `className`, `customStyle`, ARIA, form, focus, cursor, and keyboard props are forwarded to the native control. H5 accepts native attrs directly.
:::

## Events

| Event          | Payload                                          | Description                                  |
| -------------- | ------------------------------------------------ | -------------------------------------------- |
| `update:value` | `string`                                         | Emitted once when a value change is accepted |
| `valueChange`  | `string`                                         | Once for the same change as `update:value`   |
| `clear`        | H5: `MouseEvent`; native: host event (`unknown`) | Once after an accepted clear                 |
| `focus`        | H5: `FocusEvent`; native: host event (`unknown`) | Focus                                        |
| `blur`         | H5: `FocusEvent`; native: host event (`unknown`) | Blur                                         |

`disabled` / `readonly` prevent input, formatting, and clearing from changing the value. Unchanged formatting, repeated values, and clearing an empty value emit no change events; clearing an empty value emits no `clear`. In controlled mode, events request a change; the parent must update `value` to change the display.

Native events are not browser DOM objects; do not rely on `MouseEvent` / `FocusEvent` methods.

## Slots

| Slot     | Description   |
| -------- | ------------- |
| `label`  | Custom label  |
| `prefix` | Custom prefix |
| `suffix` | Custom suffix |

## Data Attributes

| Attribute        | Description        |
| ---------------- | ------------------ |
| `data-size`      | Current size       |
| `data-variant`   | Current appearance |
| `data-align`     | Current alignment  |
| `data-clearable` | Clearable state    |
| `data-focused`   | Focus state        |
| `data-invalid`   | Invalid state      |
| `data-readonly`  | Readonly state     |
| `data-disabled`  | Disabled state     |
