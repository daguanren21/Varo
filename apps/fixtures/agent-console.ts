import type { StreamChunk } from '@tanstack/ai'
import type { ChatClientSnapshot, ServerToolApprovalInterrupt } from '@tanstack/ai-client'
import { ChatClient, stream } from '@tanstack/ai-client'
import { EventType, hashSchemaInput, normalizeApprovalSchema, withInterruptBinding } from '@tanstack/ai/client'

const review = '申请审阅：本周简报'
const failure = '演示一次生成失败'
export const writingCommands = [
  { id: 'outline', label: '列提纲', template: '为「{主题}」列提纲' },
  { id: 'review', label: '申请审阅', template: review },
  { id: 'retry', label: '体验失败重试', template: failure },
]
export const writingNotes = [
  '从读者最关心的变化写起。',
  '背景：本周完成了首轮访谈，三位试用者提到首次使用时不清楚下一步。',
  '建议：用一条具体反馈解释变化，最后留下一个可以在下周验证的问题。',
]
const reviewTool = 'draft.review'

export function writingContext(notes: string, draft: string) {
  return [
    { id: 'notes', label: '写作资料', tokens: Array.from(notes).length },
    { id: 'draft', label: '当前输入', tokens: Array.from(draft).length },
  ]
}

function reviewPending({ interruptState: state }: ChatClientSnapshot) {
  return state.resuming || state.hasPendingInterrupts || state.interrupts.length > 0 || state.interruptErrors.length > 0
}

export function writingControls(snapshot: ChatClientSnapshot) {
  const pending = reviewPending(snapshot)
  const running = !pending && snapshot.isLoading
  const retryable = !pending && !running && Boolean(snapshot.error)
  const status = pending ? '等待审阅决定' : running ? '正在生成' : retryable ? '生成失败' : '就绪'
  return { pending, running, retryable, status }
}

interface WritingGuards {
  agentCanResolveApproval: (snapshot: ChatClientSnapshot, item: ServerToolApprovalInterrupt) => boolean
  agentSnapshotProjection: (snapshot: ChatClientSnapshot) => { canRetryInterrupts: boolean, canCancelInterrupts: boolean }
}

function nextChunk(signal?: AbortSignal) {
  return new Promise<void>((resolve) => {
    if (signal?.aborted) { resolve(); return }
    const finish = () => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', finish)
      resolve()
    }
    const timer = setTimeout(finish, 180)
    signal?.addEventListener('abort', finish, { once: true })
  })
}

// A local AG-UI producer for both playgrounds. No client tool, remote model or external side effect.
export function createWritingClient(notes: () => string, guards: WritingGuards) {
  const threadId = 'local-writing'
  let pending: { id: string, runId: string, toolCallId: string } | undefined
  const connection = stream(async function* (history, data, signal, input): AsyncGenerator<StreamChunk> {
    const { runId } = input
    const messageId = `answer-${runId}`
    const last = history.at(-1)
    const prompt = last && 'parts' in last ? last.parts.find(part => part.type === 'text')?.content : last?.content
    yield { type: EventType.RUN_STARTED, threadId, runId }
    if (data?.fail) { throw new Error('本地生成已中断，请重试。') }
    yield { type: EventType.TEXT_MESSAGE_START, role: 'assistant', messageId }
    if (input.resume?.length) {
      const result = input.resume[0]!
      if (!pending || input.resume.length !== 1 || threadId !== input.threadId || pending.runId !== input.parentRunId || pending.id !== result.interruptId) {
        throw new Error('审阅请求已失效。')
      }
      const { toolCallId } = pending
      pending = undefined
      const approved = result.status !== 'cancelled' && (result.payload === true || (typeof result.payload === 'object' && result.payload !== null && 'approved' in result.payload && result.payload.approved === true))
      yield { type: EventType.TEXT_MESSAGE_CONTENT, messageId, delta: approved ? '本周简报已标记为待审阅，仅在本次演示中生效。' : '已取消审阅，本周简报仍是草稿。' }
      yield { type: EventType.TOOL_CALL_RESULT, role: 'tool', messageId: `receipt-${runId}`, toolCallId, content: JSON.stringify({ approved }), ...(!approved ? { metadata: { tanstack: { toolResultOutcome: result.status === 'cancelled' ? 'cancelled' : 'denied' } } } : {}) }
    }
    else if (prompt === review) {
      const id = `approval-${runId}`
      const toolCallId = `review-${runId}`
      const schema = normalizeApprovalSchema(undefined)
      pending = { id, toolCallId, runId }
      yield { type: EventType.TEXT_MESSAGE_CONTENT, messageId, delta: '请确认是否将本周简报交给审阅人。' }
      yield { type: 'TOOL_CALL_START', toolCallId, toolCallName: reviewTool, parentMessageId: messageId }
      yield { type: EventType.TOOL_CALL_ARGS, toolCallId, delta: '{}' }
      yield { type: 'TOOL_CALL_END', toolCallId }
      yield { type: EventType.TEXT_MESSAGE_END, messageId }
      const interrupt = withInterruptBinding({
        id, toolCallId, reason: 'tool_call', message: '提交本周简报', responseSchema: schema.responseSchema,
        metadata: {
          kind: 'approval', toolName: reviewTool, input: {},
          varoApprovalPreview: { action: '提交审阅', parameters: '本周简报 · 编辑组', impact: '仅更新本地演示，不发送通知', riskLevel: '低', reversibility: '关闭页面后重置' },
        },
      }, {
        v: 1, kind: 'tool-approval', interruptId: id, interruptedRunId: runId, generation: 0, toolName: reviewTool, toolCallId, originalArgs: {},
        inputSchemaHash: hashSchemaInput(undefined), approvalSchemaHash: schema.approvalSchemaHash, responseSchemaHash: schema.responseSchemaHash,
      })
      yield { type: EventType.RUN_FINISHED, threadId, runId, outcome: { type: 'interrupt', interrupts: [interrupt] } }
      return
    }
    else {
      const title = prompt === failure ? '本周简报' : String(prompt)
      const answer = Array.from(`**${title}**\n\n${notes()}\n\n1. 开头：这周发生了什么？\n2. 证据：哪条反馈最能说明问题？\n3. 行动：谁来验证下一步？`)
      for (let index = 0; index < answer.length; index += 4) {
        await nextChunk(signal)
        if (signal?.aborted) { return }
        yield { type: EventType.TEXT_MESSAGE_CONTENT, messageId, delta: answer.slice(index, index + 4).join('') }
      }
    }
    yield { type: EventType.TEXT_MESSAGE_END, messageId }
    yield { type: EventType.RUN_FINISHED, threadId, runId }
  })
  const client = new ChatClient({ threadId, connection })
  function send(text: string, mode?: 'queue' | 'interrupt') {
    const current = client.getSnapshot()
    const request = text.trim()
    if (!request || request.startsWith('/') || reviewPending(current) || current.isLoading !== Boolean(mode)) { return false }
    void client.sendMessage(request, { fail: request === failure }, { whenBusy: mode ?? 'queue' })
    return true
  }
  function stop() {
    if (writingControls(client.getSnapshot()).running) { client.stop() }
  }
  function retry() {
    if (writingControls(client.getSnapshot()).retryable) { void client.reload() }
  }
  function cancel(id: string) { client.cancelQueued(id) }
  function decide(id: string, approved: boolean) {
    const item = client.getInterrupts().find(item => item.id === id)
    if (item?.kind === 'server-tool-approval' && item.toolName === reviewTool && guards.agentCanResolveApproval(client.getSnapshot(), item)) {
      item.resolveInterrupt(approved)
    }
  }
  function retryInterrupts() {
    if (guards.agentSnapshotProjection(client.getSnapshot()).canRetryInterrupts) { client.retryInterrupts() }
  }
  function cancelInterrupts() {
    if (guards.agentSnapshotProjection(client.getSnapshot()).canCancelInterrupts) { client.cancelInterrupts() }
  }
  return { client, send, stop, retry, cancel, decide, retryInterrupts, cancelInterrupts }
}
