// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { ProfileCardProps, ProfileCardUser, ProfileStat } from '../src/components/blocks/profile-card'
import { createReactMiniProgramRoot, Text, View } from '@weapp-vite/react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { ProfileCard } from '../src/components/blocks/profile-card'

const user: ProfileCardUser = { name: '林小青', subtitle: '周末徒步', status: '出行会员', statusTone: 'success' }
const stats = [{ label: '待出发', value: 0 }, { label: '已备齐', value: '3/4' }] as const satisfies readonly ProfileStat[]

function text(node: SerializedHostNode): string { return node.v ?? node.cn?.map(text).join('') ?? '' }
function depth(node: SerializedHostNode): number { return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0 }

function card() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const onEdit = vi.fn()
  const onSelectStat = vi.fn<NonNullable<ProfileCardProps['onSelectStat']>>()
  function show(props: Partial<ProfileCardProps> = {}) {
    root.render(
      <View onTap={parent}>
        <ProfileCard user={user} stats={stats} onEdit={onEdit} onSelectStat={onSelectStat} {...props} />
      </View>,
    )
    const panel = root.getSnapshot().cn[0].cn![0]
    const nodes = [panel]
    for (const node of nodes) { if (node.cn) { nodes.push(...node.cn) } }
    const parts = (name: string) => nodes.filter(node => node.cl?.split(' ').includes(`varo-${name}`))
    const part = (name: string) => parts(`profile-card__${name}`)[0]
    return { panel, parts, part, edit: part('edit'), entries: parts('profile-card__stat') }
  }
  function tap(...targets: SerializedHostNode[]) {
    for (const { sid } of targets) { root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid } }, detail: {} }) }
  }
  return { show, tap, parent, onEdit, onSelectStat }
}

it('renders identity, zero and string values and extension content within the stock host depth', () => {
  const { show, tap, parent, onEdit, onSelectStat } = card()
  const avatar = 'https://example.com/member.png'
  const { panel, parts, part, entries, edit } = show({
    user: { ...user, avatar, fallback: '青' },
    className: 'trip-card',
    children: <Text>周六集合</Text>,
  })
  expect(panel.cl?.split(' ')).toEqual(expect.arrayContaining(['varo-profile-card', 'trip-card']))
  expect(depth(panel)).toBeLessThanOrEqual(4)
  expect(parts('avatar__image')[0].st).toContain(avatar)
  expect(text(parts('avatar__fallback')[0])).toBe('青')
  expect(text(part('name'))).toBe(user.name)
  expect(text(part('subtitle'))).toBe(user.subtitle)
  expect(text(part('status'))).toBe(user.status)
  expect(part('status').cl).toContain('varo-tone-success')
  expect(entries.map(text)).toEqual([expect.stringMatching(/0\s*待出发/), expect.stringMatching(/3\/4\s*已备齐/)])
  expect(text(panel)).toMatch(/周六集合.*编辑资料/s)
  expect(text(edit)).toBe('编辑资料')
  for (const node of [edit, ...entries]) { expect(node.nn).toBe('button') }
  tap(panel, part('name'), part('status'), entries[0], entries[1].cn![0], edit.cn![0])
  expect(onEdit).toHaveBeenCalledExactlyOnceWith()
  expect(onSelectStat.mock.calls).toEqual([[{ index: 0, stat: stats[0] }], [{ index: 1, stat: stats[1] }]])
  expect(onSelectStat.mock.calls[1][0].stat).toBe(stats[1])
  expect(parent).not.toHaveBeenCalled()
})

it('keeps a name-only card compact and makes editing independent of stat selection', () => {
  const { show, tap, onEdit, onSelectStat } = card()
  const before = show()
  const hidden = show({ editable: false })
  expect(hidden.edit).toBeUndefined()
  tap(before.edit, hidden.entries[1])
  const plain = show({ user: { name: user.name }, stats: undefined })
  expect(text(plain.parts('avatar__fallback')[0])).toBe('林小')
  expect(plain.part('subtitle')).toBeUndefined()
  expect(plain.part('status')).toBeUndefined()
  expect(plain.entries).toEqual([])
  tap(before.edit, ...hidden.entries, plain.edit)
  expect(onEdit).toHaveBeenCalledExactlyOnceWith()
  expect(onSelectStat).toHaveBeenCalledExactlyOnceWith({ index: 1, stat: stats[1] })
})

it.each([{ disabled: true }, { onEdit: undefined, onSelectStat: undefined }])(
  'discards old and inactive taps through a lock or handler withdrawal and restoration: %#',
  (props) => {
    const { show, tap, parent, onEdit, onSelectStat } = card()
    const before = show()
    const inactive = show(props)
    expect(inactive.entries.map(text)).toEqual(before.entries.map(text))
    if ('disabled' in props) {
      for (const node of [inactive.edit, ...inactive.entries]) { expect(node.p?.disabled).toBe(true) }
    }
    else {
      expect(inactive.edit).toBeUndefined()
      for (const node of inactive.entries) { expect(node.nn).not.toBe('button') }
    }
    const targets = [before.edit, ...before.entries, ...inactive.entries]
    if (inactive.edit) { targets.push(inactive.edit) }
    tap(...targets)
    const current = show()
    tap(...targets)
    expect(onEdit).not.toHaveBeenCalled()
    expect(onSelectStat).not.toHaveBeenCalled()
    tap(current.edit, current.entries[0])
    expect(onEdit).toHaveBeenCalledExactlyOnceWith()
    expect(onSelectStat).toHaveBeenCalledExactlyOnceWith({ index: 0, stat: stats[0] })
    expect(parent).not.toHaveBeenCalled()
  },
)

it('retires actions on identity changes without inspecting or exposing unrelated service fields', () => {
  const { show, tap, onEdit, onSelectStat } = card()
  const toJSON = vi.fn(() => 'same')
  const owner = { ...user, toJSON, privateNote: '仅供应用读取' }
  const stat = { ...stats[0], toJSON }
  const before = show({ user: owner, stats: [stat] })
  expect(JSON.stringify(before.panel)).not.toContain(owner.privateNote)
  owner.subtitle = '骑行领队'
  tap(before.edit, before.entries[0])
  const next = show({ user: owner, stats: [stat] })
  tap(before.edit, before.entries[0])
  const current = show({ user, stats: [stat] })
  tap(before.edit, next.edit, before.entries[0], next.entries[0], current.edit, current.entries[0])
  expect(onEdit).toHaveBeenCalledExactlyOnceWith()
  expect(onSelectStat).toHaveBeenCalledExactlyOnceWith({ index: 0, stat })
  expect(toJSON).not.toHaveBeenCalled()
})

it.each([
  ['relabel', [{ ...stats[0], label: '已出发' }, stats[1]]],
  ['value change', [{ ...stats[0], value: '0' }, stats[1]]],
  ['reorder', [stats[1], stats[0]]],
] satisfies [string, ProfileStat[]][])('never redirects a queued selection across a %s or restoration', (_, changed) => {
  const { show, tap, onSelectStat } = card()
  const rows: ProfileStat[] = [...stats]
  const before = show({ stats: rows }).entries[0]
  rows[0] = changed[0]
  tap(before)
  const during = show({ stats: changed }).entries
  tap(before, before.cn![0])
  const current = show().entries
  tap(before, during[0], current[0])
  expect(onSelectStat).toHaveBeenCalledExactlyOnceWith({ index: 0, stat: stats[0] })
})
