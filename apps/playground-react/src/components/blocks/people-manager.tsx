// Generated from registry/blocks/people-manager/react.tsx; edit the Registry source.
import type { ManagedPerson, PeopleFilter, PeopleIntent, PersonChoice, PersonMutation } from './people-manager-actions'
import { Text, View } from '@weapp-vite/react'
import { Fragment } from 'react'
import { VButton } from '@varo-ui/react'
import { VContactCard } from '@varo-ui/react'
import { VSelector } from '@varo-ui/react'
import { canRequestPerson, hasPersonDetailGrant } from './people-manager-actions'

export interface PeopleManagerProps {
  people: readonly ManagedPerson[]
  filters: readonly PeopleFilter[]
  filter: string
  detailId: string
  hasMore?: boolean
  title?: string
  disabled?: boolean
  loading?: boolean
  error?: string
  onIntent?: (intent: PeopleIntent) => void
}

const layout = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '12px', lineHeight: 1.5, overflowWrap: 'anywhere' }
const label = { fontWeight: 600 }
const action = { flex: '1 1 104px', minHeight: '44px', minWidth: 0, padding: '8px', whiteSpace: 'normal' }

function choice({ value, label, disabled }: PersonChoice) {
  return { value, label, disabled }
}

// Change the native tap targets when the visible record or its offered actions change.
// Never serialize caller objects or read a closed or revoked detail.
function revision(person: ManagedPerson, expanded: boolean, filter: string, blocked: boolean) {
  const visible = expanded && hasPersonDetailGrant(person)
  return JSON.stringify([
    'person',
    filter,
    blocked,
    person.id,
    person.name,
    person.role,
    person.roleLabel,
    person.status,
    person.statusLabel,
    person.disabled,
    person.busy,
    person.error,
    hasPersonDetailGrant(person),
    visible,
    visible && person.detail,
    visible && person.canApprove === true,
    visible && person.canRemove === true,
    visible && Array.from(person.roleChoices, option => [option.value, option.label, option.disabled]),
    visible && Array.from(person.statusChoices, option => [option.value, option.label, option.disabled]),
  ])
}

function uniqueIds(records: readonly { id: string }[]) {
  const ids = new Set<string>()
  for (const { id } of records) {
    if (!id.trim() || ids.has(id)) { throw new TypeError('PeopleManager requires unique, non-empty IDs in each list') }
    ids.add(id)
  }
  return ids
}

export function PeopleManager({
  people,
  filters,
  filter,
  detailId,
  hasMore,
  title = '成员管理',
  disabled,
  loading,
  error,
  onIntent,
}: PeopleManagerProps) {
  const blocked = Boolean(loading || disabled || !onIntent)
  const ids = uniqueIds(people)
  uniqueIds(filters)
  const close = detailId && onIntent && (
    <VButton key={`close:${detailId}`} className="varo-people-manager__close" variant="text" onClick={() => onIntent({ action: 'close' })}>
      收起详情
    </VButton>
  )
  const detail = detailId && people.find(person => person.id === detailId && hasPersonDetailGrant(person))

  function selectFilter(id: string) {
    if (!blocked && id !== filter && filters.some(item => item.id === id && !item.disabled)) {
      onIntent?.({ action: 'filter', id })
    }
  }

  function renderPerson(person: ManagedPerson) {
    const { id, name, busy, roleLabel, statusLabel } = person
    const expanded = person === detail
    const token = revision(person, expanded, filter, blocked)
    const locked = Boolean(blocked || busy || person.disabled)
    function request(intent: PersonMutation) {
      const current = people.find(item => item.id === id)
      if (!current || !hasPersonDetailGrant(current) || revision(current, expanded, filter, blocked) !== token) { return }
      if (intent.action === 'detail' ? detailId === id : detailId !== id) { return }
      if (canRequestPerson(current, intent, blocked)) { onIntent?.(intent) }
    }
    return (
      <Fragment key={token}>
        <VContactCard
          contactId={id}
          name={name}
          description={roleLabel}
          statusLabel={statusLabel}
          error={person.error}
          selected={expanded}
          disabled={blocked || person.disabled}
          busy={busy}
          onDetail={onIntent && hasPersonDetailGrant(person) ? () => request({ action: 'detail', id }) : undefined}
        />
        {expanded && (
          <>
            <Text className="varo-people-manager__detail" style={{ whiteSpace: 'pre-wrap' }}>{person.detail}</Text>
            {person.roleChoices.length > 0 && (
              <>
                <Text style={label}>角色</Text>
                <VSelector<string>
                  className="varo-people-manager__roles"
                  value={person.role}
                  options={person.roleChoices.map(choice)}
                  disabled={locked}
                  onChange={value => request({ action: 'role', id, value })}
                />
              </>
            )}
            {person.statusChoices.length > 0 && (
              <>
                <Text style={label}>状态</Text>
                <VSelector<string>
                  className="varo-people-manager__statuses"
                  value={person.status}
                  options={person.statusChoices.map(choice)}
                  disabled={locked}
                  onChange={value => request({ action: 'status', id, value })}
                />
              </>
            )}
            <View style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {onIntent && person.canApprove === true && (
                <VButton className="varo-people-manager__approve" style={action} disabled={locked} onClick={() => request({ action: 'approve', id })}>通过</VButton>
              )}
              {onIntent && person.canRemove === true && (
                <VButton className="varo-people-manager__remove" style={action} disabled={locked} variant="outline" tone="danger" onClick={() => request({ action: 'remove', id })}>移除</VButton>
              )}
              {close}
            </View>
          </>
        )}
      </Fragment>
    )
  }

  return (
    <View className="varo-people-manager" style={layout} onTap={event => event.stopPropagation()}>
      {title && <Text style={{ fontSize: '18px', fontWeight: 600 }}>{title}</Text>}
      <VSelector<string>
        className="varo-people-manager__filters"
        columns={filters.length === 3 ? 3 : 2}
        value={filter}
        options={filters.map(item => ({ value: item.id, label: item.label, disabled: item.disabled }))}
        disabled={blocked}
        onChange={selectFilter}
      />
      {loading && <Text>正在加载成员…</Text>}
      {error && <Text className="varo-people-manager__error" style={{ color: 'var(--varo-ui-danger-text)' }}>{error}</Text>}
      {!loading && !error && !people.length && <Text className="varo-people-manager__empty">当前筛选下没有成员</Text>}
      {!detail && close}
      {people.map(renderPerson)}
      {hasMore === true && onIntent && (
        <VButton
          key={JSON.stringify(['more', filter, blocked, ...ids])}
          className="varo-people-manager__more"
          variant="outline"
          disabled={blocked}
          onClick={() => onIntent({ action: 'more' })}
        >
          查看更多
        </VButton>
      )}
    </View>
  )
}
