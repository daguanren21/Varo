// Generated from registry/components/radio/react.tsx; edit the Registry source.
import type { RadioValue, UseRadioGroupResult } from '@varo-ui/headless'
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactElement, ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { ChoiceList, ChoiceListValue, ChoiceOptions } from '../../lib/varo-selection'
import { computed, useRadioGroup } from '@varo-ui/headless'
import { Button, View } from '@weapp-vite/react'
import { createContext, useContext } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'
import { choiceHostProps, useChoiceGroup, useChoiceOptions } from '../../lib/varo-selection'

export type { ChoiceOption as VRadioOption } from '../../lib/varo-selection'

type RadioShape = 'round' | 'button'

interface GroupLayout {
  className?: ClassValue
  direction?: 'horizontal' | 'vertical'
  id?: string
  shape?: RadioShape
  style?: MiniProgramHostProps['style']
}

type OptionGroupProps<T extends RadioValue> = GroupLayout & ChoiceOptions<T> & {
  children?: never
  onChange?: (value: T) => void
}

interface ChildGroupProps extends GroupLayout {
  children?: ReactNode
  defaultValue?: RadioValue
  disabled?: boolean
  onChange?: (value: RadioValue) => void
  options?: never
  readOnly?: boolean
  value?: RadioValue | undefined
}

export type VRadioGroupProps<T extends RadioValue = RadioValue>
  = | OptionGroupProps<T>
    | ([RadioValue] extends [T] ? ChildGroupProps : never)

export interface VRadioProps {
  checked?: boolean
  children?: ReactNode
  className?: ClassValue
  defaultChecked?: boolean
  disabled?: boolean
  id?: string
  label?: ReactNode
  onChange?: ((value: RadioValue) => void) | undefined
  readOnly?: boolean
  shape?: RadioShape
  style?: MiniProgramHostProps['style']
  value: RadioValue
}

const RadioContext = createContext<{ group: UseRadioGroupResult, shape: RadioShape | undefined } | null>(null)

export function VRadioGroup<const List extends ChoiceList>(
  props: Omit<OptionGroupProps<ChoiceListValue<List>>, 'options'> & { options: List },
): ReactElement
export function VRadioGroup<T extends RadioValue>(props: OptionGroupProps<T>): ReactElement
export function VRadioGroup(props: VRadioGroupProps): ReactElement
export function VRadioGroup<T extends RadioValue>(props: OptionGroupProps<T> | ChildGroupProps) {
  if (props.options !== undefined) {
    if (props.children != null) { throw new TypeError('VRadioGroup accepts either options or children') }
    return <OptionGroup {...props} />
  }
  return <ChildGroup {...props} />
}

function OptionGroup<T extends RadioValue>(props: OptionGroupProps<T>) {
  const { items, group } = useChoiceOptions(props, false)
  return (
    <RadioRoot layout={props} group={group}>
      {items.map(({ value, label, className, disabled = false, readOnly = false }) => (
        <VRadio
          key={`${typeof value}:${value}`}
          value={value}
          className={className}
          disabled={disabled}
          readOnly={readOnly}
          label={label}
          onChange={props.onChange && (() => props.onChange?.(value))}
        />
      ))}
    </RadioRoot>
  )
}

function ChildGroup(props: ChildGroupProps) {
  const group = useChoiceGroup(props, props.onChange)
  return <RadioRoot layout={props} group={group}>{props.children}</RadioRoot>
}

function RadioRoot({ layout, group, children }: { layout: GroupLayout, group: UseRadioGroupResult, children: ReactNode }) {
  const classes = cn(
    'varo-radio-group',
    `varo-direction-${layout.direction ?? 'vertical'}`,
    `varo-disabled-${group.state.disabled.value}`,
    layout.className,
  )
  return (
    <RadioContext value={{ group, shape: layout.shape }}>
      <View {...choiceHostProps(layout.id, layout.style)} className={classes}>{children}</View>
    </RadioContext>
  )
}

function renderRadio(props: VRadioProps, group: UseRadioGroupResult, shape?: RadioShape) {
  const button = (props.shape ?? shape) === 'button'
  const label = props.children ?? props.label
  const attrs = group.api.getItemAttrs(props.value, props.disabled || props.readOnly)
  const disabled = Boolean(attrs['aria-disabled'])
  const classes = cn(
    'varo-radio varo-has-checked',
    button && 'varo-shape-button',
    `varo-checked-${attrs['aria-checked']}`,
    `varo-disabled-${disabled}`,
    props.className,
  )
  function select() {
    if (!disabled && group.events.select(props.value)) { props.onChange?.(props.value) }
  }

  return (
    <Button
      key={`${typeof props.value}:${props.value}`}
      {...choiceHostProps(props.id, props.style)}
      className={classes}
      disabled={disabled}
      onTap={select}
    >
      {!button && <View className="varo-radio__icon"><View className="varo-radio__dot" /></View>}
      {label != null && <View className="varo-radio__label">{label}</View>}
    </Button>
  )
}

function StandaloneRadio(props: VRadioProps) {
  const checked = useControllableValue(props.checked, props.defaultChecked ?? false)
  const group = useRadioGroup({
    value: computed(() => checked.value.value ? props.value : undefined),
    onValueChange: () => checked.onUpdate(true),
  })
  return renderRadio(props, group)
}

export function VRadio(props: VRadioProps) {
  const context = useContext(RadioContext)
  return context ? renderRadio(props, context.group, context.shape) : <StandaloneRadio {...props} />
}
