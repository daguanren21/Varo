// Generated from registry/components/image-picker/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import type { FileSelectionProps } from '../../lib/varo-file-selection'
import type { ImagePreviewItem } from './image-preview'
import { Button, Text, View } from '@weapp-vite/react'
import { useCallback, useState } from 'react'
import { cn } from '../../lib/cn'
import { chooseMessageFiles, useFileSelection } from '../../lib/varo-file-selection'
import { VIcon } from './icon'
import { VImage } from './image'
import { VImagePreview } from './image-preview'

export interface ImagePickerItem extends ImagePreviewItem {
  size?: number
}

export type ImagePickerSource = 'media' | 'album' | 'camera' | 'message'
export type ImagePickerChooser = (options: { count: number, source: ImagePickerSource }) => Promise<readonly ImagePickerItem[] | null>

export interface VImagePickerProps extends FileSelectionProps<ImagePickerItem> {
  addText?: string
  chooseImages?: ImagePickerChooser
  className?: ClassValue
  deleteText?: string
  errorText?: string
  id?: string
  pendingText?: string
  source?: ImagePickerSource
  style?: MiniProgramHostProps['style']
}

function chooseMedia(count: number, source: Exclude<ImagePickerSource, 'message'>) {
  return new Promise<WechatMiniprogram.MediaFile[] | null>((resolve, reject) => {
    if (typeof wx === 'undefined' || typeof wx.chooseMedia !== 'function') {
      reject(new Error('wx.chooseMedia is unavailable'))
      return
    }
    wx.chooseMedia({
      count,
      mediaType: ['image'],
      sourceType: source === 'media' ? ['album', 'camera'] : [source],
      success: result => resolve(result.tempFiles),
      fail(error) {
        if (/\bcancel\b/i.test(error.errMsg)) { resolve(null) }
        else { reject(error) }
      },
    })
  })
}

const chooseNative: ImagePickerChooser = async ({ source, count }) => {
  if (source === 'message') {
    const files = await chooseMessageFiles({ type: 'image', count })
    return files?.map(({ path, size, name, type }) => {
      if (type === 'file' || type === 'video') { throw new TypeError('Expected a WeChat image attachment') }
      return { src: path, alt: name, size }
    }) ?? null
  }
  const files = await chooseMedia(count, source)
  return files?.map(({ tempFilePath, size, fileType }) => {
    if (fileType && fileType !== 'image') { throw new TypeError('Expected an image from wx.chooseMedia') }
    return { src: tempFilePath, size }
  }) ?? null
}

// Reject invalid batches before publishing them, not later when the user opens the gallery.
function validateImages(images: readonly ImagePickerItem[], existing?: readonly ImagePickerItem[]) {
  let ids: Set<string> | undefined
  for (const { src, id } of images) {
    if (!src?.trim()) { throw new TypeError('VImagePicker requires non-empty image sources') }
    if (id == null) { continue }
    if (!ids) {
      ids = new Set<string>()
      if (existing) {
        for (const item of existing) {
          if (item.id != null) { ids.add(item.id) }
        }
      }
    }
    if (!id.trim() || ids.has(id)) {
      throw new TypeError('VImagePicker requires unique, non-empty image IDs')
    }
    ids.add(id)
  }
}

export function VImagePicker(props: VImagePickerProps) {
  const { chooseImages, source = 'media', maxCount = 9, multiple = true, disabled, readOnly } = props
  if (source !== 'media' && source !== 'album' && source !== 'camera' && source !== 'message') {
    throw new TypeError('Unsupported VImagePicker source')
  }
  const select = useCallback(async (remaining: number, files: readonly ImagePickerItem[]) => {
    // Keep each request within the media limit on older WeChat base libraries.
    const count = source === 'camera' ? 1 : source === 'message' ? remaining : Math.min(remaining, 9)
    const result = await (chooseImages ?? chooseNative)({ count, source })
    if (!result?.length) { return null }
    const accepted = result.length > count ? result.slice(0, count) : result
    validateImages(accepted, files)
    return chooseImages ? accepted.map(item => ({ ...item })) : accepted
  }, [chooseImages, source])
  const { files, pending, failed, choose, remove, actionKey } = useFileSelection<ImagePickerItem>({ ...props, maxCount, multiple }, select)
  validateImages(files)

  const [preview, setPreview] = useState<{ files: readonly ImagePickerItem[], index: number } | null>(null)
  // A controlled replacement must never open a different photo at the same index.
  const open = preview && preview.files === files && !disabled
  if (preview && !open) { setPreview(null) }
  const locked = Boolean(disabled || pending || open)

  return (
    <>
      <View id={props.id} className={cn('varo-image-picker', props.className)} style={props.style}>
        {files.map(({ src, alt, caption, id }, index) => (
          <View key={JSON.stringify([id, index, src, alt, caption])} className="varo-image-picker__item">
            <Button className="varo-image-picker__thumb" disabled={locked} onTap={locked ? undefined : () => setPreview({ files, index })}>
              <VImage src={src} alt={alt ?? caption ?? `图片 ${index + 1}`} width="100%" height="100%" fit="cover" errorText="加载失败" />
            </Button>
            {!readOnly && props.deletable !== false && (
              <Button key={actionKey} className="varo-image-picker__delete" disabled={locked} onTap={locked ? undefined : () => remove(index)}>
                {props.deleteText ?? '移除'}
              </Button>
            )}
          </View>
        ))}
        {!readOnly && files.length < maxCount && (
          <Button key={actionKey} className="varo-image-picker__trigger" disabled={locked} onTap={locked ? undefined : () => { void choose() }}>
            <VIcon name="plus" size={22} />
            <Text>{pending ? props.pendingText ?? '选择中…' : props.addText ?? '添加图片'}</Text>
          </Button>
        )}
        {failed && <Text className="varo-image-picker__error">{props.errorText ?? '选择图片失败，请重试'}</Text>}
      </View>
      {open && <VImagePreview images={files} defaultVisible defaultCurrent={preview.index} onClose={() => setPreview(null)} />}
    </>
  )
}
