// @vitest-environment jsdom

import type { AgentCheckpointItem, CheckpointAction } from './components/agent-ui/agent-checkpoint.types'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import AgentCheckpointRow from './components/agent-ui/agent-checkpoint-row.vue'
import AgentCheckpoint from './components/agent-ui/AgentCheckpoint.vue'
import VButton from './components/ui/v-button.vue'

enableAutoUnmount(afterEach)

const draft: AgentCheckpointItem = {
  id: 'draft',
  title: '初稿',
  summary: '已整理三条建议。',
  timeLabel: '09:20',
  revision: 'v1',
  restorable: true,
}
const current = { ...draft, id: 'review', title: '复核', summary: '已补充依据。', timeLabel: '10:00' }
const history = { checkpoints: [draft, current], currentId: current.id }

function mountHistory() {
  const wrapper = mount(AgentCheckpoint, { props: history })
  const button = (label: string) => wrapper.get<HTMLButtonElement>(`button[aria-label="${label}"]`)
  const arm = async () => {
    await button('查看快照 初稿').trigger('click')
    await button('从此处重新开始').trigger('click')
  }
  // Replay the native row's event after unmount, bypassing the disabled button's own guard.
  const queuedConfirmation = () => {
    const row = wrapper.findAllComponents(AgentCheckpointRow).find(item => item.find('[aria-label="确认恢复"]').exists())!
    const key = row.props('row')!.key
    const deliver = row.vm.$.vnode.props!.onAction as (action: CheckpointAction) => void
    return () => deliver({ key, kind: 'confirm' })
  }
  return { wrapper, button, arm, queuedConfirmation }
}

describe('native AgentCheckpoint', () => {
  it('renders host order, keeps snapshots private and allows inspection without granting restore', async () => {
    const { wrapper, button } = mountHistory()
    await wrapper.setProps({ checkpoints: [] })
    expect(wrapper.get('[role="status"]').text()).toBe('暂无检查点')
    expect(wrapper.find('button').exists()).toBe(false)
    const archived = { ...draft, restorable: undefined, snapshot: { privateText: '内部草稿' } }
    const locked = { ...draft, id: 'locked', title: '归档', disabled: true }
    await wrapper.setProps({ checkpoints: [current, archived, locked] })
    expect(wrapper.findAll('[role="listitem"]').map(item => item.get('button').attributes('aria-label'))).toEqual(['查看快照 复核', '查看快照 初稿', '查看快照 归档'])
    expect(button('查看快照 复核').text()).toContain('当前')
    expect(button('查看快照 复核').text()).toContain(current.timeLabel)
    expect(button('查看快照 归档').element.disabled).toBe(true)
    expect(wrapper.text()).not.toContain(draft.summary)
    await button('查看快照 初稿').trigger('click')
    expect(button('查看快照 初稿').attributes('aria-pressed')).toBe('true')
    expect(wrapper.text()).toContain(draft.summary)
    expect(wrapper.text()).not.toContain('内部草稿')
    expect(wrapper.text()).not.toContain('从此处重新开始')
    await button('查看快照 复核').trigger('click')
    expect(wrapper.text()).toContain(current.summary)
    expect(wrapper.text()).not.toContain(draft.summary)
    expect(wrapper.text()).not.toContain('从此处重新开始')
    expect(wrapper.emitted('restore')).toBeUndefined()
  })

  it('binds the first populated row after initialization and never retargets its queued click', async () => {
    const row = mount(AgentCheckpointRow, { props: { row: null, failed: false } })
    expect(row.find('button').exists()).toBe(false)
    const { wrapper } = mountHistory()
    const items = wrapper.findAllComponents(AgentCheckpointRow).map(item => item.props('row')!)
    await row.setProps({ row: items[0] })
    const delayed = row.getComponent(VButton).vm.$.vnode.props!.onClick as () => void
    await row.get('button').trigger('click')
    await row.setProps({ row: items[1] })
    delayed()
    expect(row.emitted('action')).toEqual([[{ key: items[0].key, kind: 'preview' }]])
  })

  it('requires confirmation on cancel and retry and never moves the current marker optimistically', async () => {
    const { wrapper, button, arm, queuedConfirmation } = mountHistory()
    expect(wrapper.text()).not.toContain('从此处重新开始')
    await arm()
    const cancelled = queuedConfirmation()
    await button('取消恢复').trigger('click')
    await button('从此处重新开始').trigger('click')
    cancelled()
    expect(wrapper.emitted('restore')).toBeUndefined()
    const submitted = queuedConfirmation()
    await button('确认恢复').trigger('click')
    submitted()
    const intent = { id: draft.id, revision: draft.revision }
    expect(wrapper.emitted('restore')).toEqual([[intent]])
    expect(button('查看快照 复核').text()).toContain('当前')
    await wrapper.setProps({ restoring: true })
    expect(wrapper.text()).toContain('正在恢复快照')
    expect(button('查看快照 复核').element.disabled).toBe(true)
    expect(button('从此处重新开始').element.disabled).toBe(true)
    await wrapper.setProps({ restoring: false, error: '读取快照失败' })
    expect(wrapper.get('[role="alert"]').text()).toBe('读取快照失败')
    expect(wrapper.text()).toContain(draft.summary)
    expect(wrapper.text()).toContain('重试')
    await button('从此处重新开始').trigger('click')
    expect(wrapper.emitted('restore')).toHaveLength(1)
    await button('确认恢复').trigger('click')
    expect(wrapper.emitted('restore')).toEqual([[intent], [intent]])
    await wrapper.setProps({ currentId: draft.id, error: '' })
    expect(button('查看快照 初稿').text()).toContain('当前')
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('从此处重新开始')
  })

  it.each([
    { checkpoints: [{ ...draft, revision: 'v2' }, current] },
    { checkpoints: [current] },
    { checkpoints: [{ ...draft, restorable: false }, current] },
    { checkpoints: [{ ...draft, disabled: true }, current] },
    { currentId: 'another-run' },
    { currentId: draft.id },
    { disabled: true },
    { restoring: true },
  ])('never reuses queued consent after a host change: %j', async (change) => {
    const { wrapper, button, arm, queuedConfirmation } = mountHistory()
    await arm()
    const late = queuedConfirmation()
    await wrapper.setProps(change)
    late()
    expect(wrapper.find('[aria-label="确认恢复"]').exists()).toBe(false)
    await wrapper.setProps({ ...history, disabled: false, restoring: false })
    expect(wrapper.find('[aria-label="确认恢复"]').exists()).toBe(false)
    await arm()
    late()
    expect(wrapper.emitted('restore')).toBeUndefined()
    await button('确认恢复').trigger('click')
    expect(wrapper.emitted('restore')).toEqual([[{ id: draft.id, revision: draft.revision }]])
  })
})
