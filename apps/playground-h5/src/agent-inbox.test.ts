// @vitest-environment jsdom

import type { AgentInboxTask } from './components/blocks/agent-inbox.types'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import AgentInbox from './components/blocks/agent-inbox.vue'
import { VButton } from './components/ui/button'
import AgentInboxDemo from './features/AgentInboxDemo.vue'

enableAutoUnmount(afterEach)

const approval: AgentInboxTask = { id: 'share', title: '分享报告', summary: '仅评审组', detail: '只读', status: 'needs-approval', retryable: true }
const failed: AgentInboxTask = { id: 'load', title: '加载资料', status: 'failed', retryable: true }

describe('H5 Agent Inbox', () => {
  it('includes approval in pending, preserves order and exposes only an open request for review', async () => {
    const tasks: AgentInboxTask[] = [{ id: 'notes', title: '笔记', status: 'needs-input' }, failed, approval]
    const wrapper = mount(AgentInbox, { props: { tasks } })
    await wrapper.get('[aria-label="待处理 (2)"]').trigger('click')
    expect(wrapper.findAll('[data-inbox-task]').map(row => row.attributes('data-inbox-task'))).toEqual(['notes', 'share'])
    const review = wrapper.get('[data-status="needs-approval"]')
    expect(review.text()).toContain('仅评审组')
    expect(review.text()).toContain('只读')
    expect(review.findAll('button').map(item => item.text())).toEqual(['查看审批'])
    await review.get('[aria-label="查看审批 分享报告"]').trigger('click')
    expect(wrapper.emitted('open')).toEqual([['share']])
    expect(wrapper.emitted('retry')).toBeUndefined()
    expect(review.attributes('data-status')).toBe('needs-approval')
    await wrapper.setProps({ disabled: true })
    expect(review.get<HTMLButtonElement>('button').element.disabled).toBe(true)
    await wrapper.get('[aria-label="失败 (1)"]').trigger('click')
    await wrapper.setProps({ tasks: [approval] })
    expect(wrapper.get('[aria-label="失败 (0)"]').attributes('aria-pressed')).toBe('true')
    expect(wrapper.get('[role="status"]').text()).toBe('当前筛选下暂无任务')
    await wrapper.setProps({ tasks: [] })
    expect(wrapper.get('[role="status"]').text()).toBe('暂无任务')
  })

  it('waits for a controlled filter and locks only pending task actions, including delayed taps', async () => {
    const wrapper = mount(AgentInbox, { props: { tasks: [failed, approval], filter: 'all' } })
    const retry = wrapper.findAllComponents(VButton).find(item => item.attributes('aria-label') === '重试 加载资料')!.vm.$.vnode.props!.onClick as () => void
    await wrapper.get('[aria-label="重试 加载资料"]').trigger('click')
    await wrapper.setProps({ pendingIds: [failed.id] })
    for (const label of ['打开 加载资料', '重试 加载资料']) {
      expect(wrapper.get<HTMLButtonElement>(`[aria-label="${label}"]`).element.disabled).toBe(true)
    }
    retry()
    expect(wrapper.emitted('retry')).toEqual([['load']])
    await wrapper.get('[aria-label="查看审批 分享报告"]').trigger('click')
    expect(wrapper.emitted('open')).toEqual([['share']])

    await wrapper.get('[aria-label="全部 (2)"]').trigger('click')
    await wrapper.get('[aria-label="待处理 (1)"]').trigger('click')
    expect(wrapper.emitted('update:filter')).toEqual([['pending']])
    expect(wrapper.get('[aria-label="全部 (2)"]').attributes('aria-pressed')).toBe('true')
    expect(wrapper.find('[data-inbox-task="load"]').exists()).toBe(true)
    await wrapper.setProps({ filter: 'pending', pendingIds: [] })
    expect(wrapper.find('[data-inbox-task="load"]').exists()).toBe(false)
    retry()
    expect(wrapper.emitted('retry')).toEqual([['load']])
    await wrapper.setProps({ filter: 'failed' })
    await wrapper.get('[aria-label="重试 加载资料"]').trigger('click')
    expect(wrapper.emitted('retry')).toEqual([['load'], ['load']])
  })

  it('rechecks the latest task and action eligibility for delayed clicks', async () => {
    const wrapper = mount(AgentInbox, { props: { tasks: [failed] } })
    const capture = (label: string) => wrapper.findAllComponents(VButton).find(item => item.attributes('aria-label') === label)!.vm.$.vnode.props!.onClick as () => void
    const open = capture('打开 加载资料')
    const retry = capture('重试 加载资料')
    await wrapper.get('[aria-label="重试 加载资料"]').trigger('click')
    expect(wrapper.get('[data-inbox-task="load"]').attributes('data-status')).toBe('failed')
    await wrapper.setProps({ tasks: [{ ...failed, disabled: true }] })
    open()
    retry()
    await wrapper.setProps({ tasks: [{ ...failed, retryable: false }] })
    retry()
    await wrapper.setProps({ tasks: [{ ...failed, status: 'needs-approval' }] })
    open()
    retry()
    await wrapper.setProps({ tasks: [approval] })
    open()
    retry()
    expect(wrapper.emitted('open')).toBeUndefined()
    expect(wrapper.emitted('retry')).toEqual([['load']])
  })

  it('keeps the demo approval pending after review and resumes the accepted sequence', async () => {
    const wrapper = mount(AgentInboxDemo)
    async function click(text: string) {
      await wrapper.findAll('button').find(item => item.text().includes(text))!.trigger('click')
    }
    await click('连续问答与审批')
    await click('查看审批')
    expect(wrapper.get('[data-agent-inbox-demo="task"]').text()).toContain('查看不会批准或发送报告')
    await click('返回任务列表')
    expect(wrapper.get('[data-inbox-task="publish"]').attributes('data-status')).toBe('needs-approval')
    await wrapper.get('[aria-label="打开 补充报告要求"]').trigger('click')
    await click('项目概况')
    await click('风险清单')
    await click('提交回答')
    await click('返回任务列表')
    expect(wrapper.get('[data-inbox-task="preferences"]').attributes('data-status')).toBe('needs-input')
    await wrapper.get('[aria-label="打开 补充报告要求"]').trigger('click')
    expect(wrapper.get('[role="status"]').text()).toContain('项目概况、风险清单')
    await click('项目组')
    await click('提交回答')
    await click('返回任务列表')
    expect(wrapper.get('[data-inbox-task="preferences"]').attributes('data-status')).toBe('completed')
    expect(wrapper.get('[data-inbox-task="preferences"]').text()).toContain('项目概况、风险清单；项目组')
  })
})
