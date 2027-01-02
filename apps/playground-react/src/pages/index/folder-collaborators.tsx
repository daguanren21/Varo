import type { ManagedPerson, PeopleFilter, PeopleIntent, PersonChoice } from '../../components/blocks/people-manager-actions'
import { VButton, VContactCard, VNavbar } from '@varo-ui/react'
import { Text, View } from '@weapp-vite/react'
import { useState } from 'react'
import { PeopleManager } from '../../components/blocks/people-manager'
import { canRequestPerson, hasPersonDetailGrant } from '../../components/blocks/people-manager-actions'

const filters: PeopleFilter[] = [
  { id: 'all', label: '全部' },
  { id: 'pending', label: '待确认' },
  { id: 'active', label: '协作中' },
]
const roles: PersonChoice[] = [
  { value: 'reader', label: '仅查看' },
  { value: 'editor', label: '可整理' },
]
const statuses: PersonChoice[] = [
  { value: 'active', label: '协作中' },
  { value: 'paused', label: '暂停' },
]
const pageSize = 2

export const sampleCollaborators: readonly ManagedPerson[] = [
  {
    id: 'owner',
    name: '我',
    role: 'owner',
    roleLabel: '管理者',
    status: 'active',
    statusLabel: '协作中',
    detail: '你是本次演练的管理者，不能更改自己的角色或移除自己。',
    roleChoices: [],
    statusChoices: [],
    canDetail: true,
    canApprove: false,
    canRemove: false,
  },
  {
    id: 'lin',
    name: '小林',
    role: 'reader',
    roleLabel: '仅查看',
    status: 'pending',
    statusLabel: '待确认',
    detail: '负责核对车次和出发时间。',
    roleChoices: roles,
    statusChoices: [],
    canDetail: true,
    canApprove: true,
    canRemove: true,
  },
  {
    id: 'qing',
    name: '阿青',
    role: 'editor',
    roleLabel: '可整理',
    status: 'active',
    statusLabel: '协作中',
    detail: '负责整理住宿确认单。',
    roleChoices: roles,
    statusChoices: statuses,
    canDetail: true,
    canApprove: false,
    canRemove: true,
  },
  {
    id: 'he',
    name: '小禾',
    role: 'reader',
    roleLabel: '仅查看',
    status: 'paused',
    statusLabel: '暂停',
    detail: '',
    roleChoices: [],
    statusChoices: [],
    canDetail: false,
    canApprove: false,
    canRemove: false,
  },
]

interface FolderCollaboratorsProps {
  people: readonly ManagedPerson[]
  onChange: (people: ManagedPerson[]) => void
  onBack: () => void
}

export function FolderCollaborators({ people, onChange, onBack }: FolderCollaboratorsProps) {
  const [filter, setFilter] = useState('all')
  const [limit, setLimit] = useState(pageSize)
  const [detailId, setDetailId] = useState('')
  const [removal, setRemoval] = useState<ManagedPerson>()
  const [notice, setNotice] = useState('')
  const matches = filter === 'all' ? people : people.filter(person => person.status === filter)
  const more = matches.length > limit
  const visible = more ? matches.slice(0, limit) : matches
  const current = visible.find(person => person.id === detailId)

  function decide(intent: PeopleIntent) {
    if (intent.action === 'close') { setDetailId(''); return }
    if (intent.action === 'filter') {
      if (filter === intent.id || !filters.some(item => item.id === intent.id && !item.disabled)) { return }
      setFilter(intent.id)
      setLimit(pageSize)
      setDetailId('')
      setNotice('')
      return
    }
    if (intent.action === 'more') {
      if (more) { setLimit(limit + pageSize) }
      return
    }
    const person = visible.find(item => item.id === intent.id)
    if (!person || !hasPersonDetailGrant(person) || !canRequestPerson(person, intent)) { return }
    if (intent.action === 'detail') { setDetailId(person.id); setNotice(''); return }
    if (current !== person) { return }
    if (intent.action === 'remove') { setRemoval(person); return }

    let updated: ManagedPerson
    if (intent.action === 'approve') {
      updated = { ...person, canApprove: false, status: 'active', statusLabel: '协作中', statusChoices: statuses }
    }
    else if (intent.action === 'role') {
      const role = person.roleChoices.find(item => item.value === intent.value)!
      updated = { ...person, role: role.value, roleLabel: role.label }
    }
    else if (intent.action === 'status') {
      const status = person.statusChoices.find(item => item.value === intent.value)!
      updated = { ...person, status: status.value, statusLabel: status.label }
    }
    else { return }
    onChange(people.map(item => item === person ? updated : item))
    setNotice(`已更新：${updated.name} · ${updated.roleLabel} · ${updated.statusLabel}`)
    if (filter !== 'all' && updated.status !== filter) { setDetailId('') }
  }

  function canRemove(person: ManagedPerson | undefined): person is ManagedPerson {
    return !!person && removal === person && hasPersonDetailGrant(person)
      && canRequestPerson(person, { action: 'remove', id: person.id })
  }

  function confirmRemoval() {
    if (!canRemove(current)) { return }
    onChange(people.filter(item => item !== current))
    setNotice(`已从演练名单移除${current.name}`)
    setRemoval(undefined)
    setDetailId('')
  }

  if (canRemove(current)) {
    return (
      <View className="folder-collaborators folder-removal">
        <Text className="trip-title">确认移除协作者？</Text>
        <VContactCard contactId={current.id} name={current.name} description={current.roleLabel} statusLabel={current.statusLabel} />
        <Text>仅移除本次演练中的成员，不会删除文件或修改行程。</Text>
        <View className="trip-confirm">
          <VButton className="folder-member-keep" variant="outline" onClick={() => setRemoval(undefined)}>取消</VButton>
          <VButton className="folder-member-confirm" tone="danger" onClick={confirmRemoval}>确认移除</VButton>
        </View>
      </View>
    )
  }

  return (
    <>
      <VNavbar title="协作者" leftArrow leftText="返回" onClickLeft={onBack} />
      <View className="folder-collaborators">
        <Text className="folder-members-note">仅用示例名单演练，不分享附件，不改变出行人数。离开资料夹后重置。</Text>
        {notice && <Text className="folder-members-notice">{notice}</Text>}
        <PeopleManager
          title=""
          people={visible}
          filters={filters}
          filter={filter}
          detailId={detailId}
          hasMore={more}
          onIntent={decide}
        />
      </View>
    </>
  )
}
