// @vitest-environment node
import type { SerializedHostNode } from '@weapp-vite/react'
import type { SettingsPanelProps } from '../src/components/blocks/settings-panel'
import type { SettingChange, SettingEntry } from '../src/components/blocks/settings-panel-actions'
import { createReactMiniProgramRoot, View } from '@weapp-vite/react'
import { act } from 'react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { SettingsPanel } from '../src/components/blocks/settings-panel'

const toggle = { kind: 'boolean', id: 'private:hide', label: '只看未备齐', value: false } satisfies SettingEntry
const choice = {
  kind: 'choice',
  id: 'private:size',
  label: '物品列表',
  description: '仅影响本页',
  value: 'first',
  options: [{ value: 'first', label: '前四件' }, { value: '', label: '全部' }, { value: 'other', label: '自定义', disabled: true }],
} satisfies SettingEntry
const count = { kind: 'readonly', id: 'private:count', label: '已备齐', value: '0/4' } satisfies SettingEntry
const entries = [toggle, choice, count]

function text(node: SerializedHostNode): string { return node.v ?? node.cn?.map(text).join('') ?? '' }
function depth(node: SerializedHostNode): number { return node.cn?.length ? 1 + Math.max(...node.cn.map(depth)) : 0 }

function settings() {
  const root = createReactMiniProgramRoot({ setData: vi.fn() })
  onTestFinished(() => root.unmount())
  const parent = vi.fn()
  const onChange = vi.fn<(change: SettingChange) => void>()
  function update(props: Partial<SettingsPanelProps>) {
    root.render(<View onTap={parent}><SettingsPanel entries={entries} onChange={onChange} {...props} /></View>)
  }
  function show(props: Partial<SettingsPanelProps> = {}) {
    update(props)
    const panel = root.getSnapshot().cn[0].cn![0]
    const nodes = [panel]
    for (const node of nodes) { if (node.cn) { nodes.push(...node.cn) } }
    const parts = (cls: string) => nodes.filter(node => node.cl?.split(' ').includes(`varo-${cls}`))
    const options = parts('selector__option')
    return { panel, options, toggle: parts('switch')[0], count: parts('settings-panel__value')[0] }
  }
  function tap(...nodes: SerializedHostNode[]) {
    for (const { sid } of nodes) { root.dispatchEvent({ type: 'tap', currentTarget: { dataset: { sid } }, detail: {} }) }
  }
  return { update, show, tap, onChange, parent }
}

it('requests exact values without committing, leaking native taps, or treating a read-only record as editable', () => {
  const { show, tap, parent, onChange } = settings()
  const page = show({ title: '随行', error: '未能同步', entries: [toggle, { ...choice, error: '请重新选择' }, count] })
  expect(depth(page.panel)).toBeLessThanOrEqual(4)
  expect(text(page.panel)).toMatch(/随行.*未能同步.*只看未备齐.*物品列表.*仅影响本页.*请重新选择.*已备齐0\/4/s)
  expect(JSON.stringify(page.panel)).not.toContain('private:')
  tap(page.count, page.options[0], page.options[2], page.toggle.cn![0], page.options[1].cn![0])
  expect(onChange.mock.calls).toEqual([[{ id: toggle.id, value: true }], [{ id: choice.id, value: '' }]])
  const refused = show()
  expect(refused.toggle.cl).toContain('varo-state-unchecked')
  expect(refused.options[0].cl).toContain('varo-active-true')
  const accepted = show({ entries: [{ ...choice, value: '' }, { ...toggle, value: true }] })
  expect(accepted.options[1].cl).toContain('varo-active-true')
  expect(accepted.toggle.cl).toContain('varo-state-checked')
  tap(accepted.toggle, accepted.options[1])
  expect(onChange.mock.calls.slice(2)).toEqual([[{ id: toggle.id, value: false }]])
  expect(parent).not.toHaveBeenCalled()
})

it.each([
  { loading: true },
  { disabled: true },
  { onChange: undefined },
  { entries: entries.map(row => ({ ...row, pending: true })) },
  { entries: entries.map(row => ({ ...row, disabled: true })) },
] satisfies Partial<SettingsPanelProps>[])('retains rows and retires taps across a lock and restoration: %#', (props) => {
  const { show, tap, parent, onChange } = settings()
  const before = show()
  const locked = show(props)
  expect(text(locked.panel)).toMatch(/只看未备齐.*前四件.*全部.*0\/4/s)
  expect(locked.toggle.p?.disabled).toBe(true)
  expect(locked.options.every(item => item.p?.disabled)).toBe(true)
  tap(locked.toggle, ...locked.options, before.toggle, before.options[1])
  const current = show()
  tap(before.toggle, before.options[1], locked.toggle, locked.options[1])
  expect(onChange).not.toHaveBeenCalled()
  tap(current.toggle, current.options[1])
  expect(onChange).toHaveBeenCalledTimes(2)
  expect(parent).not.toHaveBeenCalled()
})

it('locks only the pending row and never retargets an old option to a relabelled choice', () => {
  const { show, tap, onChange } = settings()
  const previous = show()
  const changed = show({ entries: [{ ...toggle, pending: true }, { ...choice, options: [choice.options[0], { value: '', label: '不限制' }] }] })
  expect(text(changed.panel)).toContain('等待确认')
  tap(changed.toggle, previous.options[1], changed.options[1])
  const restored = show()
  tap(changed.options[1], previous.options[1], previous.toggle, restored.toggle)
  expect(onChange.mock.calls).toEqual([[{ id: choice.id, value: '' }], [{ id: toggle.id, value: true }]])
})

it('rejects duplicate IDs across different kinds before dispatch', () => {
  const { update } = settings()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  onTestFinished(() => { vi.unstubAllGlobals() })
  expect(() => act(() => update({ entries: [toggle, { ...choice, id: toggle.id }] }))).toThrow(/unique/)
})
