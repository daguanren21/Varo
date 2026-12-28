// @vitest-environment jsdom

import type { StreamChunk } from '@tanstack/ai'
import type { ChatClientSnapshot, Interrupt } from '@tanstack/ai-client'
import { ChatClient, stream } from '@tanstack/ai-client'
import { EventType, hashSchemaInput, normalizeApprovalSchema, toolDefinition, withInterruptBinding } from '@tanstack/ai/client'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import AgentApproval from './components/agent-ui/AgentApproval.vue'
import AgentEventRenderer from './components/agent-ui/AgentEventRenderer.vue'
import AgentInterruptControls from './components/agent-ui/AgentInterruptControls.vue'
import { agentCanResolveApproval, agentInputBlocked } from './components/agent-ui/presentation'

const resumeState = { threadId: 'native', runId: 'paused' }
const originalArgs = { token: 'private-input' }

function descriptor(call = 'call', custom = false, expiresAt?: string) {
  const schema = normalizeApprovalSchema(custom ? { reject: z.object({ reason: z.string() }) } : undefined)
  return withInterruptBinding({
    id: 'decision',
    toolCallId: call,
    reason: 'tool_call',
    ...(expiresAt ? { expiresAt } : {}),
    responseSchema: schema.responseSchema,
    metadata: { kind: 'approval', input: originalArgs, varoApprovalPreview: {
      action: '撤回通知',
      parameters: '通知 7',
      riskLevel: '高',
      reversibility: '不可撤销',
      impact: { raw: 'private-impact' },
    } },
  }, {
    v: 1,
    kind: 'tool-approval',
    interruptId: 'decision',
    interruptedRunId: resumeState.runId,
    generation: 0,
    toolName: 'notice.recall',
    toolCallId: call,
    originalArgs,
    inputSchemaHash: hashSchemaInput(undefined),
    approvalSchemaHash: schema.approvalSchemaHash,
    responseSchemaHash: schema.responseSchemaHash,
  })
}

function hydrate(interrupt: Interrupt) {
  const submissions: unknown[] = []
  const client = new ChatClient({
    threadId: resumeState.threadId,
    initialResumeSnapshot: { resumeState, pendingInterrupts: [interrupt] },
    connection: stream(async function* (_messages, _data, _signal, input): AsyncGenerator<StreamChunk> {
      submissions.push(input.resume)
      yield { type: EventType.RUN_STARTED, threadId: input.threadId, runId: input.runId }
      yield { type: EventType.RUN_FINISHED, threadId: input.threadId, runId: input.runId }
    }),
  })
  const snapshot: ChatClientSnapshot = JSON.parse(JSON.stringify(client.getSnapshot()))
  return { client, snapshot, submissions }
}

describe('Weapp server-only tool approvals', () => {
  it.each(['approve', 'reject'] as const)('forwards %s from serialized props and leaves SDK resolution to the application', async (action) => {
    const { client, snapshot, submissions } = hydrate(descriptor())
    const wrapper = mount(AgentEventRenderer, { props: { snapshot } })
    try {
      const card = wrapper.getComponent(AgentApproval)
      expect(card.text()).toContain('确认工具：notice.recall')
      expect(card.text()).toContain('参数摘要：通知 7')
      expect(card.text()).toContain('风险等级：高')
      expect(card.text()).toContain('可逆性：不可撤销')
      expect(card.text()).not.toContain('影响范围：')
      expect(wrapper.html()).not.toContain('private-')
      expect(JSON.stringify(wrapper.getComponent(AgentInterruptControls).props('projection'))).not.toContain('private-')
      await card.get(`button.agent-approval__${action}`).trigger('click')
      expect(wrapper.emitted(action)).toEqual([['decision']])
      expect(submissions).toEqual([])
      const interrupt = client.getInterrupts().find(item => item.id === wrapper.emitted(action)![0]![0])
      if (interrupt?.kind !== 'server-tool-approval') { throw new Error('Expected server approval') }
      expect(agentCanResolveApproval(client.getSnapshot(), interrupt)).toBe(true)
      interrupt.resolveInterrupt(action === 'approve')
      await vi.waitFor(() => expect(client.getSnapshot().interruptState.resuming).toBe(false))
      expect(submissions).toEqual([[{ interruptId: 'decision', status: 'resolved', payload: { approved: action === 'approve' } }]])
      await wrapper.setProps({ snapshot: client.getSnapshot() })
      expect(wrapper.findComponent(AgentApproval).exists()).toBe(false)
    }
    finally { wrapper.unmount(); client.dispose() }
  })

  it('never treats a payload-bearing generic or a hidden client tool as an approval', async () => {
    const { client, snapshot } = hydrate(descriptor('call', true))
    const tool = toolDefinition({ name: 'notice.read', description: 'Read notice' }).client()
    const hidden = new ChatClient({
      threadId: resumeState.threadId,
      tools: [tool],
      connection: stream(async function* () {}),
      initialResumeSnapshot: { resumeState, pendingInterrupts: [withInterruptBinding({
        id: 'execution',
        reason: 'tanstack:client_tool_execution',
        toolCallId: 'lookup',
      }, {
        v: 1,
        kind: 'client-tool-execution',
        interruptId: 'execution',
        generation: 0,
        interruptedRunId: resumeState.runId,
        toolName: tool.name,
        toolCallId: 'lookup',
        outputSchemaHash: hashSchemaInput(tool.outputSchema),
        responseSchemaHash: hashSchemaInput(undefined),
      })] },
    })
    const wrapper = mount(AgentEventRenderer, { props: { snapshot } })
    try {
      expect(client.getInterrupts()[0]).toMatchObject({ kind: 'generic', canResolve: true })
      expect(wrapper.findComponent(AgentApproval).exists()).toBe(false)
      expect(wrapper.text()).not.toContain('通知 7')
      await wrapper.setProps({ snapshot: hidden.getSnapshot() })
      expect(hidden.getInterrupts()).toEqual([])
      expect(agentInputBlocked(hidden.getSnapshot())).toBe(true)
      expect(wrapper.findAll('button')).toEqual([])
    }
    finally { wrapper.unmount(); client.dispose(); hidden.dispose() }
  })

  it('rejects a replaced tool call and disables expired controls without a new snapshot', async () => {
    vi.useFakeTimers()
    const first = hydrate(descriptor())
    const next = hydrate(descriptor('replacement', false, new Date(Date.now() + 1_000).toISOString()))
    const wrapper = mount(AgentEventRenderer, { props: { snapshot: first.snapshot } })
    try {
      const controls = wrapper.getComponent(AgentInterruptControls)
      const stale = controls.props('projection').approvals[0]!
      const handlers = controls.vm.$.vnode.props!
      await wrapper.setProps({ snapshot: next.snapshot })
      handlers.onApprove(stale)
      handlers.onReject(stale)
      expect(wrapper.emitted('approve')).toBeUndefined()
      expect(wrapper.emitted('reject')).toBeUndefined()
      expect(wrapper.getComponent(AgentApproval).props('disabled')).toBe(false)
      await vi.advanceTimersByTimeAsync(1_000)
      expect(wrapper.text()).toContain('审批已过期')
      expect(wrapper.getComponent(AgentApproval).props('disabled')).toBe(true)
      wrapper.getComponent(AgentApproval).vm.$emit('reject')
      expect(wrapper.emitted('reject')).toBeUndefined()
    }
    finally { wrapper.unmount(); first.client.dispose(); next.client.dispose(); vi.useRealTimers() }
  })

  it('keeps validation recoverable but blocks a stale, submitting or resuming decision', async () => {
    const { client, snapshot } = hydrate(descriptor())
    const interrupt = client.getInterrupts()[0]
    if (interrupt?.kind !== 'server-tool-approval') { throw new Error('Expected server approval') }
    const wrapper = mount(AgentEventRenderer, { props: { snapshot } })
    try {
      const state = snapshot.interruptState
      const error = {
        scope: 'item' as const,
        source: 'server' as const,
        code: 'invalid-edited-args' as const,
        retryable: false,
        message: '请更正参数',
        interruptId: interrupt.id,
        interruptedRunId: interrupt.interruptedRunId,
        generation: interrupt.generation,
        threadId: interrupt.threadId,
      }
      const invalid = { ...interrupt, status: 'error' as const, errors: [error] }
      await wrapper.setProps({ snapshot: { ...snapshot, interruptState: { ...state, interrupts: [invalid] } } })
      expect(wrapper.get('[role="alert"]').text()).toContain('请更正参数')
      await wrapper.get('button.agent-approval__approve').trigger('click')
      expect(wrapper.emitted('approve')).toEqual([['decision']])
      for (const [item, resuming, label] of [
        [{ ...invalid, errors: [{ ...error, code: 'stale' as const, message: '已撤回' }] }, false, '审批已失效'],
        [{ ...interrupt, status: 'submitting' as const }, false, '正在提交审批'],
        [interrupt, true, '正在恢复执行'],
      ] as const) {
        await wrapper.setProps({ snapshot: { ...snapshot, interruptState: { ...state, interrupts: [item], resuming } } })
        expect(wrapper.text()).toContain(label)
        expect(wrapper.getComponent(AgentApproval).props('disabled')).toBe(true)
        wrapper.getComponent(AgentApproval).vm.$emit('approve', '')
        wrapper.getComponent(AgentApproval).vm.$emit('reject')
      }
      expect(wrapper.emitted('approve')).toEqual([['decision']])
      expect(wrapper.emitted('reject')).toBeUndefined()
    }
    finally { wrapper.unmount(); client.dispose() }
  })
})
