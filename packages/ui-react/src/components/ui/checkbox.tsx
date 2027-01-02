// Generated from registry/components/checkbox/react.tsx; edit the Registry source.
import type { CheckboxGroupItem, CheckboxValue, Ref as StateRef } from '@varo-ui/headless'
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactElement, ReactNode, Ref } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { ChangeGuardOptions } from '../../lib/varo-primitives'
import { createCheckboxGroupSelection, ref, useCheckboxRoot } from '@varo-ui/headless'
import { Button, View } from '@weapp-vite/react'
import { Children, Fragment, isValidElement, useImperativeHandle, useLayoutEffect, useMemo, useRef } from 'react'
import { cn } from '../../lib/cn'
import { useCheckedControl, useControllableValue } from '../../lib/varo-primitives'
import { checkboxBulkKey } from './checkbox-bulk-key'

export type { CheckboxValue }

export interface CheckboxInstance {
  toggle: (checked?: boolean) => void
}

export interface VCheckboxProps extends ChangeGuardOptions<boolean> {
  checked?: boolean
  children?: ReactNode
  className?: ClassValue
  defaultChecked?: boolean
  disabled?: boolean
  id?: string
  indeterminate?: boolean
  invalid?: boolean
  label?: ReactNode
  onChange?: (checked: boolean) => void
  readOnly?: boolean
  ref?: Ref<CheckboxInstance>
  style?: MiniProgramHostProps['style']
  value?: CheckboxValue
}

export interface VCheckboxOption<T extends CheckboxValue = CheckboxValue> {
  className?: ClassValue
  disabled?: boolean
  invalid?: boolean
  label: ReactNode
  readOnly?: boolean
  value: T
}

export interface CheckboxGroupInstance {
  toggle: (checked?: boolean) => boolean
  reverse: () => boolean
}

interface GroupProps<T extends CheckboxValue> {
  className?: ClassValue
  defaultValue?: readonly T[]
  direction?: 'horizontal' | 'vertical'
  disabled?: boolean
  id?: string
  invalid?: boolean
  max?: number
  min?: number
  onChange?: (next: T[]) => void
  readOnly?: boolean
  ref?: Ref<CheckboxGroupInstance>
  selectAllLabel?: ReactNode
  style?: MiniProgramHostProps['style']
  value?: readonly T[]
}

// JSX elements erase their value type. Only an options array can prove a
// narrower type for the values passed to the owner's change handler.
type OptionGroupProps<T extends CheckboxValue> = GroupProps<T> & {
  options: readonly VCheckboxOption<T>[]
  children?: never
}

type ChildGroupProps = GroupProps<CheckboxValue> & {
  children?: ReactNode
  options?: never
}

export type VCheckboxGroupProps<T extends CheckboxValue = CheckboxValue>
  = | OptionGroupProps<T>
    | ([CheckboxValue] extends [T] ? ChildGroupProps : never)

interface CheckboxButtonProps extends Omit<VCheckboxProps, 'checked' | 'defaultChecked'> {
  checked: StateRef<boolean>
  part?: 'item' | 'all'
  blocked?: boolean
}

function CheckboxButton(props: CheckboxButtonProps) {
  const { attrs, events, state } = useCheckboxRoot({
    checked: props.checked,
    onCheckedChange: props.onChange,
    disabled: ref(props.disabled),
    indeterminate: ref(props.indeterminate),
    readonly: ref(props.readOnly),
  })
  const label = props.children ?? props.label
  const disabled = state.disabled.value || (!state.readonly.value && props.blocked === true)
  const classes = cn(
    'varo-checkbox varo-has-checked',
    props.part && `varo-checkbox-group__${props.part}`,
    `varo-state-${attrs.root['data-state']}`,
    `varo-checked-${state.checked.value}`,
    `varo-disabled-${disabled}`,
    `varo-indeterminate-${state.indeterminate.value}`,
    `varo-invalid-${props.invalid ?? false}`,
    `varo-readonly-${state.readonly.value}`,
    props.className,
  )

  return (
    <Button id={props.id} className={classes} style={props.style} disabled={!state.interactive.value || props.blocked === true} onTap={events.toggle}>
      <View className="varo-checkbox__icon" />
      {props.part ? label : label != null && <View className="varo-checkbox__label">{label}</View>}
    </Button>
  )
}

export function VCheckbox(props: VCheckboxProps) {
  const control = useCheckedControl(props)
  return <CheckboxButton {...props} ref={undefined} checked={control.value} onChange={control.onUpdate} />
}

interface GroupItem<T extends CheckboxValue> extends CheckboxGroupItem<T> {
  props: VCheckboxProps
}

function collectChildren(children: ReactNode) {
  const items: GroupItem<CheckboxValue>[] = []
  function collect(nodes: ReactNode) {
    Children.forEach(nodes, (child) => {
      if (child == null) { return }
      if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment) { return collect(child.props.children) }
      if (!isValidElement<VCheckboxProps>(child) || child.type !== VCheckbox || child.props.value === undefined) {
        throw new TypeError('VCheckboxGroup requires VCheckbox children with a value')
      }
      if (child.props.beforeChange || child.props.onReject || child.props.ref) {
        throw new TypeError('beforeChange, onReject and ref require a standalone VCheckbox')
      }
      const { value, disabled, readOnly } = child.props
      items.push({ value, disabled, readonly: readOnly, props: child.props })
    })
  }
  collect(children)
  return items
}

export function VCheckboxGroup<T extends CheckboxValue>(props: OptionGroupProps<T>): ReactElement
export function VCheckboxGroup(props: VCheckboxGroupProps): ReactElement
export function VCheckboxGroup<T extends CheckboxValue>(props: OptionGroupProps<T> | ChildGroupProps) {
  const options = useMemo(() => props.options?.map(({ value, disabled, readOnly, label, className, invalid }) => ({
    value,
    disabled,
    readonly: readOnly,
    props: { label, className, invalid },
  })) ?? [], [props.options])
  const children = useMemo(() => collectChildren(props.children), [props.children])
  if (props.options !== undefined) {
    if (props.children != null) { throw new TypeError('VCheckboxGroup accepts either options or children') }
    return <GroupControl<T> {...props} items={options} />
  }
  return <GroupControl<CheckboxValue> key="children" {...props} items={children} />
}

function GroupControl<T extends CheckboxValue>({ items, ...props }: GroupProps<T> & { items: readonly GroupItem<T>[] }) {
  const initial = useMemo(() => props.defaultValue?.slice() ?? [], [])
  const control = useControllableValue<readonly T[]>(props.value, initial)
  const actions = useRef<CheckboxGroupInstance | null>(null)
  function snapshot() {
    return createCheckboxGroupSelection({
      items,
      value: control.value.value,
      disabled: props.disabled,
      readonly: props.readOnly,
      min: props.min,
      max: props.max,
    })
  }
  const value = control.value.value
  const selection = snapshot()
  // A batched tap or ref call can follow an accepted edit before React commits.
  function current() {
    return control.value.value === value ? selection : snapshot()
  }
  function commit(next: T[] | undefined) {
    if (!actions.current || !next) { return false }
    control.onUpdate(next)
    props.onChange?.(props.value === undefined ? next.slice() : next)
    return true
  }
  function toggle(checked?: boolean) {
    return commit(current().toggleAll(checked))
  }
  function toggleItem(item: GroupItem<T>) {
    const before = current()
    if (commit(before.toggle(item.value))) { item.props.onChange?.(!before.isChecked(item.value)) }
  }

  useLayoutEffect(() => {
    actions.current = { toggle, reverse: () => commit(current().reverse()) }
    return () => { actions.current = null }
  })
  useImperativeHandle(props.ref, () => ({
    toggle: checked => actions.current?.toggle(checked) ?? false,
    reverse: () => actions.current?.reverse() ?? false,
  }), [])

  const classes = cn(
    'varo-checkbox-group',
    `varo-direction-${props.direction ?? 'vertical'}`,
    `varo-disabled-${props.disabled ?? false}`,
    `varo-readonly-${props.readOnly ?? false}`,
    `varo-invalid-${props.invalid ?? false}`,
    props.className,
  )
  return (
    <View id={props.id} className={classes} style={props.style}>
      {props.selectAllLabel != null && (
        <CheckboxButton
          key={checkboxBulkKey(items)}
          part="all"
          label={props.selectAllLabel}
          checked={ref(selection.checked)}
          indeterminate={selection.indeterminate}
          disabled={props.disabled}
          readOnly={props.readOnly}
          invalid={props.invalid}
          blocked={!selection.canToggleAll}
          onChange={() => toggle()}
        />
      )}
      {items.map(item => (
        <CheckboxButton
          key={`${typeof item.value}:${item.value}`}
          {...item.props}
          part="item"
          checked={ref(selection.isChecked(item.value))}
          disabled={props.disabled || item.disabled}
          readOnly={props.readOnly || item.readonly}
          invalid={props.invalid || item.props.invalid}
          blocked={!selection.canToggle(item.value)}
          onChange={() => toggleItem(item)}
        />
      ))}
    </View>
  )
}
