# FixedNav

`VFixedNav` provides expandable shortcuts for H5 and WeChat Mini Programs (`weapp`). The WeChat renderer includes viewport positioning; H5 retains its existing behavior and lets the application own the layout.

## Demo

<PlatformTabsDemo example="fixed-nav" locale="en" />

The H5 demo uses **Actions** to show **Share**, **Favorite** (badge `3`), and **Support**. In the Mini Program demo, use **Quick actions** to choose a shortcut and **Move to left** or **Move to right** to change its position.

## H5 usage

```vue
<script setup lang="ts">
import { VFixedNav } from '@varo-ui/h5'
import { ref } from 'vue'

const visible = ref(true)
const selected = ref('')
const navList = [
  { id: 'share', text: 'Share' },
  { id: 'favorite', text: 'Favorite', num: 3 },
  { id: 'support', text: 'Support' },
]

function selectItem(item: { text: string }) {
  selected.value = item.text
  visible.value = false
}
</script>

<template>
  <VFixedNav v-model:visible="visible" :nav-list="navList" active-text="Actions" @select="selectItem" />
  <p v-if="selected">
    Selected: {{ selected }}
  </p>
</template>
```

## WeChat Mini Program usage

Install the `fixed-nav` Registry item and import the native SFC. Load `varo.css` and `varo-fixed-nav.css` through the [global style entry](/en/guide/shadcn-mode#register-managed-global-styles).

```bash
pnpm dlx @varo-ui/cli add --target weapp fixed-nav
```

You can also import `VFixedNav` from `@varo-ui/weapp`. Follow the [installation guide](/en/guide/installation) to load the native package stylesheet.

```vue
<script setup lang="ts">
import type { FixedNavItem } from '@/components/ui/fixed-nav.types'
import { shallowRef } from 'wevu'
import VFixedNav from '@/components/ui/v-fixed-nav.vue'

const visible = shallowRef(false)
const selected = shallowRef('')
const navList: FixedNavItem[] = [
  { id: 'orders', text: 'Orders' },
  { id: 'messages', text: 'Messages', num: 2 },
  { id: 'help', text: 'Help', num: 0 },
]

function selectItem([item]: [FixedNavItem, number]) {
  selected.value = item.text
  visible.value = false
}
</script>

<template>
  <VFixedNav v-model:visible="visible" :nav-list="navList" active-text="Quick actions" @select="selectItem" />
  <text>{{ selected }}</text>
</template>
```

The native component is fixed to the viewport's lower-left or lower-right corner. CSS adds the host's safe-area inset to the base offset and falls back to the base offset when the inset is unavailable. The component cannot infer a custom app tab bar's height. Reserve space for that bar in your app and, if needed, mount FixedNav outside ancestors that create a stacking context or apply a transform.

## Props

| Prop             | Type                | Default     | Description                               |
| ---------------- | ------------------- | ----------- | ----------------------------------------- |
| `visible`        | `boolean`           | `undefined` | Controlled state; explicit `false` closes |
| `defaultVisible` | `boolean`           | `false`     | Initial uncontrolled state                |
| `navList`        | `FixedNavItem[]`    | `[]`        | Navigation actions                        |
| `position`       | `'left' \| 'right'` | `'right'`   | Floating position                         |
| `activeText`     | `string`            | `'导航'`    | Trigger text                              |

When `visible` is omitted (`null` at native initialization), the component starts with `defaultVisible`. In controlled mode, the parent updates `visible`.

`FixedNavItem` requires `text: string` and accepts optional `id: string | number`, `icon: string` (icon text), and `num: number | string` (badge). If supplied, IDs must be unique within the list. Numeric `0` displays as a badge.

## Events

| Event            | Payload                                              | Description                        |
| ---------------- | ---------------------------------------------------- | ---------------------------------- |
| `update:visible` | `boolean`                                            | Request to expand or collapse      |
| `visibleChange`  | `boolean`                                            | Emitted after `update:visible`     |
| `select`         | H5: `(item, index)`; Wevu: one `[item, index]` tuple | Selected item and zero-based index |

Selecting an item does not navigate or close the list. Handle the action in the parent and set `visible` to `false` if the list should close.

## WeChat Mini Program React

Load global styles as described in [React setup](/en/guide/installation#weapp-react). The trigger remains fixed by default. Register [varoReactHosts()](/en/guide/installation#weapp-react-hosts) once for `draggable`. For editable source run `varo add --target weapp-react fixed-nav` and import from `src/components/ui/fixed-nav`. npm example:

```tsx
import { VFixedNav } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

export function Shortcuts() {
  const [open, setOpen] = useState(false)
  const [place, choose] = useState('East')
  return (
    <>
      <Text>{place}</Text>
      <VFixedNav
        draggable
        activeText="Place"
        visible={open}
        onVisibleChange={setOpen}
        navList={[{ text: 'East' }, { text: 'West' }]}
        onSelect={(item) => { choose(item.text); setOpen(false) }}
      />
    </>
  )
}
```

`visible` / `defaultVisible` control expansion. `onSelect(item, index)` only reports selection. `disabled` disables the trigger, actions and dragging. `id`, `className` and `style` apply to the root.

In draggable mode `position` sets the initial side. Drag the 88 × 44 px trigger and release to dock to the nearest left or right edge without toggling the list. Set `snap={false}` for free placement. `dragPosition`, `defaultDragPosition` and `onDragPositionChange` follow [Drag](/en/components/drag)'s controlled position, uncontrolled initial position and release callback, independently of expansion.

Default bounds use the [`createReactPage`](/en/guide/installation#weapp-react-page) window with 12 px on the sides and top and 72 px below. Set `dragBounds` to `{ left, right, top, bottom }` in viewport px for the trigger's top-left corner to skip the window subscription. Use a short label, avoid transformed ancestors and reserve space for custom bars and safe areas as needed.
