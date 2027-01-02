// Generated from registry/components/tabs/react.tsx; edit the Registry source.
import type { TabsValue } from '@varo-ui/headless'
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { ref, useTabsRoot } from '@varo-ui/headless'
import { Button, View } from '@weapp-vite/react'
import { Children, createContext, Fragment, isValidElement, useContext, useId } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'

export interface VTabsProps {
  active?: TabsValue
  children?: ReactNode
  className?: ClassValue
  defaultActive?: TabsValue
  disabled?: boolean
  id?: string
  onChange?: (name: TabsValue) => void
  onClickTab?: (tab: { name: TabsValue, title: string }) => void
  style?: MiniProgramHostProps['style']
  type?: 'line' | 'card'
}

export interface VTabProps {
  children?: ReactNode
  className?: ClassValue
  disabled?: boolean
  id?: string
  name: TabsValue
  style?: MiniProgramHostProps['style']
  title?: string
}

const PanelId = createContext<string | null>(null)

export function VTabs(props: VTabsProps) {
  const rootId = useId()
  const selection = useControllableValue<TabsValue | undefined>(props.active, props.defaultActive, (name) => {
    if (name !== undefined) { props.onChange?.(name) }
  })
  const tabs = useTabsRoot({
    id: props.id ?? rootId,
    disabled: ref(props.disabled),
    value: selection.value,
    onValueChange: selection.onUpdate,
  })
  const triggers: ReactNode[] = []
  let panel: ReactNode

  function collect(children: ReactNode) {
    Children.forEach(children, (child) => {
      if (!isValidElement<VTabProps>(child)) { return }
      if (child.type === Fragment) { return collect(child.props.children) }
      if (child.type !== VTab) { return }

      const { name, title = String(name) } = child.props
      const attrs = tabs.api.getTriggerAttrs(name, child.props.disabled)
      const id = String(attrs.id)
      const active = Boolean(attrs['aria-selected'])
      const disabled = Boolean(attrs['aria-disabled'])
      if (active && child.props.children != null) {
        panel = <PanelId key={id} value={String(attrs['aria-controls'])}>{child}</PanelId>
      }

      function select() {
        tabs.events.select(name)
        props.onClickTab?.({ name, title })
      }
      triggers.push(
        <Button
          key={id}
          id={id}
          className={cn('varo-tabs__tab', `varo-active-${active}`, `varo-disabled-${disabled}`)}
          disabled={disabled}
          onTap={disabled ? undefined : select}
        >
          {title}
        </Button>,
      )
    })
  }
  collect(props.children)

  return (
    <View id={props.id} className={cn('varo-tabs', `varo-type-${props.type ?? 'line'}`, props.className)} style={props.style}>
      <View className="varo-tabs__nav">{triggers}</View>
      {panel}
    </View>
  )
}

export function VTab(props: VTabProps) {
  const panelId = useContext(PanelId)
  if (panelId === null) { throw new Error('VTab must be used inside VTabs') }
  return (
    <View id={props.id ?? panelId} className={cn('varo-tabs__panel', props.className)} style={props.style}>
      {props.children}
    </View>
  )
}
