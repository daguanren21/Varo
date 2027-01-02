// Generated from registry/components/segmented/react.tsx; edit the Registry source.
import type { RadioValue } from '@varo-ui/headless'
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactElement } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { ChoiceList, ChoiceListValue, ChoiceOptions } from '../../lib/varo-selection'
import { Button, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { choiceHostProps, useChoiceOptions } from '../../lib/varo-selection'
import { cssValue, mergeStyle } from '../../lib/varo-style'

export type { ChoiceOption as VSegmentedOption } from '../../lib/varo-selection'

export interface VSegmentedProps<T extends RadioValue = RadioValue> extends ChoiceOptions<T> {
  activeColor?: string
  block?: boolean
  className?: ClassValue
  id?: string
  inactiveColor?: string
  onChange?: (value: T, index: number) => void
  style?: MiniProgramHostProps['style']
  type?: 'button' | 'text'
}

export function VSegmented<const List extends ChoiceList>(
  props: Omit<VSegmentedProps<ChoiceListValue<List>>, 'options'> & { options: List },
): ReactElement | null
export function VSegmented<T extends RadioValue>(props: VSegmentedProps<T>): ReactElement | null
export function VSegmented<T extends RadioValue>(props: VSegmentedProps<T>) {
  const { items, group } = useChoiceOptions(props, true)
  if (!items.length) { return null }
  const classes = cn(
    'varo-segmented',
    `varo-type-${props.type ?? 'button'}`,
    props.block && 'varo-block-true',
    props.className,
  )
  const active = cssValue(props.activeColor)
  const inactive = cssValue(props.inactiveColor)
  let style = props.style
  if (active || inactive) {
    const colors: Record<string, string> = {}
    if (active) { colors['--varo-segmented-active'] = active }
    if (inactive) { colors['--varo-segmented-inactive'] = inactive }
    style = mergeStyle(colors, style)
  }
  return (
    <View {...choiceHostProps(props.id, style)} className={classes}>
      {items.map((item, index) => {
        const { value, label } = item
        const disabled = Boolean(group.state.disabled.value || item.disabled || item.readOnly)
        const checked = group.state.value.value === value
        return (
          <Button
            key={`${typeof value}:${value}`}
            className={cn('varo-segmented__item', `varo-active-${checked}`, disabled && 'varo-disabled-true', item.className)}
            disabled={disabled}
            onTap={() => {
              if (!disabled && group.events.select(value)) { props.onChange?.(value, index) }
            }}
          >
            {label}
          </Button>
        )
      })}
    </View>
  )
}
