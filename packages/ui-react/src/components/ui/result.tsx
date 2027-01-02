// Generated from registry/components/result/react.tsx; edit the Registry source.
import type { MiniProgramHostProps } from '@weapp-vite/react'
import type { ReactNode } from 'react'
import type { ClassValue } from '../../lib/cn'
import { Text, View } from '@weapp-vite/react'
import { cn } from '../../lib/cn'
import { VButton } from './button'
import { VIcon } from './icon'

const statuses = ['info', 'success', 'warning', 'error'] as const
export type ResultStatus = typeof statuses[number]

export interface ResultAction {
  text: string
  onClick: () => void
  disabled?: boolean
}

export interface VResultProps {
  title: string
  status?: ResultStatus
  description?: string
  resultId?: string
  icon?: ReactNode
  children?: ReactNode
  primary?: ResultAction
  secondary?: ResultAction
  disabled?: boolean
  busy?: boolean
  id?: string
  className?: ClassValue
  style?: MiniProgramHostProps['style']
}

function actionButton(slot: 'primary' | 'secondary', action: ResultAction, locked: boolean) {
  const { text, onClick } = action
  if (typeof text !== 'string' || !text.trim()) { throw new TypeError(`VResult requires non-empty ${slot} text`) }
  const disabled = locked || !!action.disabled
  return (
    <VButton
      key={`${slot}:${disabled}:${text}`}
      className={`varo-result__${slot}`}
      variant={slot === 'primary' ? 'solid' : 'outline'}
      disabled={disabled}
      onClick={() => onClick()}
    >
      {text}
    </VButton>
  )
}

// Never serialize opaque React nodes into a host target key. resultId identifies otherwise identical outcomes.
function slotText(node: ReactNode) {
  if (typeof node === 'string' || typeof node === 'number' || typeof node === 'bigint') { return String(node) }
}

export function VResult({
  title,
  status = 'info',
  description,
  resultId,
  icon,
  children,
  primary,
  secondary,
  disabled,
  busy,
  id,
  className,
  style,
}: VResultProps) {
  if (typeof title !== 'string' || !title.trim()) { throw new TypeError('VResult requires a non-empty title') }
  if (!statuses.includes(status)) { throw new TypeError('VResult requires a valid status') }
  const locked = Boolean(disabled || busy)
  return (
    <View id={id} className={cn('varo-result', `varo-status-${status}`, className)} style={style} onTap={event => event.stopPropagation()}>
      <View className="varo-result__icon">
        {icon ?? <VIcon name={status === 'error' ? 'danger' : status} size={40} />}
      </View>
      <Text className="varo-result__title">{title}</Text>
      {children != null && typeof children !== 'boolean' && <View className="varo-result__content">{children}</View>}
      {description && <Text className="varo-result__description">{description}</Text>}
      {busy && <Text className="varo-result__busy">处理中…</Text>}
      {(primary || secondary) && (
        <View key={JSON.stringify([resultId, status, title, description, slotText(icon), slotText(children)])} className="varo-result__actions">
          {primary && actionButton('primary', primary, locked)}
          {secondary && actionButton('secondary', secondary, locked)}
        </View>
      )}
    </View>
  )
}
