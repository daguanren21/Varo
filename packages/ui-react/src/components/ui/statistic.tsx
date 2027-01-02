// Generated from registry/components/statistic/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'

export interface VStatisticProps {
  value: number | string
  title?: string
  prefix?: string
  suffix?: string
  description?: string
  tone?: 'default' | 'primary' | 'success' | 'warning' | 'danger'
  loading?: boolean
  id?: string
  className?: ClassValue
  style?: MiniProgramHostProps['style']
}

export function VStatistic({
  value,
  title,
  prefix,
  suffix,
  description,
  tone = 'default',
  loading,
  id,
  className,
  style,
}: VStatisticProps) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) { throw new RangeError('VStatistic requires a finite numeric value') }
  }
  else if (typeof value !== 'string' || !/\S/.test(value)) {
    throw new TypeError('VStatistic requires a non-blank text value')
  }

  return (
    <View id={id} className={cn('varo-statistic', `varo-tone-${tone}`, className)} style={style}>
      {title && <Text className="varo-statistic__title">{title}</Text>}
      {loading
        ? <Text className="varo-statistic__loading">加载中…</Text>
        : (
            <>
              {prefix && <Text className="varo-statistic__prefix">{prefix}</Text>}
              <Text className="varo-statistic__value">{value}</Text>
              {suffix && <Text className="varo-statistic__suffix">{suffix}</Text>}
            </>
          )}
      {description && <Text className="varo-statistic__description">{description}</Text>}
    </View>
  )
}
