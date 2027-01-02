// Generated from registry/components/steps/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'

export interface VStepItem {
  description?: string
  disabled?: boolean
  icon?: string
  title: string
}

export interface VStepsProps {
  className?: ClassValue
  clickable?: boolean
  current?: number
  defaultCurrent?: number
  direction?: 'horizontal' | 'vertical'
  disabled?: boolean
  id?: string
  items?: readonly (string | VStepItem)[]
  onChange?: (index: number) => void
  onSelect?: (payload: { index: number, item: VStepItem }) => void
  style?: MiniProgramHostProps['style']
}

export function VSteps({
  className,
  clickable = false,
  current,
  defaultCurrent = 0,
  direction = 'horizontal',
  disabled = false,
  id,
  items,
  onChange,
  onSelect,
  style,
}: VStepsProps) {
  const selection = useControllableValue(current, defaultCurrent, onChange)
  const active = selection.value.value

  return (
    <View id={id} className={cn('varo-steps', `varo-direction-${direction}`, className)} style={style}>
      {items?.map((entry, index) => {
        const item: VStepItem = typeof entry === 'string' ? { title: entry } : entry
        const status = index < active ? 'completed' : index === active ? 'current' : 'pending'
        const unavailable = disabled || Boolean(item.disabled)
        const locked = !clickable || unavailable

        function select() {
          if (locked) { return }
          if (selection.value.value !== index) { selection.onUpdate(index) }
          onSelect?.({ index, item })
        }

        return (
          <Button
            key={index}
            className={`varo-steps__item varo-steps__trigger varo-status-${status} varo-disabled-${unavailable}`}
            disabled={locked}
            onTap={select}
          >
            <Text className="varo-steps__marker">{item.icon ?? index + 1}</Text>
            <Text className="varo-steps__title">{item.title}</Text>
            {item.description && <Text className="varo-steps__description">{item.description}</Text>}
            {index < items.length - 1 && <View className="varo-steps__line" />}
          </Button>
        )
      })}
    </View>
  )
}
