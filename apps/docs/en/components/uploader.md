# Uploader

Use `VUploader` to [select temporary chat files](/en/guide/installation#weapp-react) on WeChat React. For album, camera, thumbnails and full-screen preview, use [VImagePicker](/en/components/image-picker). The `accept` prop applies only to H5.

## WeChat React: selection and manual upload

Complete [React setup](/en/guide/installation#weapp-react). For editable source, run `pnpm dlx @varo-ui/cli add --target weapp-react uploader`. By default `wx.chooseMessageFile` returns temporary files. The component does not read their contents, send requests or persist anything.

```tsx
import type { UploaderAdapter, UploaderFile } from '@varo-ui/react'
import { VUploader } from '@varo-ui/react'
import { useState } from 'react'

export function Attachments({ upload }: { upload?: UploaderAdapter }) {
  const [files, setFiles] = useState<UploaderFile[]>([])
  return (
    <VUploader
      value={files}
      onChange={setFiles}
      multiple
      maxCount={3}
      extension={['pdf', 'txt']}
      upload={upload}
    />
  )
}
```

- `value` / `defaultValue` own the selection. `onChange(files)` requests additions or removals only. A controlled owner may decline. `onDelete(file, index)` precedes a removal request. Set `fileType` to `all`, `image`, `video` or `file`; `extension` requires `file`. A custom `chooseFiles({ count, type, extension })` resolves to files or `null` for cancellation. No additions call `onCancel`; selection failures call `onError`.
- Without `upload`, supply your own `status` and `progress`. A stable `upload(file, onProgress)` enables a manual action per file; selection never starts a task. Return `{ promise, abort }`. Resolve `promise` only after confirming success. Rejection or a synchronous throw enables retry. Use a non-throwing `abort()` to stop the actual transfer. The app owns endpoints, credentials, validation, response parsing and storage.
- With an adapter, identity uses `id`, otherwise temporary `path`, otherwise `name` and `size`. New selections skip duplicates. Supplied lists must be unique; assign IDs to distinguish same-name, same-size files without paths. Each attempt starts at 0. `onProgress(percent)` accepts increasing finite values capped at 100; even 100 waits for `promise`.
- `onUploadChange(file, event)` separately reports `uploading` (`progress`), `done` (`result`), `failed` (`error`) or user cancellation (`canceled`). The row displays this temporary state; do not write intermediate progress back into the selection. A canceled item can start again. Accepted removal, replacement of file metadata or the adapter, `disabled`, `readOnly` and unmount silently abort pending work and ignore stale callbacks. Reordering unchanged files preserves tasks.
- `uploadText` labels the picker. Use `uploadActionText`, `cancelText`, `retryText`, `doneText` and `failedText` for transfers.

### Custom upload rows

For a single file, import [useUpload](/en/guide/installation#weapp-react-hooks) from `@varo-ui/react/hooks`, or run `pnpm dlx @varo-ui/cli add --target weapp-react hooks/use-upload` and import from the local `src/hooks/use-upload.ts`. Call it once per row so progress updates render only that row. You do not need `VUploader`.

```tsx
import type { UploaderAdapter, UploaderFile } from '@varo-ui/react/hooks'
import { useUpload } from '@varo-ui/react/hooks'
import { Button, Text } from '@weapp-vite/react'

export function UploadRow({ file, upload }: { file: UploaderFile, upload: UploaderAdapter }) {
  const { status, progress, canCancel, start, retry, cancel } = useUpload(file, { upload })
  if (status === 'done') { return <Text>Done</Text> }
  if (status === 'uploading') {
    return (
      <Button disabled={!canCancel} onTap={cancel}>
        {progress}
        % · Cancel
      </Button>
    )
  }
  return <Button onTap={status === 'failed' ? retry : start}>{status === 'failed' ? 'Retry' : 'Upload'}</Button>
}
```

`start()` runs only from `ready`, and `retry()` only from `failed`. `cancel()` stops only a task started by this row and returns it to `ready`. The second argument also accepts `disabled`, `readOnly` and `onUploadChange` with the same rules as the component. Read results and errors in the callback. Keep `upload` stable; a new file object with identical fields does not interrupt the task.

The following example and tables describe H5 only.

## Demo

<FormComponentDemo example="uploader" locale="en" />

## Max Count

Use `maxCount` to limit files and `accept` to restrict file types.

## Props

| Prop         | Type               | Default     | Description            |
| ------------ | ------------------ | ----------- | ---------------------- |
| `value`      | `UploaderFile[]`   | `[]`        | File list              |
| `accept`     | `string`           | `undefined` | Accepted file type     |
| `multiple`   | `boolean`          | `false`     | Allow multiple files   |
| `maxCount`   | `number`           | `Infinity`  | Maximum file count     |
| `listType`   | `'list' \| 'card'` | `'list'`    | File list display type |
| `disabled`   | `boolean`          | `false`     | Disable upload         |
| `uploadText` | `string`           | `'Upload'`  | Upload trigger text    |

## UploaderFile

| Field      | Type                                           | Description            |
| ---------- | ---------------------------------------------- | ---------------------- |
| `name`     | `string`                                       | File name              |
| `status`   | `'ready' \| 'uploading' \| 'done' \| 'failed'` | File status            |
| `progress` | `number`                                       | Upload progress, 0-100 |
| `url`      | `string`                                       | Image or preview URL   |

## Events

| Event          | Payload          | Description       |
| -------------- | ---------------- | ----------------- |
| `update:value` | `UploaderFile[]` | File list changed |
| `change`       | `UploaderFile[]` | File list changed |
| `delete`       | `UploaderFile`   | Delete file       |
