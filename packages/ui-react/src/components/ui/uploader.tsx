// Generated from registry/components/uploader/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { UploaderFile, UseUploadOptions } from '../../hooks/use-upload'
import type { ClassValue } from '../../lib/cn'
import type { FileSelectionProps } from '../../lib/varo-file-selection'
import { Button, Text, View } from '@weapp-vite/react'
import { useCallback } from 'react'
import { useUpload } from '../../hooks/use-upload'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { chooseMessageFiles, useFileSelection } from '../../lib/varo-file-selection'
import { classifyFileType } from './file-type'
import { VIcon } from './icon'

export type { UploaderAdapter, UploaderFile, UploaderTask, UploaderUploadEvent } from '../../hooks/use-upload'

export interface UploaderChooseOptions {
  count: number
  extension?: string[]
  type: 'all' | 'file' | 'image' | 'video'
}

export type UploaderChooser = (options: UploaderChooseOptions) => Promise<readonly UploaderFile[] | null>

export interface VUploaderProps extends FileSelectionProps<UploaderFile>, UseUploadOptions {
  cancelText?: string
  chooseFiles?: UploaderChooser
  className?: ClassValue
  deleteText?: string
  doneText?: string
  errorText?: string
  extension?: readonly string[]
  failedText?: string
  fileType?: UploaderChooseOptions['type']
  id?: string
  listType?: 'list' | 'card'
  retryText?: string
  style?: MiniProgramHostProps['style']
  uploadActionText?: string
  uploadText?: string
}

function identity(file: UploaderFile) {
  if (file.id != null) { return JSON.stringify(['id', file.id]) }
  return file.path ? `path:${file.path}` : JSON.stringify(['file', file.name, file.size])
}

interface FileRowProps {
  actionKey: number
  disabled: boolean
  file: UploaderFile
  onRemove: () => void
  options: VUploaderProps
}

function FileRow({ actionKey, disabled, file, onRemove, options }: FileRowProps) {
  const { messages } = useVaroConfig()
  const { upload, readOnly } = options
  // A pending picker disables the buttons, not the running transfer.
  const { status, progress, canCancel, start, retry, cancel } = useUpload(file, options)
  const kind = classifyFileType(file.name, file.mimeType)
  const percent = status === 'uploading' ? `${progress}%` : undefined
  const action = status === 'ready' ? 'upload' : status === 'failed' ? 'retry' : canCancel ? 'cancel' : undefined

  return (
    <View className={`varo-uploader__item varo-status-${status}`}>
      <Text className={`varo-uploader__file-icon varo-file-type varo-family-${kind.family}`}>{kind.label}</Text>
      <Text className="varo-uploader__name">{file.name}</Text>
      {percent && <Text className="varo-uploader__status">{percent}</Text>}
      {status === 'failed' && <Text className="varo-uploader__status">{options.failedText ?? (upload ? messages.uploadFailed : messages.failed)}</Text>}
      {upload && status === 'done' && <Text className="varo-uploader__status">{options.doneText ?? messages.done}</Text>}
      {options.deletable !== false && !readOnly && (
        <Button key={actionKey} className="varo-uploader__delete" disabled={disabled} onTap={disabled ? undefined : onRemove}>
          {options.deleteText ?? messages.remove}
        </Button>
      )}
      {percent && (
        <View className="varo-uploader__progress">
          <View className="varo-uploader__progress-bar" style={{ width: percent }} />
        </View>
      )}
      {upload && action && !readOnly && (
        <Button
          key={`${actionKey}:${action}`}
          className={`varo-uploader__action varo-uploader__${action}`}
          disabled={disabled}
          onTap={disabled ? undefined : action === 'cancel' ? cancel : action === 'retry' ? retry : start}
        >
          {action === 'cancel'
            ? options.cancelText ?? messages.cancel
            : action === 'retry' ? options.retryText ?? messages.retry : options.uploadActionText ?? messages.upload}
        </Button>
      )}
    </View>
  )
}

export function VUploader(props: VUploaderProps) {
  const { maxCount = Infinity, listType = 'list', extension, fileType = extension?.length ? 'file' : 'all' } = props
  const { locale, messages } = useVaroConfig()
  const { upload } = props
  const normalized = extension?.length ? extension.map(item => item.trim()) : undefined
  if (normalized && (fileType !== 'file' || normalized.includes(''))) {
    throw new TypeError('VUploader extension requires fileType="file" and non-empty extensions')
  }
  const select: UploaderChooser = props.chooseFiles ?? chooseMessageFiles
  // An equivalent filter from a parent render must not retire the open picker.
  const filter = JSON.stringify(normalized)
  const chooser = useCallback(async (count: number, existing: readonly UploaderFile[]) => {
    const selected = await select({ count, type: fileType, ...(normalized && { extension: normalized.slice() }) })
    if (!selected) { return null }
    const items: UploaderFile[] = []
    const seen = upload ? new Set(existing.map(identity)) : undefined
    for (const file of selected) {
      if (items.length >= count) { break }
      if (seen) {
        const key = identity(file)
        if (seen.has(key)) { continue }
        seen.add(key)
      }
      items.push({ ...file, status: file.status ?? 'ready' })
    }
    return items
  }, [select, fileType, filter, upload])
  const { files, pending, failed, choose, remove, actionKey } = useFileSelection(props, chooser)
  const disabled = Boolean(props.disabled || pending)
  if (upload && files.length > 1 && new Set(files.map(identity)).size !== files.length) {
    throw new TypeError('VUploader upload requires unique file IDs or paths')
  }

  return (
    <View id={props.id} className={cn('varo-uploader', `varo-list-type-${listType}`, props.className)} style={props.style}>
      {files.map((file, index) => (
        <FileRow
          key={upload
            ? JSON.stringify([file.id, file.path, file.name, file.size, file.type, file.mimeType, file.status, file.progress])
            : JSON.stringify([file.id, file.path, file.name, index])}
          options={props}
          file={file}
          disabled={disabled}
          actionKey={actionKey}
          onRemove={() => remove(index)}
        />
      ))}
      {!props.readOnly && files.length < maxCount && (
        <Button key={actionKey} className="varo-uploader__trigger" disabled={disabled} onTap={() => { void choose() }}>
          <VIcon name="plus" size={18} />
          {props.uploadText ?? messages.chooseFile}
        </Button>
      )}
      {failed && <Text className="varo-uploader__error">{props.errorText ?? (locale === 'en-US' ? 'Could not choose files. Try again.' : '选择文件失败，请重试')}</Text>}
    </View>
  )
}
