// @vitest-environment jsdom

import type { AgentCheckpointItem } from './components/agent-ui/agent-checkpoint.types'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import AgentCheckpoint from './components/agent-ui/AgentCheckpoint.vue'
import { VButton } from './components/ui/button'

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
  const wrapper = mount(AgentCheckpoint, { props: history, attachTo: document.body })
  const button = (label: string) => wrapper.get<HTMLButtonElement>(`button[aria-label="${label}"]`)
  const arm = async () => {
    await button('查看快照 初稿').trigger('click')
    await button('从此处重新开始').trigger('click')
  }
  const queuedConfirmation = () => wrapper.findAllComponents(VButton)
    .find(item => item.attributes('aria-label') === '确认恢复')!
    .vm
    .$
    .vnode
    .props!
    .onClick as () => void
  return { wrapper, button, arm, queuedConfirmation }
}

describe('H5 AgentCheckpoint', () => {
  it('keeps host order, exposes only the selected summary and distinguishes current, read-only and disabled entries', async () => {
    const { wrapper, button } = mountHistory()
    await wrapper.setProps({ checkpoints: [] })
    expect(wrapper.get('[role="status"]').text()).toBe('暂无检查点')
    expect(wrapper.find('button').exists()).toBe(false)
    const archived = { ...draft, restorable: undefined, snapshot: { privateText: '内部草稿' } }
    const locked = { ...draft, id: 'locked', title: '归档', disabled: true }
    await wrapper.setProps({ checkpoints: [current, archived, locked] })
    expect(wrapper.findAll('li').map(item => item.get('button').attributes('aria-label'))).toEqual(['查看快照 复核', '查看快照 初稿', '查看快照 归档'])
    expect(wrapper.get('[aria-current="step"]').text()).toContain(current.timeLabel)
    expect(wrapper.get('[aria-current="step"]').text()).toContain('当前')
    expect(button('查看快照 归档').element.disabled).toBe(true)
    expect(wrapper.text()).not.toContain(draft.summary)
    await button('查看快照 初稿').trigger('click')
    expect(button('查看快照 初稿').attributes('aria-expanded')).toBe('true')
    expect(document.getElementById(button('查看快照 初稿').attributes('aria-controls')!)?.textContent).toContain(draft.summary)
    expect(wrapper.text()).not.toContain('内部草稿')
    expect(wrapper.text()).not.toContain('从此处重新开始')
    await button('查看快照 复核').trigger('click')
    expect(wrapper.text()).toContain(current.summary)
    expect(wrapper.text()).not.toContain(draft.summary)
    expect(wrapper.text()).not.toContain('从此处重新开始')
    expect(wrapper.emitted('restore')).toBeUndefined()
  })

  it('focuses the safe exit and lets Escape cancel or close without requesting a restore', async () => {
    const { wrapper, button, arm } = mountHistory()
    await arm()
    expect(document.activeElement).toBe(button('取消恢复').element)
    await button('取消恢复').trigger('keydown', { key: 'Escape' })
    expect(document.activeElement).toBe(button('从此处重新开始').element)
    await button('从此处重新开始').trigger('keydown', { key: 'Escape' })
    expect(document.activeElement).toBe(button('查看快照 初稿').element)
    expect(wrapper.text()).not.toContain(draft.summary)
    expect(wrapper.emitted('restore')).toBeUndefined()
  })

  it('requires a fresh confirmation after cancellation or failure and waits for the host to mark success', async () => {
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
    expect(wrapper.get('[aria-current="step"]').text()).toContain(current.title)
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
    expect(wrapper.get('[aria-current="step"]').text()).toContain(draft.title)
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
  ])('discards pending consent when the host changes eligibility: %j', async (change) => {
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
