// Generated from registry/components/file-type/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import type { FileTypeSize } from './file-type-utils'
import { Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { classifyFileType } from './file-type-utils'
import { VIcon } from './icon'

export { classifyFileType } from './file-type-utils'
export type { FileTypeFamily, FileTypeInfo, FileTypeSize } from './file-type-utils'

export interface VFileTypeProps {
  className?: ClassValue
  filename?: string
  id?: string
  mimeType?: string
  size?: FileTypeSize
  style?: MiniProgramHostProps['style']
}

const iconSizes = { sm: 12, md: 16, lg: 20 }

export function VFileType({ className, filename, id, mimeType, size = 'md', style }: VFileTypeProps) {
  const { family, label } = classifyFileType(filename, mimeType)
  return (
    <View id={id} className={cn('varo-file-type', `varo-family-${family}`, `varo-size-${size}`, className)} style={style}>
      <VIcon size={iconSizes[size]}><View className="varo-file-type__glyph" /></VIcon>
      <Text className="varo-file-type__label">{label}</Text>
    </View>
  )
}
