// Generated from registry/components/submit-bar/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { PriceFormat } from './price-format'
import { View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { VButton } from './button'
import { VPrice } from './price'

export type VSubmitBarProps = PriceFormat & {
  buttonText?: string
  children?: ReactNode
  className?: ClassValue
  disabled?: boolean
  fixed?: boolean
  id?: string
  label?: ReactNode
  loading?: boolean
  loadingText?: string
  onSubmit?: HostEventHandler
  safeAreaInsetBottom?: boolean
  style?: MiniProgramHostProps['style']
  symbol?: string
  tip?: ReactNode
}

function hasContent(value: ReactNode) {
  return value != null && typeof value !== 'boolean' && value !== ''
}

export function VSubmitBar({
  buttonText = '提交订单',
  children,
  className,
  disabled,
  fixed,
  id,
  label = '合计',
  loading,
  loadingText,
  onSubmit,
  safeAreaInsetBottom,
  style,
  symbol,
  tip,
  ...amount
}: VSubmitBarProps) {
  const classes = cn(
    'varo-submit-bar',
    fixed && 'varo-fixed-true',
    safeAreaInsetBottom && 'varo-safe-area-inset-bottom-true',
    className,
  )
  return (
    <View id={id} className={classes} style={style}>
      {hasContent(tip) && <View className="varo-submit-bar__tip">{tip}</View>}
      {hasContent(children) && <View className="varo-submit-bar__start">{children}</View>}
      <View className="varo-submit-bar__amount">
        {label}
        <VPrice {...amount} symbol={symbol} />
      </View>
      <VButton
        className="varo-submit-bar__button"
        disabled={disabled}
        loading={loading}
        loadingText={loadingText}
        onClick={onSubmit}
      >
        {buttonText}
      </VButton>
    </View>
  )
}
