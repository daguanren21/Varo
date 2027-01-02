# Pagination

## Demo

<PlatformTabsDemo example="pagination" locale="en" />

## React on WeChat {#weapp-react}

Load global styles as described in [React on WeChat](/en/guide/installation#weapp-react). `varo add --target weapp-react pagination` installs the component and hook. For just the logic, run `varo add --target weapp-react hooks/use-pagination` and import from `src/hooks/use-pagination`. With npm:

```tsx
import type { PaginationInstance } from '@varo-ui/react'
import { VPagination } from '@varo-ui/react'
import { Button } from '@weapp-vite/react'
import { useRef, useState } from 'react'

export function Results() {
  const [page, setPage] = useState(1)
  const pager = useRef<PaginationInstance>(null)
  return (
    <>
      <VPagination ref={pager} pageCount={40} value={page} onChange={setPage} />
      <Button disabled={page === 1} onTap={() => pager.current?.goTo(1)}>First page</Button>
    </>
  )
}
```

For custom controls, import `usePagination` from `@varo-ui/react/hooks` and call `usePagination({ pageCount, defaultValue: 1 })`. It returns `page`, `pageCount`, `canPrev`, `canNext` and the same stable methods as the component ref: `prev()`, `next()` and `goTo(page)`. Pages start at 1.

- The parent owns `value`, even when it falls outside the page range. Without `value`, `defaultValue` initializes the page once. A shrinking page count clamps the local page, or sets it to `0` when no pages are available. These adjustments do not call `onChange`.
- The component and hook ignore navigation when `disabled` or `readOnly`, and skip current or invalid targets. `beforeChange(next, current)` can return a boolean or `Promise<boolean>`. Only approval calls `onChange(next)`. A `false` result, thrown error or rejected promise calls `onReject(next, error?)`.
- The last accepted page stays visible while approval is pending. A newer valid request, a page count change, switching controlled mode or unmounting invalidates the pending request.

## Basic Usage

```vue
<script setup lang="ts">
import { VPagination } from '@varo-ui/h5'
import { shallowRef } from 'vue'

const page = shallowRef(2)
</script>

<template>
  <VPagination v-model="page" :page-count="5" />
  <VPagination v-model="page" :page-count="5" mode="simple" />
</template>
```

## Large page counts and narrow screens

In normal mode, both H5 and native show at most five page positions, including ellipses, while retaining the first, last, and valid current page. Page 20 of 40 displays `1 … 20 … 40`; page 40 displays `1 … 38 39 40`. Ellipses are noninteractive and never enter the tab order. Previous and next controls remain visible; the default labels fit alongside the page numbers on a 320px page without horizontal scrolling.

```vue
<VPagination v-model="page" :page-count="40" />
```

Initialize `page` to `20` to see the middle window. The window is fixed and needs no extra configuration; its generation cost does not grow with the total page count. `mode="simple"` continues to show current page / total pages. For localized navigation text, keep labels concise or allow them to wrap.

Native consumers import the installed source and use the same props and single-value events:

```vue
<script setup lang="ts">
import { shallowRef } from 'wevu'
import VPagination from '@/components/ui/v-pagination.vue'

const page = shallowRef(20)
</script>

<template>
  <VPagination :model-value="page" :page-count="40" @update:model-value="page = $event" />
</template>
```

`pageCount` should be a nonnegative safe integer; `0` means there are no available pages. A request emits `update:modelValue` followed by `change` only when its target is an available integer page different from the current page. Clicking the current page, an unavailable navigation control, or an ellipsis emits no state events. The component does not rewrite the external current page; the parent accepts updates.

## Props

| Prop            | Type                  | Default                         | Description                                     |
| --------------- | --------------------- | ------------------------------- | ----------------------------------------------- |
| `modelValue`    | `number`              | `1`                             | Current page                                    |
| `pageCount`     | `number`              | `1`                             | Total page count                                |
| `mode`          | `'multi' \| 'simple'` | `'multi'`                       | Pagination mode                                 |
| `prevText`      | `string`              | `'上一页'`                      | Previous button text                            |
| `nextText`      | `string`              | `'下一页'`                      | Next button text                                |
| `ariaLabel`     | `string`              | `'分页'`                        | Accessible name for pagination navigation       |
| `itemAriaLabel` | `string`              | `'第 {page} 页，共 {total} 页'` | Page label template with `{page}` and `{total}` |

## Events

| Event               | Payload  | Description  |
| ------------------- | -------- | ------------ |
| `update:modelValue` | `number` | Page changed |
| `change`            | `number` | Page changed |
