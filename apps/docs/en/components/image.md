# Image

## Demo

<PlatformTabsDemo example="image" locale="en" />

## React on WeChat {#weapp-react}

`VImage` requires [varoReactHosts()](/en/guide/installation#weapp-react-hosts). Use `onClick` to select a thumbnail and open [VImagePreview](/en/components/image-preview). A thumbnail can be cropped; the preview fits the entire image without stretching it.

## Basic Usage

```vue
<template>
  <VImage src="/logo.png" width="96" height="96" fit="cover" radius="12px" />
</template>
```

## Fit Modes

```vue
<template>
  <VImage src="/logo.png" width="96" height="96" fit="contain" />
  <VImage src="/logo.png" width="96" height="96" fit="cover" />
  <VImage src="/logo.png" width="96" height="96" fit="fill" />
</template>
```

## Round Image

```vue
<template>
  <VImage src="/logo.png" width="72" height="72" round />
</template>
```

## Loading and Error

```vue
<template>
  <VImage src="/not-found.png" width="96" height="96" error-text="Load failed" />
</template>
```

## Props

| Prop          | Type                                                       | Default     | Description                             |
| ------------- | ---------------------------------------------------------- | ----------- | --------------------------------------- |
| `src`         | `string`                                                   | `undefined` | Image source                            |
| `alt`         | `string`                                                   | `''`        | Alternative text                        |
| `width`       | `number \| string`                                         | `undefined` | Container width                         |
| `height`      | `number \| string`                                         | `undefined` | Container height                        |
| `fit`         | `'contain' \| 'cover' \| 'fill' \| 'none' \| 'scale-down'` | `'fill'`    | Object fit mode                         |
| `position`    | `string`                                                   | `'center'`  | `object-position`                       |
| `radius`      | `number \| string`                                         | `undefined` | Border radius                           |
| `round`       | `boolean`                                                  | `false`     | Render as a circle                      |
| `lazyLoad`    | `boolean`                                                  | `false`     | Use the browser's built-in lazy loading |
| `showLoading` | `boolean`                                                  | `true`      | Show loading placeholder                |
| `showError`   | `boolean`                                                  | `true`      | Show error placeholder                  |
| `loadingText` | `string`                                                   | `''`        | Loading placeholder text                |
| `errorText`   | `string`                                                   | `''`        | Error placeholder text                  |
| `draggable`   | `boolean \| undefined`                                     | `undefined` | Image draggable flag                    |

## Events

The DOM event types below describe H5 only. Native Wevu SFCs use host image/click events, not browser `Event` / `MouseEvent` objects.

| Event   | Payload      | Description             |
| ------- | ------------ | ----------------------- |
| `load`  | `Event`      | Image loaded            |
| `error` | `Event`      | Image failed to load    |
| `click` | `MouseEvent` | Image container clicked |

## Slots

| Slot      | Description                |
| --------- | -------------------------- |
| `loading` | Custom loading placeholder |
| `error`   | Custom error placeholder   |

::: info Primitives
The H5 `ImageRoot` Parts API comes from `@varo-ui/h5/primitives`; `@varo-ui/headless` provides shared state contracts only. Native `VImage` is a Wevu SFC from Registry or `@varo-ui/weapp`. The target compiler processes it; it is not equivalent to Vue Parts.
:::
