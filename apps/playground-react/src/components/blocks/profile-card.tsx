// Generated from registry/blocks/profile-card/react.tsx; edit the Registry source.
import type { ReactNode } from 'react'
import type { VBadgeProps } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { VAvatar } from '@varo-ui/react'
import { VBadge } from '@varo-ui/react'
import { VButton } from '@varo-ui/react'

export interface ProfileCardUser {
  name: string
  avatar?: string
  fallback?: string
  status?: string
  statusTone?: VBadgeProps['tone']
  subtitle?: string
}

export interface ProfileStat {
  label: string
  value: string | number
}

export interface ProfileCardProps {
  user: ProfileCardUser
  stats?: readonly ProfileStat[]
  editable?: boolean
  disabled?: boolean
  className?: string
  children?: ReactNode
  onEdit?: () => void
  onSelectStat?: (payload: { index: number, stat: ProfileStat }) => void
}

const layout = {
  boxSizing: 'border-box',
  width: '100%',
  minWidth: 0,
  padding: '16px',
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: '12px 8px',
  background: 'var(--varo-ui-surface)',
  color: 'var(--varo-ui-text)',
  fontSize: '14px',
  lineHeight: 1.5,
  overflowWrap: 'anywhere',
}
const row = { gridColumn: '1 / -1', minWidth: 0 }
const header = { ...row, display: 'flex', alignItems: 'flex-start', gap: '12px' }
const divider = '1px solid var(--varo-ui-border-lighter)'
const headerWithStats = { ...header, borderBottom: divider, paddingBottom: '12px' }
const nameStyle = { maxWidth: '100%', fontSize: '20px', fontWeight: 600 }
const subtitleStyle = { maxWidth: '100%', fontSize: '13px', color: 'var(--varo-ui-text-regular)' }
const statusStyle = {
  boxSizing: 'border-box',
  minWidth: 0,
  maxWidth: '100%',
  whiteSpace: 'normal',
  fontSize: '12px',
  fontWeight: 500,
  lineHeight: 1.6,
  color: 'var(--varo-ui-text)',
}
const statStyle = { display: 'flex', justifyContent: 'center', alignItems: 'center', minWidth: 0, minHeight: '56px', padding: '4px', textAlign: 'center' }
const statText = { minWidth: 0, whiteSpace: 'pre-wrap', fontVariantNumeric: 'tabular-nums', lineHeight: 1.6 }
const editStyle = { ...row, minHeight: '48px', background: 'var(--varo-ui-text)', color: 'var(--varo-ui-surface)', boxShadow: 'none' }

// Use only displayed fields, never the caller's record or its serialization hooks.
function identity({ name, avatar, fallback, status, statusTone, subtitle }: ProfileCardUser) {
  return JSON.stringify([name, avatar, fallback, status, statusTone, subtitle])
}

export function ProfileCard({
  user,
  stats,
  editable = true,
  disabled = false,
  className,
  children,
  onEdit,
  onSelectStat,
}: ProfileCardProps) {
  const revision = identity(user)
  const { name, avatar, fallback, subtitle, status, statusTone } = user
  return (
    <View
      key={revision}
      className={className ? `varo-profile-card ${className}` : 'varo-profile-card'}
      style={layout}
      onTap={event => event.stopPropagation()}
    >
      <View style={stats?.length ? headerWithStats : header}>
        <VAvatar src={avatar} alt={name} fallback={fallback || name.match(/^.{1,2}/u)?.[0]} size={56} />
        <View style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
          <Text className="varo-profile-card__name" style={nameStyle}>{name}</Text>
          {subtitle && <Text className="varo-profile-card__subtitle" style={subtitleStyle}>{subtitle}</Text>}
          {status && <VBadge className="varo-profile-card__status" tone={statusTone ?? 'primary'} variant="soft" style={statusStyle}>{status}</VBadge>}
        </View>
      </View>
      {stats?.map((stat, index, entries) => {
        const { label, value } = stat
        // Keep the button label and raw text within the stock page template depth.
        const content = <Text style={statText}>{`${value}\n${label}`}</Text>
        if (!onSelectStat) { return <View key={index} className="varo-profile-card__stat" style={statStyle}>{content}</View> }
        const select = () => {
          if (entries[index] === stat && stat.label === label && Object.is(stat.value, value) && identity(user) === revision) {
            onSelectStat({ index, stat })
          }
        }
        return (
          <VButton
            key={JSON.stringify([index, label, value, disabled])}
            className="varo-profile-card__stat"
            style={statStyle}
            tone="default"
            variant="ghost"
            disabled={disabled}
            onClick={select}
          >
            {content}
          </VButton>
        )
      })}
      {children != null && typeof children !== 'boolean' && (
        <View style={{ ...row, borderTop: divider, paddingTop: '12px' }}>{children}</View>
      )}
      {editable && onEdit && (
        <VButton
          key={`edit:${disabled}`}
          className="varo-profile-card__edit"
          block
          size="lg"
          style={editStyle}
          disabled={disabled}
          onClick={() => { if (identity(user) === revision) { onEdit() } }}
        >
          编辑资料
        </VButton>
      )}
    </View>
  )
}
