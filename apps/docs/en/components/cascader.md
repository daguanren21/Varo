# Cascader

## Demo

<FormComponentDemo example="cascader" locale="en" />

## Props

| Prop          | Type                      | Default     | Description                     |
| ------------- | ------------------------- | ----------- | ------------------------------- |
| `visible`     | `boolean`                 | `false`     | Whether the cascader is visible |
| `value`       | `Array<string \| number>` | `[]`        | Selected path                   |
| `options`     | `CascaderOption[]`        | `[]`        | Cascader options                |
| `title`       | `string`                  | `undefined` | Header title                    |
| `confirmText` | `string`                  | `'Confirm'` | Confirm button text             |
| `cancelText`  | `string`                  | `'Cancel'`  | Cancel button text              |

## Events

| Event            | Payload                      | Description           |
| ---------------- | ---------------------------- | --------------------- |
| `update:value`   | `Array<string \| number>`    | Selected path changed |
| `update:visible` | `boolean`                    | Visibility changed    |
| `change`         | `{ value, labels, options }` | Selection changed     |
| `confirm`        | `{ value, labels, options }` | Click confirm         |
| `cancel`         | `void`                       | Click cancel          |

## React for WeChat mini programs {#weapp-react}

`VCascader` displays an inline panel for choosing and confirming a path. These APIs are for the experimental `weapp-react` target only. Use [VTreeSelect](/en/components/tree-select) for direct multiple choice across categories.

Enable dynamic rendering and load global styles as described in the [installation guide](/en/guide/installation#weapp-react). Search uses the built-in `Input` and needs no host plugin.

- npm: import from `@varo-ui/react` and load `@varo-ui/react/style.css` in `src/app.css`.
- Editable source: run `pnpm dlx @varo-ui/cli add --target weapp-react cascader button utils/react-page` and install the dependencies reported by the CLI. Import from `src/components/ui/cascader.tsx` and `src/components/ui/button.tsx`. Load `./styles/varo.css` before the installed `./styles/varo-*.css` files instead of loading the package stylesheet.

### Search cities and load districts on demand

Save this as the page's `view.tsx` and [register the page](/en/guide/installation#weapp-react-page) with `Page(createReactPage(Destination))`. Search for Hangzhou, tap Zhejiang / Hangzhou, choose Xihu and confirm. Reopen the panel to search the loaded districts directly.

```tsx
import type { CascaderLoadContext } from '@varo-ui/react'
import { VButton, VCascader } from '@varo-ui/react'
import { useState } from 'react'

const options = [{
  label: 'Zhejiang',
  value: 'zj',
  children: [
    { label: 'Hangzhou', value: 'hz', hasChildren: true },
    { label: 'Ningbo', value: 'nb', hasChildren: true },
  ],
}]
const districts: Record<string, string[]> = { hz: ['Xihu', 'Gongshu'], nb: ['Haishu', 'Yinzhou'] }

async function loadChildren({ path }: CascaderLoadContext) {
  return districts[path[1]].map(label => ({ label, value: label }))
}

export function Destination() {
  const [visible, setVisible] = useState(true)
  const [title, setTitle] = useState('Choose a destination')
  return (
    <>
      {!visible && <VButton onClick={() => setVisible(true)}>{title}</VButton>}
      <VCascader
        options={options}
        title="Destination"
        visible={visible}
        onVisibleChange={setVisible}
        searchable
        searchPlaceholder="Search cities or loaded districts"
        loadChildren={loadChildren}
        onConfirm={({ labels }) => setTitle(labels.join(' / '))}
      />
    </>
  )
}
```

### React selection and loading rules

- Pass `options: readonly CascaderOption[]`. Each entry has `label: string`, `value: string | number` and optional `disabled`, `children` and `hasChildren`. Keys must be unique among siblings but may repeat under different parents. `value` / `defaultValue` holds root-to-leaf keys. `visible` / `defaultVisible` controls the panel, initially closed. Omit controlled props to use local state.
- Edits emit `onDraftChange({ value, labels, options })`. Only complete, enabled leaf paths can be confirmed. Confirmation calls `onChange(value)` only for a changed path, then `onConfirm({ value, labels, options })` and `onVisibleChange(false)`. Cancel discards edits, calls `onCancel()` and requests closure. `disabled` and `readOnly` block editing, searching, loading and confirmation, but not cancellation.
- `searchable` is off by default. Search matches loaded labels case-insensitively and ignores surrounding whitespace. Results display the full path. Search does not descend into disabled branches or request data to find matches. Editing the input or tapping Clear calls `onSearch(query)`. While searching, the previous path cannot be confirmed. Tapping a result returns to the hierarchy and opens the next level for a branch.
- `loadChildren({ level, option, path })` returns `Promise<readonly CascaderOption[]>`. `level` is the zero-based level being requested, and `path` contains its parent keys. Empty root options trigger `{ level: 0, path: [] }`. For a lazy branch, set `hasChildren: true` and omit `children`; explicit `children: []` means loaded. A declared branch that returns no children stays unconfirmable and does not repeatedly reload.
- Failure keeps the current level, offers retry and calls `onLoadError({ level, option, path, error })`. Leaving a branch, replacing the source or loader, locking, closing or unmounting invalidates pending responses and errors. The component does not cancel the underlying transport. Keep `loadChildren` and `options` references stable. Replacing a nonempty source array clears cached children and revalidates the path; missing or disabled descendants cannot be confirmed.
- Override labels with `title`, `placeholder`, `searchPlaceholder`, `emptyText`, `loadingText`, `errorText`, `retryText`, `confirmText` and `cancelText`. `id`, `className` and `style` apply to the panel root.
