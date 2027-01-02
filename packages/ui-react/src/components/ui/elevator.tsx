// Generated from registry/components/elevator/react.tsx; edit the Registry source.
import type { HostEventHandler, MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Button, View } from '@weapp-vite/react'
import { useLayoutEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { useControllableValue } from '../../lib/varo-primitives'
import { NativeScrollView } from '../../lib/varo-react-host'

type Title = string | number
export type ElevatorItem = string | number | { id?: string | number, text?: string, title?: string, value?: string | number }

export interface ElevatorGroup {
  title: Title
  items?: readonly ElevatorItem[]
}

export interface VElevatorProps<Group extends ElevatorGroup = ElevatorGroup> {
  activeIndex?: Title
  className?: ClassValue
  defaultActiveIndex?: Title
  id?: string
  indexes?: readonly Group[]
  onChange?: (title: Group['title']) => void
  onClickItem?: (item: ElevatorItem, title: Group['title']) => void
  style?: MiniProgramHostProps['style']
}

const viewport = { height: 324 }
const heading = { height: 36 }
const row = { height: 44 }
const gap = { marginBottom: 10 }
const lastGroup = { minHeight: viewport.height }
const indexButton = { height: 32 }

function measure<Group extends ElevatorGroup>(indexes: readonly Group[] | undefined, revision: number) {
  let top = 0
  const sections = indexes?.map((group) => {
    const start = top
    top += heading.height + row.height * (group.items?.length ?? 0) + gap.marginBottom
    return { group, start }
  }) ?? []
  return { indexes, revision, sections }
}

export function VElevator<Group extends ElevatorGroup>({
  activeIndex,
  className,
  defaultActiveIndex,
  id,
  indexes,
  onChange,
  onClickItem,
  style,
}: VElevatorProps<Group>) {
  const selection = useControllableValue<Title | undefined>(activeIndex, defaultActiveIndex ?? indexes?.[0]?.title)
  const [layout, setLayout] = useState(() => measure(indexes, 0))
  const [position, setPosition] = useState<{ index: number, top: number }>()
  const { sections, revision } = layout
  const active = Math.max(0, sections.findIndex(section => section.group.title === selection.value.value))

  // Preserve the native offset on a manual crossing, not just the heading's
  // offset. If controlled selection refused it, reissue the accepted position.
  useLayoutEffect(() => {
    if (position && position.index !== active) { setPosition(undefined) }
  }, [active, position])

  if (layout.indexes !== indexes) {
    // Invalidate queued native events even when the replacement reuses all IDs.
    setLayout(measure(indexes, revision + 1))
    setPosition(undefined)
    return null
  }

  function select(index: number, top?: number) {
    if (index === active) { return }
    const { title } = sections[index].group
    if (top != null) { setPosition({ index, top: Math.max(0, top) }) }
    selection.onUpdate(title)
    onChange?.(title)
  }

  const scroll: HostEventHandler = ({ detail, target, currentTarget }) => {
    const top = detail.scrollTop
    if (target !== currentTarget || !sections.length || typeof top !== 'number' || !Number.isFinite(top)) { return }
    let index = active
    while (index > 0 && top < sections[index].start) { index-- }
    while (index + 1 < sections.length && top >= sections[index + 1].start) { index++ }
    select(index, top)
  }

  const railSize = sections.length * indexButton.height
  const railHeight = Math.min(viewport.height, railSize)
  const center = active * indexButton.height - (railHeight - indexButton.height) / 2
  const railTop = Math.min(railSize - railHeight, Math.max(0, center))
  return (
    <View key={revision} id={id} className={cn('varo-elevator', className)} style={style}>
      <NativeScrollView
        className="varo-elevator__content"
        style={viewport}
        value={{ scrollTop: position?.top ?? sections[active]?.start ?? 0, scrollWithAnimation: false }}
        onScroll={scroll}
      >
        {sections.map(({ group }, index) => (
          <View
            key={`${typeof group.title}:${group.title}`}
            className={`varo-elevator__group varo-active-${active === index}`}
            style={index === sections.length - 1 ? lastGroup : gap}
          >
            <View className="varo-elevator__title" style={heading}>{group.title}</View>
            {group.items?.map((item, itemIndex) => (
              <Button
                key={itemIndex}
                className="varo-elevator__item"
                style={row}
                onTap={() => onClickItem?.(item, group.title)}
              >
                {typeof item === 'object' ? item.text ?? item.title ?? item.value ?? item.id : item}
              </Button>
            ))}
          </View>
        ))}
      </NativeScrollView>
      {sections.length > 0 && (
        <NativeScrollView className="varo-elevator__indexes" style={{ height: railHeight }} value={{ scrollTop: railTop }}>
          {sections.map(({ group }, index) => (
            <Button
              key={`${typeof group.title}:${group.title}`}
              className={`varo-elevator__index varo-active-${active === index}`}
              style={indexButton}
              onTap={() => select(index)}
            >
              {group.title}
            </Button>
          ))}
        </NativeScrollView>
      )}
    </View>
  )
}
