// Generated from registry/components/product-gallery/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import type { ImagePreviewItem } from './image-preview'
import type { SwiperChangeSource } from './swiper'
import { Button, Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'
import { cssSize, mergeStyle } from '../../lib/varo-style'
import { VImage } from './image'
import { VImagePreview } from './image-preview'
import { VSwiper, VSwiperItem } from './swiper'

export interface ProductGalleryImage extends ImagePreviewItem {
  id: string
}

export interface VProductGalleryProps {
  className?: ClassValue
  current?: number
  defaultCurrent?: number
  duration?: number
  height?: number | string
  id?: string
  images: readonly ProductGalleryImage[]
  onChange?: (index: number, source: SwiperChangeSource) => void
  preview?: boolean
  previewText?: string
  style?: MiniProgramHostProps['style']
}

export function VProductGallery(props: VProductGalleryProps) {
  if (!props.images.length) { return null }
  const ids = props.images.map(({ id, src }) => {
    if (!id?.trim()) { throw new TypeError('VProductGallery requires non-empty image IDs') }
    if (!src?.trim()) { throw new TypeError('VProductGallery requires non-empty image sources') }
    return id
  })
  // VSwiper enforces uniqueness. A different order retires both hosts and the local cursor.
  return <Gallery key={JSON.stringify(ids)} {...props} />
}

function Gallery({
  className,
  current,
  defaultCurrent = 0,
  duration,
  height = 300,
  id,
  images,
  onChange,
  preview = true,
  previewText = '查看大图',
  style,
}: VProductGalleryProps) {
  const cursor = useControllableValue(current, defaultCurrent)
  const selected = cursor.value.value
  const active = Number.isSafeInteger(selected) ? Math.max(0, Math.min(images.length - 1, selected)) : 0
  const [open, setOpen] = useState(false)
  if (open && !preview) { setOpen(false) }

  function select(index: number, source: SwiperChangeSource) {
    cursor.onUpdate(index)
    onChange?.(index, source)
  }

  const showPreview = preview && !open ? () => setOpen(true) : undefined

  // Reserve the frame, but keep only one live swiper so delayed gestures cannot cross modes.
  return (
    <>
      <View
        id={id}
        className={cn('varo-product-gallery', className)}
        style={mergeStyle({ height: cssSize(height, 300) }, style)}
        onTap={event => event.stopPropagation()}
      >
        {!open && (
          <VSwiper
            className="varo-product-gallery__swiper"
            ariaLabel="商品图片"
            height="100%"
            current={active}
            duration={duration}
            onChange={select}
          >
            {images.map(({ id, src, alt, caption }, index) => (
              <VSwiperItem key={id} itemId={id} className="varo-product-gallery__slide">
                {Math.abs(index - active) <= 1 && (
                  <VImage
                    key={preview && index === active ? 'preview' : 'static'}
                    src={src}
                    alt={alt ?? caption ?? `商品图片 ${index + 1}`}
                    fit="contain"
                    width="100%"
                    height="100%"
                    loadingText="图片加载中"
                    errorText="加载失败"
                    onClick={index === active ? showPreview : undefined}
                  />
                )}
              </VSwiperItem>
            ))}
          </VSwiper>
        )}
        <Text className="varo-product-gallery__counter">{`${active + 1} / ${images.length}`}</Text>
        {showPreview && (
          <Button key={images[active].id} className="varo-product-gallery__preview" onTap={showPreview}>{previewText}</Button>
        )}
      </View>
      {open && (
        <VImagePreview visible images={images} current={active} duration={duration} onChange={select} onClose={() => setOpen(false)} />
      )}
    </>
  )
}
