// Generated from registry/components/select/react.tsx; edit the Registry source.
import type { SelectValue, VSelectOption } from '@varo-ui/headless'
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { clearSelectValue, filterSelectOptions, ref, useSelectRoot } from '@varo-ui/headless'
import { Button, Input, Text, View } from '@weapp-vite/react'
import { useLayoutEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useControllableValue } from '../../lib/varo-primitives'

export interface VSelectProps {
  className?: ClassValue
  clearable?: boolean
  defaultOpen?: boolean
  defaultValue?: SelectValue
  disabled?: boolean
  filterable?: boolean
  id?: string
  multiple?: boolean
  onChange?: (value: SelectValue) => void
  onClear?: () => void
  onOpenChange?: (open: boolean) => void
  onSearch?: (query: string) => void
  open?: boolean
  options?: VSelectOption[]
  placeholder?: string
  readOnly?: boolean
  style?: MiniProgramHostProps['style']
  value?: SelectValue
}

export function VSelect(props: VSelectProps) {
  const { messages } = useVaroConfig()
  const options = props.options ?? []
  // Clearing a controlled single selection supplies undefined, not an uncontrolled default.
  const controlled = 'value' in props
  const local = useControllableValue<SelectValue>(undefined, props.defaultValue, (next) => {
    props.onChange?.(Array.isArray(next) ? next.slice() : next)
  })
  const visibility = useControllableValue(props.open, props.defaultOpen ?? false, props.onOpenChange)
  const { api, attrs, events, state } = useSelectRoot({
    disabled: ref(props.disabled),
    multiple: ref(props.multiple),
    open: visibility.value,
    options: ref(options),
    placeholder: ref(props.placeholder ?? messages.select),
    readonly: ref(props.readOnly),
    value: controlled ? ref(props.value) : local.value,
    onOpenChange(next) {
      if (next !== visibility.value.value) { visibility.onUpdate(next) }
    },
    onValueChange: controlled ? props.onChange : local.onUpdate,
  })
  const open = state.open.value && !state.disabled.value
  const filterable = props.filterable && !state.readonly.value
  const [query, setQuery] = useState<string>()
  useLayoutEffect(() => {
    if (query !== undefined && (!open || !filterable)) { setQuery(undefined) }
  }, [filterable, open, query])

  const selected = attrs.value['data-placeholder'] === 'false'
  const clearable = props.clearable && selected && state.interactive.value
  const value = state.value.value
  const visibleOptions = open && filterable && query ? filterSelectOptions(options, query) : options
  const classes = cn(
    'varo-select',
    `varo-open-${open}`,
    `varo-disabled-${state.disabled.value}`,
    `varo-readonly-${state.readonly.value}`,
    `varo-multiple-${state.multiple.value}`,
    clearable && 'varo-clear-active-true',
    props.className,
  )

  const search: HostEventHandler = ({ detail }) => {
    const text = detail.value
    if (!state.interactive.value || typeof text !== 'string' || text === query) { return }
    setQuery(text)
    if (!state.open.value) { events.open() }
    props.onSearch?.(text)
  }

  function clear() {
    if (attrs.value['data-placeholder'] === 'true' || !api.setValue(clearSelectValue(state.multiple.value))) { return }
    setQuery(undefined)
    props.onClear?.()
  }

  return (
    <View id={props.id} className={classes} style={props.style}>
      {open && <View className="varo-select__dismiss" onTap={events.close} />}
      <View className={cn('varo-select__trigger', `varo-open-${open}`)}>
        {filterable
          ? (
              <Input
                key={state.disabled.value ? 'locked' : 'editable'}
                className={cn('varo-select__control varo-select__filter-input', selected && query === undefined && 'varo-select__value')}
                value={query ?? (selected ? state.displayValue.value : '')}
                placeholder={state.placeholder.value}
                disabled={state.disabled.value}
                onTap={events.open}
                onInput={search}
              />
            )
          : (
              <Button
                className={cn('varo-select__control', selected ? 'varo-select__value' : 'varo-select__placeholder')}
                disabled={state.disabled.value}
                onTap={events.toggle}
              >
                {state.displayValue.value}
              </Button>
            )}
        {clearable && (
          <Button
            key={JSON.stringify([props.id, state.multiple.value, Array.isArray(value) ? [...value] : value])}
            className="varo-select__clear"
            onTap={clear}
          />
        )}
        <Button className="varo-select__toggle" disabled={state.disabled.value} onTap={events.toggle}>
          <View className="varo-select__arrow" />
        </Button>
      </View>
      {open && (
        <View className="varo-select__panel varo-select__options">
          {visibleOptions.map((option) => {
            const active = api.getItemAttrs(option)['aria-selected']
            const disabled = !state.interactive.value || Boolean(option.disabled)
            return (
              <Button
                key={`${typeof option.value}:${option.value}`}
                className={cn('varo-select__option', `varo-active-${active}`, disabled && 'varo-disabled-true')}
                disabled={disabled}
                onTap={() => events.select(option)}
              >
                {option.label}
              </Button>
            )
          })}
          {visibleOptions.length === 0 && <Text className="varo-select__empty">{messages.noMatch}</Text>}
          {state.multiple.value && <Button className="varo-select__confirm" onTap={events.close}>{messages.done}</Button>}
        </View>
      )}
    </View>
  )
}
