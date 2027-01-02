// Generated from registry/components/date-field/react.tsx; edit the Registry source.
import type { PickerDraftChange } from './picker'
import type { PickerFieldProps } from './picker-field'
import { Button, Text, View } from '@weapp-vite/react'
import { useMemo } from 'react'
import { cn } from '../../lib/cn'
import { buildDateFieldColumns, dateFieldValue, parseDateFieldValue } from './date-utils'
import { VPicker } from './picker'
import { usePickerField } from './picker-field'

export interface VDateFieldProps extends PickerFieldProps {
  maxYear?: number
  minYear?: number
}

function formatDate(value: PickerDraftChange['value']) {
  if (!Array.isArray(value)) { return }
  const [year, month, day] = value
  if (typeof year !== 'number' || typeof month !== 'number' || typeof day !== 'number') { return }
  return dateFieldValue(year, month, day)
}

export function VDateField(props: VDateFieldProps) {
  const { minYear = 1970, maxYear = 2100 } = props
  if (!Number.isInteger(minYear) || !Number.isInteger(maxYear) || minYear < 1000 || maxYear > 9999 || minYear > maxYear) {
    throw new RangeError('VDateField requires four-digit integer years with minYear <= maxYear')
  }

  const field = usePickerField(props, (value) => {
    const [year, month, day] = parseDateFieldValue(value)
    if (!Number.isFinite(year)) { return dateFieldValue(minYear, 1, 1) }
    return dateFieldValue(Math.max(minYear, Math.min(maxYear, year)), month, day)
  }, formatDate)
  const month = field.draft?.slice(0, 7)
  const columns = useMemo(() => month ? buildDateFieldColumns(month, minYear, maxYear) : [], [month, minYear, maxYear])
  const classes = cn(
    'varo-date-field',
    `varo-disabled-${Boolean(props.disabled)}`,
    `varo-readonly-${Boolean(props.readOnly)}`,
    `varo-open-${field.visible}`,
    props.className,
  )

  return (
    <View id={props.id} className={classes} style={props.style}>
      <Button className="varo-date-field__control" disabled={props.disabled} onTap={field.open}>
        <Text className={field.value ? 'varo-date-field__value' : 'varo-date-field__placeholder'}>
          {field.value || (props.placeholder ?? 'Select date')}
        </Text>
        <Text className="varo-date-field__arrow" />
      </Button>
      {field.visible && (
        <VPicker
          {...field.picker}
          className="varo-date-field__picker"
          columns={columns}
          value={parseDateFieldValue(field.draft)}
        />
      )}
    </View>
  )
}
