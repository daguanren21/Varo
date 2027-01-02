// Generated from registry/components/product-card/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { PriceFormat } from './price-format'
import { View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { VImage } from './image'
import { VPrice } from './price'

export type VProductCardProps = (PriceFormat | { price?: never, cents?: never }) & {
  className?: ClassValue
  description?: ReactNode
  extra?: ReactNode
  id?: string
  onClick?: HostEventHandler
  priceTag?: ReactNode
  src?: string
  style?: MiniProgramHostProps['style']
  symbol?: string
  tag?: ReactNode
  title: string
}

export function VProductCard({
  className,
  description,
  extra,
  id,
  onClick,
  priceTag,
  src,
  style,
  symbol,
  tag,
  title,
  ...amount
}: VProductCardProps) {
  const priced = amount.price !== undefined || amount.cents !== undefined
  return (
    <View id={id} className={cn('varo-product-card', className)} style={style}>
      <View key={onClick ? 'interactive' : 'static'} className="varo-product-card__summary" onTap={onClick}>
        {src && <VImage src={src} alt={title} width={88} height={88} radius={10} fit="cover" lazyLoad errorText="暂无图片" />}
        <View className="varo-product-card__info">
          <View className="varo-product-card__title">{title}</View>
          {tag}
          {description != null && <View className="varo-product-card__description">{description}</View>}
        </View>
      </View>
      {(priced || priceTag != null) && (
        <View className="varo-product-card__offer">
          {priced && <VPrice {...amount} symbol={symbol} />}
          {priceTag}
        </View>
      )}
      {extra != null && <View className="varo-product-card__extra">{extra}</View>}
    </View>
  )
}
