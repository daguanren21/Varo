# Uploader 上传

微信 React 从会话[选择临时文件](/guide/installation#weapp-react)时用 `VUploader`。需要相册、拍照、缩略图和全屏预览时用 [VImagePicker](/components/image-picker)。`accept` 属性仅适用于 H5。

## 微信 React：选择与手动上传

先完成[微信 React 接入](/guide/installation#weapp-react)。安装可编辑源码时执行 `pnpm dlx @varo-ui/cli add --target weapp-react uploader`。默认使用 `wx.chooseMessageFile`，只返回临时文件，不读取内容、不发请求、不持久化。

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

- `value` / `defaultValue` 管理选择列表。`onChange(files)` 只请求增删；受控时父组件可拒绝。`onDelete(file, index)` 先于移除请求触发。`fileType` 可选 `all`、`image`、`video`、`file`；有 `extension` 时仅支持 `file`。自定义 `chooseFiles({ count, type, extension })` 返回文件数组的 Promise，取消返回 `null`；未新增触发 `onCancel`，选择失败触发 `onError`。
- 不传 `upload` 时可自行回填 `status`、`progress`。传入稳定的 `upload(file, onProgress)` 后，用户需逐项点「上传」，选择本身不会启动任务。适配器返回 `{ promise, abort }`。`promise` 应在应用确认成功后才兑现，拒绝或同步抛错显示「重试」。`abort()` 负责实际中止，请勿抛错。地址、凭据、文件校验、响应解析和保存均由应用负责。
- 使用适配器时按 `id`、临时 `path`、最后按 `name` 和 `size` 识别文件。新选择忽略重复项，传入的列表须唯一；同名同大小且无路径的文件请提供不同 `id`。新任务从 0 开始，`onProgress(percent)` 只接受递增有限数，最高 100；达到 100 仍需等待 `promise`。
- `onUploadChange(file, event)` 独立报告 `uploading`（`progress`）、`done`（`result`）、`failed`（`error`）或用户取消的 `canceled`。任务状态仅在本行显示，不要把中间进度写回选择列表。取消后可重新上传。移除生效、替换文件元数据或适配器、设置 `disabled` / `readOnly`、卸载都会静默中止进行中的任务，忽略旧回调。相同文件排序不会重启任务。
- `uploadText` 是选择入口；`uploadActionText`、`cancelText`、`retryText`、`doneText`、`failedText` 自定义传输文案。

### 自定义上传行

只需要单文件传输逻辑时，从 `@varo-ui/react/hooks` 导入 [useUpload](/guide/installation#weapp-react-hooks)，或执行 `pnpm dlx @varo-ui/cli add --target weapp-react hooks/use-upload`，从本地 `src/hooks/use-upload.ts` 导入。每个文件行调用一次，进度更新只重渲染该行。无需安装 `VUploader`。

```tsx
import type { UploaderAdapter, UploaderFile } from '@varo-ui/react/hooks'
import { useUpload } from '@varo-ui/react/hooks'
import { Button, Text } from '@weapp-vite/react'

export function UploadRow({ file, upload }: { file: UploaderFile, upload: UploaderAdapter }) {
  const { status, progress, canCancel, start, retry, cancel } = useUpload(file, { upload })
  if (status === 'done') { return <Text>已完成</Text> }
  if (status === 'uploading') {
    return (
      <Button disabled={!canCancel} onTap={cancel}>
        {progress}
        % · 取消
      </Button>
    )
  }
  return <Button onTap={status === 'failed' ? retry : start}>{status === 'failed' ? '重试' : '上传'}</Button>
}
```

`start()` 仅从 `ready` 开始，`retry()` 仅在 `failed` 后重试。`cancel()` 只中止当前行自行启动的任务，恢复 `ready`。第二个参数也接受 `disabled`、`readOnly`、`onUploadChange`，与组件规则相同。通过回调读取结果或错误；保持 `upload` 引用稳定，重新传入字段相同的文件对象不会中断任务。

以下示例和属性表仅适用于 H5。

## 演示

<FormComponentDemo example="uploader" locale="zh" />

## 限制数量

通过 `maxCount` 控制最大上传数量，通过 `accept` 限制文件类型。

## Props

| Prop         | 类型               | 默认值      | 描述             |
| ------------ | ------------------ | ----------- | ---------------- |
| `value`      | `UploaderFile[]`   | `[]`        | 文件列表         |
| `accept`     | `string`           | `undefined` | 文件类型         |
| `multiple`   | `boolean`          | `false`     | 是否多选         |
| `maxCount`   | `number`           | `Infinity`  | 最大文件数量     |
| `listType`   | `'list' \| 'card'` | `'list'`    | 文件列表展示形态 |
| `disabled`   | `boolean`          | `false`     | 禁用上传         |
| `uploadText` | `string`           | `'Upload'`  | 上传入口文案     |

## UploaderFile

| 字段       | 类型                                           | 描述            |
| ---------- | ---------------------------------------------- | --------------- |
| `name`     | `string`                                       | 文件名          |
| `status`   | `'ready' \| 'uploading' \| 'done' \| 'failed'` | 文件状态        |
| `progress` | `number`                                       | 上传进度，0-100 |
| `url`      | `string`                                       | 图片或预览地址  |

## Events

| Event          | Payload          | 描述         |
| -------------- | ---------------- | ------------ |
| `update:value` | `UploaderFile[]` | 文件列表变化 |
| `change`       | `UploaderFile[]` | 文件列表变化 |
| `delete`       | `UploaderFile`   | 删除文件     |
