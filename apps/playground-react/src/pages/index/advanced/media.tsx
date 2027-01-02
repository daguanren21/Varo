import type { UploaderFile } from '@varo-ui/react'
import { VButton, VImage, VImagePreview, VUploader } from '@varo-ui/react'
import { Text } from '@weapp-vite/react'
import { useState } from 'react'

const scenes = ['清晨 · 湖上', '黄昏 · 归帆'].map((caption, i) => ({
  caption,
  src: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">
    <path fill="${i ? '#ffcf97' : '#c8e8e1'}" d="M0 0h400v240H0z"/>
    <circle cx="${i ? 296 : 108}" cy="76" r="36" fill="#fff6d4"/>
    <path fill="#629590" d="M0 110L48 80l95 46 82-52 90 42 85-70v194H0z"/>
    <path fill="#18575d" d="M0 136l110-30 120 43 120-28 50 8v111H0z"/>
    <path fill="#fff6d4" d="M165 188h70l-12 9h-46zm36-57v51h-32zm5 10 22 41h-22z"/>
    <path stroke="#7eb1ad" stroke-width="3" d="M110 205h94m-24 10h84M50 160h60m175 22h45"/>
  </svg>`)}`,
}))

export function MediaDemo() {
  const [files, setFiles] = useState<UploaderFile[]>([])
  const [current, setCurrent] = useState<number | null>(null)
  const images = files.length ? [...scenes, ...files.map(file => ({ src: file.path!, caption: file.name }))] : scenes
  const coverIndex = files.length ? images.length - 1 : 0
  const cover = images[coverIndex]
  return (
    <>
      <VImage src={cover.src} alt={cover.caption} width="100%" height={156} fit="contain" onClick={() => setCurrent(coverIndex)} />
      <VButton block style={{ 'min-height': '44px' }} onClick={() => setCurrent(coverIndex)}>{`查看大图（${images.length} 张）`}</VButton>
      <Text>双击或双指缩放，也可以用放大、缩小按钮。放大时请用按钮翻页。</Text>
      <VUploader value={files} onChange={setFiles} fileType="image" multiple maxCount={3} uploadText="从微信会话选图" />
      <Text>{`已选 ${files.length} / 3 张，仅在本页预览，不上传、不保存。`}</Text>
      <VImagePreview zoomable visible={current !== null} images={images} current={current ?? 0} onChange={setCurrent} onClose={() => setCurrent(null)} />
    </>
  )
}
