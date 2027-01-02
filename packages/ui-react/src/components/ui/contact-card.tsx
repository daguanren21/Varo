// Generated from registry/components/contact-card/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ClassValue } from '../../lib/cn'
import { Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { VAvatar } from './avatar'
import { VButton } from './button'

export interface VContactCardProps {
  avatar?: string
  busy?: boolean
  className?: ClassValue
  contactId: string
  description?: string
  detailText?: string
  disabled?: boolean
  error?: string
  id?: string
  name: string
  onDetail?: (contactId: string) => void
  selected?: boolean
  statusLabel?: string
  style?: MiniProgramHostProps['style']
}

export function VContactCard(props: VContactCardProps) {
  const { contactId, name, avatar, description, statusLabel, error, selected, busy, disabled, detailText = '详情', onDetail } = props
  if (typeof contactId !== 'string' || !contactId.trim()) { throw new TypeError('VContactCard requires a non-empty contactId') }
  const initial = typeof name === 'string' ? name.trimStart().codePointAt(0) : undefined
  if (initial == null) { throw new TypeError('VContactCard requires a non-empty name') }

  // Only the detail target needs a new host identity when the displayed contact or grant changes.
  const detailKey = onDetail
    ? JSON.stringify([props.id, contactId, name, avatar, description, statusLabel, error, detailText, selected, busy, disabled])
    : undefined
  return (
    <View
      id={props.id}
      className={cn('varo-contact-card', selected && 'varo-selected-true', props.className)}
      style={props.style}
      onTap={event => event.stopPropagation()}
    >
      <VAvatar className="varo-contact-card__avatar" src={avatar} fallback={String.fromCodePoint(initial)} />
      <View className="varo-contact-card__info">
        <Text className="varo-contact-card__name">{name}</Text>
        {statusLabel && <Text className="varo-contact-card__status">{statusLabel}</Text>}
        {selected && <Text className="varo-contact-card__selected">已展开</Text>}
        {description && <Text className="varo-contact-card__description">{description}</Text>}
        {busy && <Text className="varo-contact-card__busy">处理中</Text>}
        {error && <Text className="varo-contact-card__error">{error}</Text>}
      </View>
      {onDetail && (
        <VButton
          key={detailKey}
          className="varo-contact-card__detail"
          size="sm"
          variant="text"
          disabled={selected || busy || disabled}
          onClick={() => onDetail(contactId)}
        >
          {detailText}
        </VButton>
      )}
    </View>
  )
}
