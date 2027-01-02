// @vitest-environment jsdom

import type { AgentAwaySummaryData } from './components/agent-ui/agent-away-summary.types'
import type { AgentCenterTask } from './components/blocks/agent-task-center.types'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import AgentAwayAcknowledge from './components/agent-ui/agent-away-acknowledge.vue'
import AgentAwaySummary from './components/agent-ui/AgentAwaySummary.vue'
import AgentTaskCenter from './components/blocks/agent-task-center.vue'
import VButton from './components/ui/v-button.vue'

enableAutoUnmount(afterEach)

const markRead = 'button[aria-label="标为已读"]'
const failed: AgentCenterTask = { id: 'load', title: '加载资料', status: 'failed', retryable: true, updatedAt: 12 }

describe('native Agent Task Center', () => {
  it('summarizes strictly newer snapshots independently of inbox filters and waits for the host cutoff', async () => {
    const tasks: readonly AgentCenterTask[] = [
      { id: 'old', title: '旧报告', status: 'completed', updatedAt: 10 },
      { id: 'report', title: '生成报告', status: 'completed', updatedAt: 16 },
      { id: 'review', title: '发布报告', status: 'needs-approval', updatedAt: 13 },
      { id: 'format', title: '确认格式', status: 'needs-input', disabled: true, updatedAt: 11 },
      { id: 'queue', title: '分析任务', status: 'queued', updatedAt: 15 },
      { id: 'notes', title: '准备笔记', status: 'running', updatedAt: 14 },
      { id: 'discard', title: '废弃草稿', status: 'cancelled', updatedAt: 17 },
      failed,
    ]
    const wrapper = mount(AgentTaskCenter, { props: { tasks, since: 10 } })
    const counts = wrapper.get('[aria-label="离开期间的更新"] [role="status"]').text()
    for (const label of ['待处理 3', '失败 1', '进行中 1', '已完成 1']) { expect(counts).toContain(label) }
    expect(wrapper.get('[aria-label="待处理 (3)"]').text()).toMatch(/待处理\s*3$/)
    await wrapper.get('[aria-label="查看审批 发布报告"]').trigger('click')
    await wrapper.get('[aria-label="失败 (1)"]').trigger('click')
    expect(wrapper.emitted('update:filter')).toEqual([['failed']])
    await wrapper.get('[aria-label="重试 加载资料"]').trigger('click')
    expect(wrapper.emitted('open')).toEqual([['review']])
    expect(wrapper.emitted('retry')).toEqual([['load']])
    expect(wrapper.emitted('acknowledge')).toBeUndefined()
    await wrapper.get(markRead).trigger('click')
    expect(wrapper.emitted('acknowledge')).toEqual([[16]])
    expect(wrapper.find(markRead).exists()).toBe(true)
    await wrapper.setProps({ since: 16 })
    expect(wrapper.find(markRead).exists()).toBe(false)
    expect(wrapper.get('[aria-label="失败 (1)"]').attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('[data-inbox-task="load"]').attributes('data-status')).toBe('failed')
  })

  it('keeps read and task locks independent while the host controls filtering', async () => {
    const tasks: AgentCenterTask[] = [failed, { id: 'queue', title: '分析任务', status: 'queued', updatedAt: 11 }]
    const wrapper = mount(AgentTaskCenter, { props: { tasks, since: 0, filter: 'failed', pendingIds: [failed.id] } })
    const summary = wrapper.getComponent(AgentAwaySummary)
    expect(wrapper.get<HTMLButtonElement>('[aria-label="重试 加载资料"]').element.disabled).toBe(true)
    await wrapper.get(markRead).trigger('click')
    expect(wrapper.emitted('acknowledge')).toEqual([[12]])
    await wrapper.setProps({ acknowledging: true, pendingIds: [] })
    expect(wrapper.get<HTMLButtonElement>(markRead).element.disabled).toBe(true)
    summary.vm.$emit('acknowledge', 12)
    expect(wrapper.emitted('acknowledge')).toEqual([[12]])
    await wrapper.get('[aria-label="重试 加载资料"]').trigger('click')
    expect(wrapper.emitted('retry')).toEqual([['load']])
    await wrapper.get('[aria-label="待处理 (1)"]').trigger('click')
    expect(wrapper.emitted('update:filter')).toEqual([['pending']])
    expect(wrapper.get('[data-inbox-task]').attributes('data-inbox-task')).toBe('load')
    await wrapper.setProps({ filter: 'pending', acknowledging: false })
    expect(wrapper.get('[data-inbox-task]').attributes('data-inbox-task')).toBe('queue')
    expect(summary.text()).toContain('待处理 1')
    expect(wrapper.get<HTMLButtonElement>(markRead).element.disabled).toBe(false)
  })

  it('distinguishes an absent cutoff from zero and drops delayed actions after updates or disabling', async () => {
    const wrapper = mount(AgentTaskCenter, { props: { tasks: [failed] } })
    expect(wrapper.find(markRead).exists()).toBe(false)
    await wrapper.setProps({ since: 0 })
    const summary = wrapper.getComponent(AgentAwaySummary)
    const acknowledge = summary.getComponent(VButton).vm.$.vnode.props!.onClick as () => void
    const retry = wrapper.findAllComponents(VButton).find(item => item.props('ariaLabel') === '重试 加载资料')!.vm.$.vnode.props!.onClick as () => void
    await wrapper.setProps({ tasks: [{ ...failed, status: 'running', updatedAt: 19 }] })
    acknowledge()
    summary.vm.$emit('acknowledge', 12)
    retry()
    expect(wrapper.emitted('retry')).toBeUndefined()
    expect(wrapper.emitted('acknowledge')).toBeUndefined()
    expect(wrapper.get('[role="status"]').text()).toContain('进行中 1')
    await wrapper.setProps({ disabled: true })
    expect(wrapper.get<HTMLButtonElement>(markRead).element.disabled).toBe(true)
    expect(wrapper.get<HTMLButtonElement>('[aria-label="打开 加载资料"]').element.disabled).toBe(true)
    summary.vm.$emit('acknowledge', 19)
    expect(wrapper.emitted('acknowledge')).toBeUndefined()
    await wrapper.setProps({ disabled: false })
    await wrapper.get(markRead).trigger('click')
    expect(wrapper.emitted('acknowledge')).toEqual([[19]])
    await wrapper.setProps({ tasks: [{ ...failed, updatedAt: Infinity }] })
    expect(wrapper.find(markRead).exists()).toBe(false)
    expect(wrapper.get('[data-inbox-task="load"]').text()).toContain('加载资料')
  })
})

it('binds a late native read key and rejects empty or replacement keys on the same instance', async () => {
  const wrapper = mount(AgentAwayAcknowledge, { props: { actionKey: '', disabled: false } })
  await wrapper.get(markRead).trigger('click')
  expect(wrapper.emitted('request')).toBeUndefined()
  await wrapper.setProps({ actionKey: '12:0:1:0:0' })
  await wrapper.get(markRead).trigger('click')
  for (const actionKey of ['', '12:0:0:0:1']) {
    await wrapper.setProps({ actionKey })
    await wrapper.get(markRead).trigger('click')
  }
  expect(wrapper.emitted('request')).toEqual([['12:0:1:0:0']])
})

it('native AgentAwaySummary binds reads to the displayed counts, even when the watermark stays at zero', async () => {
  const summary: AgentAwaySummaryData = { watermark: 0, pending: 1, failed: 0, running: 0, completed: 0 }
  const wrapper = mount(AgentAwaySummary, { props: { summary } })
  const stale = wrapper.getComponent(VButton).vm.$.vnode.props!.onClick as () => void
  await wrapper.setProps({ acknowledging: true })
  stale()
  expect(wrapper.emitted('acknowledge')).toBeUndefined()
  await wrapper.setProps({ acknowledging: false, summary: { ...summary, pending: 0, completed: 1 } })
  stale()
  expect(wrapper.emitted('acknowledge')).toBeUndefined()
  await wrapper.get(markRead).trigger('click')
  expect(wrapper.emitted('acknowledge')).toEqual([[0]])
  expect(wrapper.text()).toContain('已完成 1')
  for (const empty of [null, { ...summary, pending: 0 }, { ...summary, failed: -1 }, { ...summary, watermark: NaN }]) {
    await wrapper.setProps({ summary: empty })
    expect(wrapper.find(markRead).exists()).toBe(false)
  }
})
