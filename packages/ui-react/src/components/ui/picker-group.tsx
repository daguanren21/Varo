// Generated from registry/components/picker-group/react.tsx; edit the Registry source.
import type { PickerConfirmation, PickerDraftChange, PickerValue, VPickerProps } from './picker'
import type { PickerSelection } from './picker-selection'
import { Button, Text, View } from '@weapp-vite/react'
import { useLayoutEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useControllableValue } from '../../lib/varo-primitives'
import { VPickerView } from './picker'
import { pickerConfirmation, resolvePicker, sameValues } from './picker-selection'

export interface PickerGroupItem {
  title: string
  columns: VPickerProps['columns']
}

export interface VPickerGroupProps extends Omit<VPickerProps, 'columns' | 'value' | 'defaultValue' | 'onChange' | 'onDraftChange' | 'onConfirm'> {
  active?: number
  defaultActive?: number
  defaultValue?: readonly PickerValue[]
  items: readonly PickerGroupItem[]
  onActiveChange?: (index: number) => void
  onChange?: (value: readonly PickerValue[]) => void
  onConfirm?: (selections: readonly PickerConfirmation[]) => void
  onDraftChange?: (tabIndex: number, draft: PickerDraftChange) => void
  value?: readonly PickerValue[]
}

interface GroupDraft {
  base: readonly PickerValue[]
  titles: string[]
  edits: (PickerSelection | undefined)[]
}

function sameGroup(left: readonly PickerValue[], right: readonly PickerValue[]) {
  return left.length === right.length && left.every((value, index) => sameValues(value, right[index]))
}

export function VPickerGroup(props: VPickerGroupProps) {
  const { messages } = useVaroConfig()
  const { items } = props
  const visibility = useControllableValue(props.visible, props.defaultVisible ?? false, props.onVisibleChange)
  const tab = useControllableValue(props.active, props.defaultActive ?? 0, props.onActiveChange)
  const committed = useControllableValue<readonly PickerValue[]>(props.value, props.defaultValue ?? [])
  const [draft, setDraft] = useState<GroupDraft>()
  const visible = visibility.value.value
  const base = committed.value.value
  const active = items[tab.value.value] ? tab.value.value : 0
  const editing = visible && draft && sameGroup(base, draft.base) && draft.titles.length === items.length
    && items.every((item, index) => item.title === draft.titles[index])
  const panels = visible
    ? items.map((item, index) => {
        const edit = editing ? draft.edits[index] : undefined
        const { selected } = resolvePicker(item.columns, edit ?? base[index])
        return { selected, edit, values: selected.map(option => option?.value) }
      })
    : []

  useLayoutEffect(() => {
    if (!draft) { return }
    if (!editing) { setDraft(undefined) }
    else if (panels.some(({ edit, values }) => edit && !sameValues(edit, values))) {
      setDraft({ ...draft, edits: panels.map(({ edit, values }) => edit && values) })
    }
  }, [draft, editing, panels])

  if (!visible) { return null }
  const blocked = props.disabled || props.confirmDisabled || !items.length || panels.some(panel => panel.selected.includes(undefined))

  function change(payload: PickerDraftChange) {
    if (props.disabled || !visibility.value.value) { return }
    const edits = panels.map(panel => panel.edit)
    edits[active] = Array.isArray(payload.value) ? payload.value.slice() : [payload.value]
    setDraft({ base, titles: items.map(item => item.title), edits })
    props.onDraftChange?.(active, payload)
  }

  function confirm() {
    if (blocked || !visibility.value.value) { return }
    const selections: PickerConfirmation[] = []
    for (const panel of panels) {
      const result = pickerConfirmation(panel.selected)
      if (!result) { return }
      selections.push(result)
    }
    const next = selections.map(selection => selection.value)
    setDraft(undefined)
    if (!sameGroup(base, next)) {
      committed.onUpdate(next.map(value => Array.isArray(value) ? value.slice() : value))
      props.onChange?.(next.map(value => Array.isArray(value) ? value.slice() : value))
    }
    props.onConfirm?.(selections)
    visibility.onUpdate(false)
  }

  function cancel() {
    setDraft(undefined)
    props.onCancel?.()
    visibility.onUpdate(false)
  }

  return (
    <View id={props.id} className={cn('varo-picker varo-picker-group', props.className)} style={props.style}>
      <View className="varo-picker__toolbar">
        <Button className="varo-picker__cancel varo-picker-group__cancel" onTap={cancel}>{props.cancelText ?? messages.cancel}</Button>
        <Text className="varo-picker__title">{props.title}</Text>
        <Button className={cn('varo-picker__confirm varo-picker-group__confirm', blocked && 'varo-disabled-true')} disabled={blocked} onTap={confirm}>
          {props.confirmText ?? messages.confirm}
        </Button>
      </View>
      <View className="varo-picker-group__tabs">
        {items.map(({ title }, index) => (
          <Button
            key={index}
            className={cn('varo-picker-group__tab', active === index && 'varo-active-true')}
            disabled={props.disabled}
            onTap={() => { if (!props.disabled && active !== index) { tab.onUpdate(index) } }}
          >
            <Text>{title}</Text>
            <Text className="varo-picker-group__summary">{panels[index].selected.map(option => option?.label ?? messages.empty).join(' / ')}</Text>
          </Button>
        ))}
      </View>
      {items.length
        ? (
            <VPickerView key={active} columns={items[active].columns} value={panels[active].values} disabled={props.disabled} onDraftChange={change} />
          )
        : <Text className="varo-picker-group__empty">{messages.empty}</Text>}
    </View>
  )
}
