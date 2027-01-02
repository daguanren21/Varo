// Generated from registry/components/favorite/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { Ref } from 'react'
import type { ClassValue } from '../../lib/cn'
import type { ChangeGuardOptions } from '../../lib/varo-primitives'
import { ref, useSwitchRoot } from '@varo-ui/headless'
import { Button, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { useCheckedControl } from '../../lib/varo-primitives'

export interface FavoriteInstance {
  toggle: (checked?: boolean) => void
}

export interface VFavoriteProps extends ChangeGuardOptions<boolean> {
  checked?: boolean
  checkedText?: string
  className?: ClassValue
  defaultChecked?: boolean
  disabled?: boolean
  id?: string
  loading?: boolean
  loadingText?: string
  onChange?: (checked: boolean) => void
  readOnly?: boolean
  ref?: Ref<FavoriteInstance>
  style?: MiniProgramHostProps['style']
  text?: string
}

export function VFavorite(props: VFavoriteProps) {
  const control = useCheckedControl(props)
  const { attrs, events, state } = useSwitchRoot({
    checked: control.value,
    onCheckedChange: control.onUpdate,
    disabled: ref(props.disabled),
    loading: ref(props.loading),
    readonly: ref(props.readOnly),
  })
  const status = attrs.root['data-state']
  const locked = !state.interactive.value
  const label = state.checked.value ? props.checkedText ?? '已收藏' : props.text ?? '收藏'
  return (
    <Button
      key={`${status}:${locked}`}
      id={props.id}
      disabled={locked}
      style={props.style}
      className={cn('varo-favorite', `varo-state-${status}`, locked && 'varo-disabled-true', props.className)}
      onTap={(event) => {
        event.stopPropagation()
        events.toggle()
      }}
    >
      <View className="varo-favorite__icon" />
      <Text className="varo-favorite__label">{props.loading ? props.loadingText ?? '处理中' : label}</Text>
    </Button>
  )
}
