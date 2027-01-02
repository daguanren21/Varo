// Generated from registry/components/member-card/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Button, Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { VAvatar } from './avatar'
import { VButton } from './button'
import { VTag } from './tag'

export interface MemberCardMetric {
  disabled?: boolean
  id: string
  label: string
  value: string | number
}

export interface VMemberCardProps {
  avatar?: string
  busy?: boolean
  className?: ClassValue
  description?: string
  disabled?: boolean
  id?: string
  level?: string
  memberId: string
  metrics?: readonly MemberCardMetric[]
  name: string
  onMetric?: (id: string) => void
  onSettings?: () => void
  settingsDisabled?: boolean
  settingsText?: string
  style?: MiniProgramHostProps['style']
}

function validateMetrics(metrics: readonly MemberCardMetric[]) {
  const ids = new Set<string>()
  const labels = new Set<string>()
  for (const { id, label, value } of metrics) {
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) { throw new TypeError('VMemberCard requires unique, non-empty metric IDs') }
    if (typeof label !== 'string' || !label.trim() || labels.has(label)) { throw new TypeError('VMemberCard requires unique, non-empty metric labels') }
    if (typeof value !== 'string' && (!Number.isSafeInteger(value) || value < 0)) {
      throw new RangeError('VMemberCard metric value must be a string or a non-negative safe integer')
    }
    ids.add(id)
    labels.add(label)
  }
}

export function VMemberCard(props: VMemberCardProps) {
  const { memberId, name, level, avatar, description, metrics, onSettings, onMetric, settingsText = '设置' } = props
  if (typeof memberId !== 'string' || !memberId.trim()) { throw new TypeError('VMemberCard requires a non-empty memberId') }
  const initial = typeof name === 'string' ? name.trimStart().codePointAt(0) : undefined
  if (initial == null) { throw new TypeError('VMemberCard requires a non-empty name') }
  if (metrics?.length) { validateMetrics(metrics) }

  const locked = Boolean(props.disabled || props.busy)
  const settingsDisabled = locked || !!props.settingsDisabled
  // A new member retires every target; changes to one shortcut retire only that target.
  const memberKey = onSettings || onMetric ? JSON.stringify([memberId, name, level, avatar, description]) : undefined
  return (
    <View
      key={memberKey}
      id={props.id}
      className={cn('varo-member-card', props.className)}
      style={props.style}
      onTap={event => event.stopPropagation()}
    >
      <VAvatar className="varo-member-card__avatar" size={48} src={avatar} fallback={String.fromCodePoint(initial)} />
      <View className="varo-member-card__info">
        <Text className="varo-member-card__name">{name}</Text>
        {level && <VTag className="varo-member-card__level" tone="primary" variant="solid" label={level} />}
        {description && <Text className="varo-member-card__description">{description}</Text>}
      </View>
      {onSettings && (
        <VButton
          key={`settings:${settingsDisabled}:${settingsText}`}
          className="varo-member-card__settings"
          size="sm"
          variant="text"
          disabled={settingsDisabled}
          onClick={() => onSettings()}
        >
          {settingsText}
        </VButton>
      )}
      {metrics && metrics.length > 0 && <View className="varo-member-card__separator" />}
      {metrics?.map(({ id, label, value, disabled }, index) => {
        const content = (
          <>
            <Text className="varo-member-card__value">{value}</Text>
            <Text className="varo-member-card__label">{label}</Text>
          </>
        )
        if (!onMetric) { return <View key={id} className="varo-member-card__metric">{content}</View> }
        const inactive = locked || !!disabled
        return (
          <Button
            key={JSON.stringify([id, index, label, value, inactive])}
            className={cn('varo-member-card__metric', inactive && 'varo-disabled-true')}
            disabled={inactive}
            onTap={inactive ? undefined : () => onMetric(id)}
          >
            {content}
          </Button>
        )
      })}
    </View>
  )
}
