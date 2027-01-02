// Generated from registry/components/price/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import type { PriceFormat } from './price-format'
import { Text } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { formatPrice } from './price-format'

export type VPriceProps = PriceFormat & {
  className?: ClassValue
  id?: string
  line?: boolean
  position?: 'before' | 'after'
  size?: 'sm' | 'md' | 'lg'
  style?: MiniProgramHostProps['style']
  symbol?: string
}

export function VPrice(props: VPriceProps) {
  const { className, id, line, position = 'before', size = 'md', style, symbol = '¥' } = props
  const { sign, integer, decimal } = formatPrice(props)
  const currency = symbol && <Text className="varo-price__symbol">{symbol}</Text>
  return (
    <Text id={id} className={cn('varo-price', `varo-size-${size}`, line && 'varo-line-true', className)} style={style}>
      {sign}
      {position === 'before' && currency}
      <Text className="varo-price__integer">{integer}</Text>
      {decimal && <Text className="varo-price__decimal">{decimal}</Text>}
      {position === 'after' && currency}
    </Text>
  )
}
