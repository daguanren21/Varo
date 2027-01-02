// Generated from registry/components/indicator/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Button, View } from '@weapp-vite/react'
import { useLayoutEffect } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'

export interface VIndicatorProps {
  className?: ClassValue
  current?: number
  defaultCurrent?: number
  disabled?: boolean
  id?: string
  onChange?: (index: number) => void
  style?: MiniProgramHostProps['style']
  total?: number
  type?: 'dot' | 'line'
}

export function VIndicator({
  className,
  current,
  defaultCurrent = 0,
  disabled = false,
  id,
  onChange,
  style,
  total = 0,
  type = 'dot',
}: VIndicatorProps) {
  const count = Number.isSafeInteger(total) && total > 0 ? total : 0
  const control = useControllableValue(current, defaultCurrent)
  const selected = control.value.value

  function bounded(index: number) {
    return Number.isSafeInteger(index) ? Math.max(0, Math.min(index, count - 1)) : 0
  }

  const active = bounded(selected)
  useLayoutEffect(() => {
    if (current === undefined && selected !== active) { control.onUpdate(active) }
  }, [active, control, current, selected])

  function select(index: number) {
    if (disabled || index === bounded(control.value.value)) { return }
    control.onUpdate(index)
    onChange?.(index)
  }

  return (
    <View
      id={id}
      className={cn('varo-indicator', `varo-type-${type}`, disabled && 'varo-disabled-true', className)}
      style={style}
    >
      {Array.from({ length: count }, (_, index) => (
        <Button key={index} className="varo-indicator__trigger" disabled={disabled} onTap={() => select(index)}>
          <View className={`varo-indicator__item varo-active-${index === active}`} />
        </Button>
      ))}
    </View>
  )
}
