# Popup

## Demo

<PlatformTabsDemo example="popup" locale="en" />

## Basic Usage

```vue
<script setup lang="ts">
import { ref } from 'vue'

const visible = ref(false)
</script>

<template>
  <VButton @click="visible = true">
    Open popup
  </VButton>
  <VPopup v-model:visible="visible" position="bottom" round closeable>
    <div class="popup-body">
      Popup content
    </div>
  </VPopup>
</template>
```

## Positions

```vue
<template>
  <VPopup v-model:visible="visible" position="top" />
  <VPopup v-model:visible="visible" position="bottom" />
  <VPopup v-model:visible="visible" position="left" />
  <VPopup v-model:visible="visible" position="right" />
  <VPopup v-model:visible="visible" position="center" />
</template>
```

## Close Button

`closeIcon` accepts a supported built-in `VIcon` name such as `close`, `back`, `check`, or `chevron-left`; it defaults to `close`. Use the `#closeIcon` slot for a custom icon component or custom graphic content.

```vue
<template>
  <VPopup v-model:visible="visible" closeable close-icon="back" />

  <VPopup v-model:visible="customVisible" closeable>
    <template #closeIcon>
      <VIcon name="check" />
    </template>
  </VPopup>
</template>
```

## Props

| Prop                  | Type                                                           | Default       | Description                             |
| --------------------- | -------------------------------------------------------------- | ------------- | --------------------------------------- |
| `visible`             | `boolean \| undefined`                                         | `undefined`   | Controlled visibility                   |
| `defaultVisible`      | `boolean`                                                      | `false`       | Initial uncontrolled visibility         |
| `disabled`            | `boolean \| undefined`                                         | `undefined`   | Disable internal visibility changes     |
| `position`            | `'center' \| 'top' \| 'bottom' \| 'left' \| 'right'`           | `'bottom'`    | Popup placement                         |
| `overlay`             | `boolean`                                                      | `true`        | Render overlay                          |
| `closeable`           | `boolean`                                                      | `false`       | Render close button                     |
| `closeIcon`           | `string`                                                       | `'close'`     | Supported built-in `VIcon` name         |
| `closeIconPosition`   | `'top-left' \| 'top-right' \| 'bottom-left' \| 'bottom-right'` | `'top-right'` | Close button position marker            |
| `round`               | `boolean`                                                      | `false`       | Rounded content marker                  |
| `safeAreaInsetBottom` | `boolean`                                                      | `false`       | Bottom safe-area marker                 |
| `lockScroll`          | `boolean`                                                      | `false`       | Lock body scroll while visible          |
| `closeOnClickOverlay` | `boolean`                                                      | `true`        | Close on overlay click                  |
| `zIndex`              | `number \| string`                                             | `undefined`   | Popup z-index                           |
| `duration`            | `number \| string`                                             | `undefined`   | Animation duration; numbers are seconds |
| `destroyOnClose`      | `boolean`                                                      | `true`        | Destroy content when closed             |

## Events

| Event            | Payload   | Description           |
| ---------------- | --------- | --------------------- |
| `update:visible` | `boolean` | Controlled sync event |
| `visibleChange`  | `boolean` | Visibility changed    |
| `close`          | `void`    | Close requested       |
| `clickOverlay`   | `void`    | Overlay clicked       |

## Slots

| Slot        | Description                                                 |
| ----------- | ----------------------------------------------------------- |
| `default`   | Popup content                                               |
| `closeIcon` | Custom close icon content that replaces the default `VIcon` |

## WeChat React {#weapp-react}

Control `VPopup` with `visible` or initialize it with `defaultVisible`. `PopupInstance` methods `open()`, `close()` and `toggle()` follow the same [approval rules](/en/guide/installation#weapp-react-change-guard) as taps. An approved close emits `onVisibleChange(false)` before `onClose()`. Prop updates emit neither event. `destroyOnClose` defaults to `true`; setting it to `false` keeps child state and subscriptions mounted while hidden.

::: info Primitives
`PopupRoot` uses `usePopupRoot` to manage visibility, overlay clicks, and closing with `Escape`. UI packages expose the components with Varo styling.
:::
