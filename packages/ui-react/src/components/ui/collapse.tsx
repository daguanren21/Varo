// Generated from registry/components/collapse/react.tsx; edit the Registry source.
import type { AccordionValue, UseAccordionRootResult } from '@varo-ui/headless'
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { ref, useAccordionRoot } from '@varo-ui/headless'
import { Button, View } from '@weapp-vite/react'
import { createContext, useContext, useId } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'

export interface VCollapseProps {
  accordion?: boolean
  children?: ReactNode
  className?: ClassValue
  collapsible?: boolean
  defaultValue?: AccordionValue
  disabled?: boolean
  id?: string
  onChange?: (value: AccordionValue) => void
  style?: MiniProgramHostProps['style']
  value?: AccordionValue
}

export interface VCollapseItemProps {
  children?: ReactNode
  className?: ClassValue
  disabled?: boolean
  id?: string
  style?: MiniProgramHostProps['style']
  title?: ReactNode
  value: string
}

const CollapseContext = createContext<UseAccordionRootResult | null>(null)

export function VCollapse(props: VCollapseProps) {
  const id = useId()
  // A controlled accordion can explicitly clear its single open panel with undefined.
  const controlled = 'value' in props
  const local = useControllableValue<AccordionValue>(undefined, props.defaultValue, (next) => {
    props.onChange?.(Array.isArray(next) ? next.slice() : next)
  })
  const collapse = useAccordionRoot({
    id: props.id ?? id,
    type: props.accordion ? 'single' : 'multiple',
    collapsible: props.collapsible ?? true,
    disabled: ref(props.disabled),
    value: controlled ? ref(props.value) : local.value,
    onValueChange: controlled ? props.onChange : local.onUpdate,
  })
  const classes = cn('varo-collapse', `varo-type-${collapse.state.type.value}`, `varo-disabled-${collapse.state.disabled.value}`, props.className)

  return (
    <CollapseContext value={collapse}>
      <View id={props.id} className={classes} style={props.style}>{props.children}</View>
    </CollapseContext>
  )
}

export function VCollapseItem(props: VCollapseItemProps) {
  const collapse = useContext(CollapseContext)
  if (!collapse) { throw new Error('VCollapseItem must be used inside VCollapse') }

  const attrs = collapse.api.getTriggerAttrs(props.value, props.disabled)
  const disabled = Boolean(attrs['aria-disabled'])
  const open = Boolean(attrs['aria-expanded'])
  const classes = cn('varo-collapse-item', `varo-state-${attrs['data-state']}`, `varo-disabled-${disabled}`, props.className)

  return (
    <View id={props.id} className={classes} style={props.style}>
      <Button
        id={String(attrs.id)}
        className="varo-collapse-item__trigger"
        disabled={disabled}
        onTap={() => collapse.events.toggle(props.value, props.disabled)}
      >
        {props.title ?? props.value}
        <View className="varo-collapse-item__chevron" />
      </Button>
      {open && (
        <View id={String(attrs['aria-controls'])} className="varo-collapse-item__content">{props.children}</View>
      )}
    </View>
  )
}
