// Generated from registry/components/searchbar/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import type { VInputProps } from './input'
import { Button, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useControllableValue } from '../../lib/varo-primitives'
import { VInput } from './input'

export interface VSearchbarProps extends Pick<VInputProps, 'adjustPosition' | 'autoFocus' | 'confirmHold' | 'confirmType' | 'cursorSpacing' | 'focus' | 'holdKeyboard'
  | 'maxLength' | 'onBlur' | 'onFocus' | 'onKeyboardHeightChange'> {
  actionText?: string
  className?: ClassValue
  clearable?: boolean
  defaultValue?: string
  disabled?: boolean
  id?: string
  inputAriaLabel?: string
  onCancel?: () => void
  onChange?: (value: string) => void
  onClear?: HostEventHandler
  onSearch?: (value: string) => void
  placeholder?: string
  readOnly?: boolean
  searchText?: string
  style?: MiniProgramHostProps['style']
  value?: string
}

export function VSearchbar(props: VSearchbarProps) {
  const { messages } = useVaroConfig()
  const { value, onUpdate } = useControllableValue(props.value, props.defaultValue ?? '', props.onChange)
  const editable = !props.disabled && !props.readOnly
  function search() {
    // A controlled owner may have rejected the host's draft. Both buttons
    // and keyboard confirmation submit the accepted value, never event.detail.
    if (!props.disabled) { props.onSearch?.(value.value) }
  }
  const clear: HostEventHandler = (event) => {
    if (!editable || !value.value) { return }
    onUpdate('')
    props.onClear?.(event)
  }

  return (
    <View id={props.id} className={cn('varo-searchbar', props.className)} style={props.style}>
      <VInput
        className="varo-searchbar__body"
        placeholder={props.placeholder ?? messages.search}
        clearable={false}
        ariaLabel={props.inputAriaLabel}
        adjustPosition={props.adjustPosition}
        confirmHold={props.confirmHold}
        cursorSpacing={props.cursorSpacing}
        holdKeyboard={props.holdKeyboard}
        onKeyboardHeightChange={props.onKeyboardHeightChange}
        autoFocus={props.autoFocus}
        focus={props.focus}
        maxLength={props.maxLength}
        confirmType={props.confirmType}
        onFocus={props.onFocus}
        onBlur={props.onBlur}
        onConfirm={props.onSearch && editable ? search : undefined}
        value={value.value}
        disabled={props.disabled}
        readOnly={props.readOnly}
        onChange={onUpdate}
      />
      {editable && props.clearable !== false && value.value !== '' && (
        <Button className="varo-searchbar__clear" onTap={clear}>{messages.clear}</Button>
      )}
      {props.onSearch && (
        <Button
          className="varo-searchbar__action"
          disabled={props.disabled}
          onTap={search}
        >
          {props.searchText ?? messages.search}
        </Button>
      )}
      {props.onCancel && (
        <Button
          className="varo-searchbar__cancel"
          disabled={props.disabled}
          onTap={() => { if (!props.disabled) { props.onCancel?.() } }}
        >
          {props.actionText ?? messages.cancel}
        </Button>
      )}
    </View>
  )
}
