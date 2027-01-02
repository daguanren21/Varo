# Button

## Demo

<PlatformTabsDemo example="button" locale="en" />

::: info Interaction
Buttons have a default target height of 44px and support semantic colors. Pressing a button applies a slight scale and inset shadow over 140ms. Ghost buttons stay transparent until hover or press. With reduced motion enabled, buttons do not scale.
:::

## Basic Usage

```vue
<template>
  <VButton>Default</VButton>
  <VButton tone="primary">
    Primary
  </VButton>
  <VButton tone="success">
    Success
  </VButton>
  <VButton tone="warning">
    Warning
  </VButton>
  <VButton tone="danger">
    Danger
  </VButton>
</template>
```

## Variants

```vue
<template>
  <VButton variant="solid">
    Solid
  </VButton>
  <VButton variant="outline">
    Outline
  </VButton>
  <VButton variant="ghost">
    Ghost
  </VButton>
  <VButton variant="text">
    Text action
  </VButton>
  <VButton plain>
    Plain
  </VButton>
  <VButton hairline plain>
    Hairline
  </VButton>
</template>
```

## Sizes

```vue
<template>
  <VButton size="sm">
    Small
  </VButton>
  <VButton size="md">
    Medium
  </VButton>
  <VButton size="lg">
    Large
  </VButton>
</template>
```

## Shape And Block

```vue
<template>
  <VButton shape="square">
    Square
  </VButton>
  <VButton shape="round">
    Round
  </VButton>
  <VButton block>
    Block
  </VButton>
</template>
```

## Icon And Loading

```vue
<template>
  <VButton icon="+">
    Create
  </VButton>
  <VButton icon="✓" icon-position="right">
    Done
  </VButton>
  <VButton loading>
    Submitting
  </VButton>
  <VButton loading loading-text="Saving…" />
</template>
```

## Color And Native Type

```vue
<template>
  <VButton color="#07c160">
    Custom Color
  </VButton>
  <VButton color="var(--brand-action)" foreground-color="#ffffff">
    CSS Variable Color
  </VButton>
  <VButton native-type="submit">
    Submit Form
  </VButton>
  <VButton disabled>
    Disabled
  </VButton>
</template>
```

On Weapp, put a `VButton` with `native-type="submit"` / `"reset"` inside a native `<form>` and handle `@submit` / `@reset`. [`wx://form-field-button`](https://developers.weixin.qq.com/miniprogram/dev/component/form.html#使用内置-behaviors) associates the form; no extra `@click` submission is needed.

The browser compatibility preview supports form values, submit, and reset. `tap` cancellation is verified only for mouse before touch, touch, and keyboard (including after touch). It provides no WeChat `formId` reporting and is not DevTools or device verification.

::: warning Unfixed: touch followed by a physical mouse
After touch input in a preview session, `glass-easel@1.1.0` suppresses `tap` from a physical mouse, so cancellation handlers do not run. Submit or reset actions that should be canceled can still execute, and reset clears edited fields. This sequence failed verification.
:::

## Styling individual parts

Use `classNames` to add classes to `root`, `label`, or `loadingIcon`, e.g. `:class-names="{ label: 'save-label' }"` (React: `classNames={ { label: 'save-label' } }`). H5 and Wevu also support `icon`. H5 wraps the button text in a label. Icons stay outside the label.

For conflicting root utilities, `className` (`class` on H5) wins. After CLI installation, edit `src/components/ui/button.variants.ts` to customize size, tone, and variant combinations. `plain` takes precedence and selects the outline style.

## Props

| Prop              | Type                                                           | Default     | Description                                                  |
| ----------------- | -------------------------------------------------------------- | ----------- | ------------------------------------------------------------ |
| `variant`         | `'solid' \| 'outline' \| 'ghost' \| 'text'`                    | `'solid'`   | Visual variant                                               |
| `classNames`      | `object`                                                       | `undefined` | Additional classes by part                                   |
| `tone`            | `'default' \| 'primary' \| 'success' \| 'warning' \| 'danger'` | `'primary'` | Semantic tone                                                |
| `size`            | `'sm' \| 'md' \| 'lg'`                                         | `'md'`      | Button size                                                  |
| `shape`           | `'default' \| 'square' \| 'round'`                             | `'default'` | Button shape                                                 |
| `plain`           | `boolean`                                                      | `false`     | Plain button, mapped to outline styling                      |
| `hairline`        | `boolean`                                                      | `false`     | Hairline border marker                                       |
| `block`           | `boolean`                                                      | `false`     | Fill the parent width                                        |
| `icon`            | `string`                                                       | `undefined` | Icon text or icon name for the style layer                   |
| `iconPosition`    | `'left' \| 'right'`                                            | `'left'`    | Icon position                                                |
| `loading`         | `boolean`                                                      | `false`     | Loading state, blocks clicks                                 |
| `loadingText`     | `string`                                                       | `undefined` | Replaces default content while loading                       |
| `disabled`        | `boolean`                                                      | `false`     | Disabled state                                               |
| `color`           | `string`                                                       | `undefined` | Custom button color                                          |
| `foregroundColor` | `string`                                                       | `undefined` | Required when a custom solid button color is not a hex value |
| `nativeType`      | `'button' \| 'submit' \| 'reset'`                              | `undefined` | Native button type                                           |

## Slots

| Slot      | Description                                            |
| --------- | ------------------------------------------------------ |
| `default` | Button content                                         |
| `icon`    | Custom icon content; has priority over the `icon` prop |

The Weapp default and `icon` slots use `view` containers and accept native views, images, and component content, not only text.

## Data Attributes

| Attribute       | Description            |
| --------------- | ---------------------- |
| `data-variant`  | Current visual variant |
| `data-tone`     | Current semantic tone  |
| `data-size`     | Current size           |
| `data-shape`    | Current shape          |
| `data-loading`  | Loading state          |
| `data-disabled` | Disabled state         |
| `data-plain`    | Plain state            |
| `data-hairline` | Hairline state         |
| `data-block`    | Block state            |
