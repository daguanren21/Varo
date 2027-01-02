// Generated from registry/components/fixed-nav/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import type { DragBounds, DragPosition } from './drag'
import type { FixedNavItem } from './fixed-nav.types'
import { Button, Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { cn } from '../../lib/cn'
import { useVaroConfig } from '../../lib/varo-config'
import { useControllableValue } from '../../lib/varo-primitives'
import { NativeModalView, NativeTouchView } from '../../lib/varo-react-host'
import { mergeStyle } from '../../lib/varo-style'
import { FloatingViewport, useDragGesture } from './drag-gesture'
import { VIcon } from './icon'

export type { FixedNavItem } from './fixed-nav.types'

export interface VFixedNavProps {
  activeText?: string
  className?: ClassValue
  defaultDragPosition?: DragPosition
  defaultVisible?: boolean
  disabled?: boolean
  dragBounds?: DragBounds
  draggable?: boolean
  dragPosition?: DragPosition
  id?: string
  navList?: readonly FixedNavItem[]
  onDragPositionChange?: (next: DragPosition) => void
  onSelect?: (item: FixedNavItem, index: number) => void
  onVisibleChange?: (visible: boolean) => void
  position?: 'left' | 'right'
  snap?: boolean
  style?: MiniProgramHostProps['style']
  visible?: boolean
}

function FixedNavList({ navList, disabled, onSelect }: VFixedNavProps) {
  // Retire the previous native tap targets even if the new list reuses every id.
  const [snapshot, setSnapshot] = useState(() => ({ list: navList, revision: 0 }))
  if (snapshot.list !== navList) {
    setSnapshot({ list: navList, revision: snapshot.revision + 1 })
    return null
  }

  return (
    <View key={snapshot.revision} className="varo-fixed-nav__list">
      {navList?.map((item, index) => (
        <Button
          key={item.id == null ? `index:${index}` : `${typeof item.id}:${item.id}`}
          className="varo-fixed-nav__item"
          disabled={disabled}
          onTap={disabled ? undefined : () => onSelect?.(item, index)}
        >
          {item.icon && <VIcon className="varo-fixed-nav__icon" name={item.icon} size={18} />}
          <Text className="varo-fixed-nav__text">{item.text}</Text>
          {item.num != null && <Text className="varo-fixed-nav__badge">{item.num}</Text>}
        </Button>
      ))}
    </View>
  )
}

function DraggableNav({ dragBounds, dragPosition, defaultDragPosition, disabled, onDragPositionChange, snap, position, ...props }:
  VFixedNavProps & { dragBounds: DragBounds, toggle: () => void }) {
  const { current: { x, y }, bindings } = useDragGesture({
    bounds: dragBounds,
    defaultPosition: defaultDragPosition ?? { x: position === 'left' ? dragBounds.left : dragBounds.right, y: dragBounds.bottom },
    disabled,
    onClick: props.toggle,
    onPositionChange: onDragPositionChange,
    position: dragPosition,
    revision: String(props.visible),
    snap: snap === false ? false : 'x',
  })
  const Handle = disabled ? NativeTouchView : NativeModalView
  const left = x - dragBounds.left < dragBounds.right - x
  const below = y - dragBounds.top < dragBounds.bottom - y
  const style = mergeStyle({
    'transform': `translate3d(${x}px, ${y}px, 0)`,
    '--varo-nav-x': `${x}px`,
    '--varo-nav-y': `${y}px`,
  }, props.style)
  return (
    <View
      id={props.id}
      className={cn('varo-fixed-nav varo-fixed-nav--drag', left && 'varo-position-left', below && 'varo-nav-below', disabled && 'varo-disabled-true', props.className)}
      style={style}
    >
      <Handle className="varo-fixed-nav__trigger" value={{}} {...bindings}>{props.activeText}</Handle>
      {props.visible && Boolean(props.navList?.length) && (
        <FixedNavList navList={props.navList} disabled={disabled} onSelect={props.onSelect} />
      )}
    </View>
  )
}

export function VFixedNav(props: VFixedNavProps) {
  const { locale } = useVaroConfig()
  const activeText = props.activeText ?? (locale === 'en-US' ? 'Menu' : '导航')
  const visibility = useControllableValue(props.visible, props.defaultVisible ?? false, props.onVisibleChange)
  const visible = visibility.value.value
  const toggle = () => visibility.onUpdate(!visibility.value.value)
  if (props.draggable) {
    const render = (bounds: DragBounds, hidden = false) => (
      <DraggableNav {...props} dragBounds={bounds} disabled={props.disabled || hidden} activeText={activeText} visible={visible} toggle={toggle} />
    )
    return props.dragBounds ? render(props.dragBounds) : <FloatingViewport width={88} height={44}>{render}</FloatingViewport>
  }
  const classes = cn(
    'varo-fixed-nav',
    `varo-position-${props.position ?? 'right'}`,
    `varo-visible-${visible}`,
    props.disabled && 'varo-disabled-true',
    props.className,
  )

  return (
    <View id={props.id} className={classes} style={props.style}>
      <Button
        className="varo-fixed-nav__trigger"
        disabled={props.disabled}
        onTap={props.disabled ? undefined : toggle}
      >
        {activeText}
      </Button>
      {visible && Boolean(props.navList?.length) && (
        <FixedNavList navList={props.navList} disabled={props.disabled} onSelect={props.onSelect} />
      )}
    </View>
  )
}
