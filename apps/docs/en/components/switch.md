# Switch

`VSwitch` is a low-level boolean toggle for settings and form fields.

## Demo

<FormComponentDemo example="switch" locale="en" />

::: info Motion
The thumb moves over 180ms and can reverse direction. Holding the control slightly stretches it along its travel direction. On release or rapid reversal, the animation continues from its current visual state toward the new position. With reduced motion enabled, the thumb changes position immediately.
:::

## React on WeChat {#weapp-react}

Follow the [React setup guide](/en/guide/installation#weapp-react) and import `VSwitch` from `@varo-ui/react` or the local `src/components/ui/switch`. Pass `label` to make the wrapped text and switch one tap target. Omit it for the switch alone.

```tsx
<VSwitch
  label="Show unpacked items only"
  checked={pendingOnly}
  onChange={setPendingOnly}
  size="sm"
  tone="success"
  classNames={{ track: 'filter-track', label: 'filter-label' }}
/>
```

Use `checked` for a controlled value or `defaultChecked` for an initial local value. `disabled`, `readOnly` and `loading` lock both label and switch. For multiple settings, see [Settings Panel](/en/blocks/application-blocks#settings-panel-react).

### Confirming a change {#change-guard}

Use a `SwitchInstance` ref. `ref.current?.toggle()` requests the opposite state; `toggle(true)` or `toggle(false)` requests a specific state. The method returns no success flag. A controlled switch displays the new state only after its parent updates `checked`.

- Taps and `toggle` share the optional `beforeChange(next, current)` check. Both arguments are booleans. Return `true` or a promise resolving to `true` to allow `onChange(next)`. Returning `false`, throwing or rejecting keeps the current value and calls `onReject(next, error?)`.
- Locked controls and unchanged values skip the check and callbacks. Duplicate requests share one pending check. Changing the external value or controlled mode, locking or unmounting discards pending results without calling either callback.

## Props

All three renderers support `size`, `tone` and `classNames`. `tone` colors the track and loading indicator only when checked.

Use `classNames` to add classes to `root`, `track`, `thumb` and `spinner`, plus `label` on React. The spinner renders only while loading, and the label only when supplied. If root utilities conflict, `class` (H5) or `className` (Wevu and React) takes precedence over `classNames.root`.

| Prop         | Type                                 | Default     | Description                  |
| ------------ | ------------------------------------ | ----------- | ---------------------------- |
| `modelValue` | `boolean`                            | `false`     | Current value                |
| `disabled`   | `boolean`                            | `false`     | Disabled state               |
| `loading`    | `boolean`                            | `false`     | Loading and blocks toggling  |
| `readonly`   | `boolean`                            | `false`     | Readonly but still focusable |
| `size`       | `'sm' \| 'md' \| 'lg'`               | `'md'`      | Control size                 |
| `tone`       | `'primary' \| 'success' \| 'danger'` | `'primary'` | Checked color                |
| `classNames` | Optional `ClassValue` per part       | —           | Additional classes by part   |

## Events

| Event               | Payload   | Description   |
| ------------------- | --------- | ------------- |
| `update:modelValue` | `boolean` | Value updated |
| `change`            | `boolean` | Value changed |
