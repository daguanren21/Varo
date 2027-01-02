// Generated from registry/components/tree-select/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactElement } from 'react'
import type { ClassValue } from '../../lib/cn'
import { createCheckboxGroupSelection } from '@varo-ui/headless'
import { Button, Text, View } from '@weapp-vite/react'
import { Fragment, useMemo, useState } from 'react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useControllableValue } from '../../lib/varo-primitives'

type Key = string | number

export interface TreeSelectOption<T extends Key = Key> {
  value: T
  label: string
  disabled?: boolean
}

export interface TreeSelectGroup<T extends Key = Key> extends TreeSelectOption {
  children: readonly TreeSelectOption<T>[]
}

interface Layout {
  active?: Key | undefined
  defaultActive?: Key
  onActiveChange?: (active: Key) => void
  disabled?: boolean
  readOnly?: boolean
  emptyText?: string
  className?: ClassValue
  style?: MiniProgramHostProps['style']
  id?: string
}

type Choice<T> = {
  multiple?: false
  value?: T | undefined
  defaultValue?: T
  onChange?: (value: T) => void
  min?: never
  max?: never
} | {
  multiple: true
  value?: readonly T[] | undefined
  defaultValue?: readonly T[]
  onChange?: (values: T[]) => void
  min?: number
  max?: number
}

export type VTreeSelectProps<T extends Key = Key> = Layout & { options: readonly TreeSelectGroup<T>[] } & Choice<T>

function assertKey(value: Key) {
  if (typeof value !== 'string' && !Number.isFinite(value)) { throw new TypeError('VTreeSelect requires string or finite number keys') }
}

function validate(item: TreeSelectOption, seen: Set<Key>) {
  assertKey(item.value)
  if (seen.has(item.value)) { throw new Error(`Duplicate VTreeSelect value: ${item.value}`) }
  if (!item.label.trim()) { throw new TypeError('VTreeSelect requires non-empty labels') }
  seen.add(item.value)
}

export function VTreeSelect<const List extends readonly TreeSelectGroup[]>(
  props: Layout & { options: List } & Choice<List[number]['children'][number]['value']>,
): ReactElement
export function VTreeSelect<T extends Key>(props: VTreeSelectProps<T>): ReactElement
export function VTreeSelect<T extends Key>(props: VTreeSelectProps<T>) {
  const { options, id, className, style } = props
  const controlled = 'active' in props
  const first = useMemo(() => {
    const groups = new Set<Key>()
    const items = new Set<Key>()
    for (const group of options) {
      validate(group, groups)
      for (const item of group.children) { validate(item, items) }
    }
    return options.find(group => !group.disabled)
  }, [options])
  const active = useControllableValue<Key | undefined>(props.active, props.defaultActive ?? first?.value)
  const requested = controlled ? props.active : active.value.value
  if (requested !== undefined) { assertKey(requested) }
  const group = options.find(item => item.value === requested && !item.disabled) ?? (controlled ? undefined : first)
  const locked = Boolean(props.disabled || props.readOnly || (controlled && !props.onActiveChange))
  const context = JSON.stringify([id, group?.value, controlled, locked, options.map(item => item.value)])

  return (
    <View id={id} className={cn('varo-tree-select', className)} style={style} onTap={event => event.stopPropagation()}>
      <View className="varo-tree-select__groups">
        <Fragment key={context}>
          {options.map(({ value, label, disabled }) => {
            const current = value === group?.value
            const blocked = locked || !!disabled
            return (
              <Button
                key={JSON.stringify([value, label, blocked])}
                className={cn('varo-tree-select__group', current && 'varo-active-true', blocked && 'varo-disabled-true')}
                disabled={blocked}
                onTap={blocked || current
                  ? undefined
                  : () => {
                      if (!controlled) { active.onUpdate(value) }
                      props.onActiveChange?.(value)
                    }}
              >
                {label}
              </Button>
            )
          })}
        </Fragment>
      </View>
      <Choices key={props.multiple ? 'many' : 'one'} {...props} group={group} />
    </View>
  )
}

const empty: readonly never[] = []

function Choices<T extends Key>(props: VTreeSelectProps<T> & { group?: TreeSelectGroup<T> }) {
  const { locale, messages } = useVaroConfig()
  const { group, min, max } = props
  const controlled = 'value' in props
  const [initial] = useState(() => props.multiple ? props.defaultValue?.slice() ?? empty : props.defaultValue)
  const local = useControllableValue<T | readonly T[] | undefined>(undefined, initial)
  const current = controlled ? props.value : local.value.value
  const locked = !!(props.disabled || props.readOnly || (controlled && !props.onChange))
  const items = group?.children ?? empty
  const selection = props.multiple
    ? createCheckboxGroupSelection<T>({
        items,
        value: Array.isArray(current) ? current : empty,
        min,
        max,
        disabled: locked,
      })
    : undefined
  if (current !== undefined && typeof current !== 'object') { assertKey(current) }
  const context = JSON.stringify([
    props.id,
    Array.isArray(current) ? [...current] : current,
    controlled,
    locked,
    min,
    max,
    group?.label,
    items.map(item => item.value),
  ])

  function choose(value: T) {
    if (!controlled && local.value.value !== current) { return }
    if (props.multiple) {
      const next = selection!.toggle(value)
      if (!next) { return }
      if (!controlled) { local.onUpdate(next) }
      props.onChange?.(controlled ? next : next.slice())
    }
    else {
      if (!controlled) { local.onUpdate(value) }
      props.onChange?.(value)
    }
  }

  return (
    <View key={JSON.stringify(group?.value)} className="varo-tree-select__options">
      {!items.length && <Text className="varo-tree-select__empty">{props.emptyText ?? messages.empty}</Text>}
      <Fragment key={context}>
        {items.map(({ value, label, disabled }) => {
          const checked = selection ? selection.isChecked(value) : value === current
          const blocked = selection ? !selection.canToggle(value) : locked || !!disabled || checked
          return (
            <Button
              key={JSON.stringify([value, label, disabled])}
              className={cn('varo-tree-select__option', checked && 'varo-active-true', blocked && 'varo-disabled-true')}
              disabled={blocked}
              onTap={blocked ? undefined : () => choose(value)}
            >
              <Text className="varo-tree-select__label">{label}</Text>
              {checked && <Text className="varo-tree-select__status">{locale === 'en-US' ? 'Selected' : '已选'}</Text>}
            </Button>
          )
        })}
      </Fragment>
    </View>
  )
}
