// @vitest-environment jsdom

import type { StreamChunk } from '@tanstack/ai'
import { ChatClient, stream } from '@tanstack/ai-client'
import { EventType, hashSchemaInput, normalizeApprovalSchema, withInterruptBinding } from '@tanstack/ai/client'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { AgentApproval, AgentEventRenderer } from './components/agent-ui/conversation'
import { agentCanResolveApproval, agentSnapshotProjection } from './components/agent-ui/presentation'

const resumeState = { threadId: 'review', runId: 'run' }
const originalArgs = { account: 'private-account' }
const preview = {
  requestedBy: ' 服务台 ',
  action: '关闭工单',
  parameters: '工单 23',
  impact: '仅当前工单',
  riskLevel: '中等',
  reversibility: '管理员可重新打开',
  internalNotes: 'private-notes',
}

function serverClient({ generation = 0, custom = false, failOnce = false, expiresAt }: {
  generation?: number
  custom?: boolean
  failOnce?: boolean
  expiresAt?: string
} = {}) {
  const schema = normalizeApprovalSchema(custom ? { approve: z.object({ ticket: z.string() }) } : undefined)
  const interrupt = withInterruptBinding({
    id: 'review-id',
    toolCallId: 'call',
    reason: 'tool_call',
    message: '请核对工单',
    responseSchema: schema.responseSchema,
    metadata: { input: originalArgs, varoApprovalPreview: preview, secret: 'private-metadata' },
  }, {
    v: 1,
    kind: 'tool-approval',
    interruptId: 'review-id',
    interruptedRunId: resumeState.runId,
    generation,
    toolName: 'ticket.close',
    toolCallId: 'call',
    originalArgs,
    ...(expiresAt ? { expiresAt } : {}),
    inputSchemaHash: hashSchemaInput(undefined),
    approvalSchemaHash: schema.approvalSchemaHash,
    responseSchemaHash: schema.responseSchemaHash,
  })
  const submissions: unknown[] = []
  const client = new ChatClient({
    threadId: resumeState.threadId,
    initialMessages: [{ id: 'proposal', role: 'assistant', parts: [
      { type: 'tool-call', id: 'call', name: 'ticket.close', arguments: JSON.stringify(originalArgs), state: 'input-complete' },
    ] }],
    initialResumeSnapshot: { resumeState, pendingInterrupts: [interrupt] },
    connection: stream(async function* (_messages, _data, _signal, input): AsyncGenerator<StreamChunk> {
      submissions.push(input.resume)
      yield { type: EventType.RUN_STARTED, threadId: input.threadId, runId: input.runId }
      if (failOnce && submissions.length === 1) { throw new Error('恢复连接失败') }
      yield { type: EventType.RUN_FINISHED, threadId: input.threadId, runId: input.runId }
    }),
  })
  return { client, submissions }
}

describe('H5 server-only tool approvals', () => {
  it.each(['approve', 'reject'] as const)('keeps %s ID-only until the application resolves the live SDK interrupt', async (action) => {
    const { client, submissions } = serverClient()
    const snapshot = client.getSnapshot()
    const wrapper = mount(AgentEventRenderer, { props: { snapshot } })
    try {
      const card = wrapper.getComponent(AgentApproval)
      expect(card.text()).toContain('确认工具：ticket.close')
      for (const text of ['发起方：服务台', '操作：关闭工单', '参数摘要：工单 23', '影响范围：仅当前工单', '风险等级：中等', '可逆性：管理员可重新打开']) {
        expect(card.text()).toContain(text)
      }
      expect(wrapper.html()).not.toContain('private-')
      const display = agentSnapshotProjection(snapshot)
      expect(JSON.stringify([display.approvals, display.renderedMessage])).not.toContain('private-')
      await card.get(`.agent-approval__${action}`).trigger('click')
      expect(wrapper.emitted(action)).toEqual([['review-id']])
      expect(submissions).toEqual([])
      const interrupt = client.getInterrupts().find(item => item.id === wrapper.emitted(action)![0]![0])
      if (interrupt?.kind !== 'server-tool-approval') { throw new Error('Expected a payloadless server approval') }
      expect(agentCanResolveApproval(client.getSnapshot(), interrupt)).toBe(true)
      interrupt.resolveInterrupt(action === 'approve')
      await vi.waitFor(() => expect(client.getSnapshot().interruptState.resuming).toBe(false))
      expect(submissions).toEqual([[{ interruptId: 'review-id', status: 'resolved', payload: { approved: action === 'approve' } }]])
      await wrapper.setProps({ snapshot: client.getSnapshot() })
      expect(wrapper.findComponent(AgentApproval).exists()).toBe(false)
    }
    finally { wrapper.unmount(); client.dispose() }
  })

  it('never upgrades a generic SDK interrupt requiring a custom payload to a boolean decision', () => {
    const { client } = serverClient({ custom: true })
    const wrapper = mount(AgentEventRenderer, { props: { snapshot: client.getSnapshot() } })
    try {
      expect(client.getInterrupts()[0]).toMatchObject({ kind: 'generic', canResolve: true })
      expect(wrapper.findComponent(AgentApproval).exists()).toBe(false)
      expect(wrapper.text()).not.toContain('工单 23')
      expect(wrapper.html()).not.toContain('private-')
    }
    finally { wrapper.unmount(); client.dispose() }
  })

  it('rejects stale callbacks for a reused ID and expires the next binding without another SDK publication', async () => {
    vi.useFakeTimers()
    const first = serverClient()
    const next = serverClient({ generation: 1, expiresAt: new Date(Date.now() + 1_000).toISOString() })
    const wrapper = mount(AgentEventRenderer, { props: { snapshot: first.client.getSnapshot() } })
    try {
      const handlers = wrapper.getComponent(AgentApproval).vm.$.vnode.props!
      await wrapper.setProps({ snapshot: next.client.getSnapshot() })
      handlers.onApprove()
      handlers.onReject()
      expect(wrapper.emitted('approve')).toBeUndefined()
      expect(wrapper.emitted('reject')).toBeUndefined()
      expect(wrapper.getComponent(AgentApproval).props('disabled')).toBe(false)
      await vi.advanceTimersByTimeAsync(1_000)
      expect(wrapper.text()).toContain('审批已过期')
      expect(wrapper.get<HTMLButtonElement>('.agent-approval__reject').element.disabled).toBe(true)
      expect(wrapper.get<HTMLButtonElement>('.agent-approval__approve').element.disabled).toBe(true)
      wrapper.getComponent(AgentApproval).vm.$emit('approve', '')
      expect(wrapper.emitted('approve')).toBeUndefined()
    }
    finally { wrapper.unmount(); first.client.dispose(); next.client.dispose(); vi.useRealTimers() }
  })

  it('stops offering transport retry when the original approval expires', async () => {
    vi.useFakeTimers()
    const deadline = Date.now() + 60_000
    const { client } = serverClient({ failOnce: true, expiresAt: new Date(deadline).toISOString() })
    const wrapper = mount(AgentEventRenderer, { props: { snapshot: client.getSnapshot() } })
    try {
      const item = client.getInterrupts()[0]
      if (item?.kind !== 'server-tool-approval') { throw new Error('Expected server approval') }
      item.resolveInterrupt(true)
      await vi.waitFor(() => expect(agentSnapshotProjection(client.getSnapshot()).canRetryInterrupts).toBe(true))
      const failed = client.getSnapshot()
      await wrapper.setProps({ snapshot: failed })
      expect(wrapper.text()).toContain('重试中断')
      await vi.advanceTimersByTimeAsync(deadline - Date.now())
      expect(wrapper.text()).toContain('审批已过期')
      expect(wrapper.text()).not.toContain('重试中断')
      expect(agentSnapshotProjection(failed).canRetryInterrupts).toBe(false)
      expect(wrapper.text()).toContain('取消中断')
    }
    finally { wrapper.unmount(); client.dispose(); vi.useRealTimers() }
  })

  it('retries the failed server decision without regenerating or requesting approval twice', async () => {
    const { client, submissions } = serverClient({ failOnce: true })
    const wrapper = mount(AgentEventRenderer, { props: { snapshot: client.getSnapshot() } })
    try {
      const item = client.getInterrupts()[0]
      if (item?.kind !== 'server-tool-approval') { throw new Error('Expected server approval') }
      item.resolveInterrupt(true)
      await wrapper.setProps({ snapshot: client.getSnapshot() })
      expect(wrapper.text()).toContain('正在恢复执行')
      await vi.waitFor(() => expect(agentSnapshotProjection(client.getSnapshot()).canRetryInterrupts).toBe(true))
      await wrapper.setProps({ snapshot: client.getSnapshot() })
      expect(wrapper.get('[role="alert"]').text()).toContain('恢复连接失败')
      expect(wrapper.getComponent(AgentApproval).props('disabled')).toBe(true)
      await wrapper.findAll('button').find(button => button.text() === '重试中断')!.trigger('click')
      expect(wrapper.emitted('retryInterrupts')).toEqual([[]])
      expect(wrapper.emitted('retry')).toBeUndefined()
      client.retryInterrupts()
      await vi.waitFor(() => expect(client.getInterrupts()).toEqual([]))
      await vi.waitFor(() => expect(client.getSnapshot().interruptState.resuming).toBe(false))
      expect(submissions).toEqual([[{ interruptId: 'review-id', status: 'resolved', payload: { approved: true } }], submissions[0]])
    }
    finally { wrapper.unmount(); client.dispose() }
  })
})
