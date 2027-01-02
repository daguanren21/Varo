// Generated from registry/components/time-field/react.tsx; edit the Registry source.
import type { PickerFieldProps } from './picker-field'
import { Button, Text, View } from '@weapp-vite/react'
import { useMemo } from 'react'
import { cn } from '../../lib/cn'
import { VPicker } from './picker'
import { usePickerField } from './picker-field'
import { buildTimeFieldColumns, parseTimeFieldValue, resolveTimeFieldDraft, timeFieldConstraints, timeFieldValue } from './time-field-utils'

export interface VTimeFieldProps extends PickerFieldProps {
  clearable?: boolean
  clearText?: string
  max?: string
  min?: string
  minuteStep?: number
  onClear?: () => void
}

export function VTimeField(props: VTimeFieldProps) {
  const { min, max, minuteStep } = props
  const constraints = useMemo(() => timeFieldConstraints(min, max, minuteStep), [min, max, minuteStep])
  const field = usePickerField(props, value => resolveTimeFieldDraft(value, constraints), timeFieldValue)
  const { draft, visible } = field
  const columns = useMemo(() => visible ? buildTimeFieldColumns(draft, constraints) : [], [visible, draft, constraints])
  const classes = cn(
    'varo-time-field',
    `varo-disabled-${Boolean(props.disabled)}`,
    `varo-readonly-${Boolean(props.readOnly)}`,
    `varo-open-${visible}`,
    props.className,
  )

  return (
    <View id={props.id} className={classes} style={props.style}>
      <View className="varo-time-field__input">
        <Button className="varo-time-field__control" disabled={props.disabled} onTap={field.open}>
          <Text className={field.value ? 'varo-time-field__value' : 'varo-time-field__placeholder'}>
            {field.value || (props.placeholder ?? 'Select time')}
          </Text>
          <Text className="varo-time-field__arrow" />
        </Button>
        {props.clearable && field.value && (
          <Button className="varo-time-field__clear" disabled={field.inactive} onTap={() => field.clear(props.onClear)}>
            {props.clearText ?? 'Clear'}
          </Button>
        )}
      </View>
      {visible && (
        <VPicker
          {...field.picker}
          className="varo-time-field__picker"
          columns={columns}
          value={parseTimeFieldValue(draft)}
        />
      )}
    </View>
  )
}
