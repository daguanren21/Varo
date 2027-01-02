import type { ChatClientSnapshot, UIMessage } from '@tanstack/ai-client'
import type { ChatUIInterrupt, ChatUISelectedMessage, ChatUISelectedPart } from '@tanstack/ai-client/ui'
import type { AgentChoice, AgentConversationEntry, AgentPartStatus, AgentStreamStatus, AgentToolPart, AgentTraceStep } from '../agent-ui/types'
import { selectChatUI } from '@tanstack/ai-client/ui'

export const agentPartStatusLabels: Readonly<Record<AgentPartStatus, string>> = {
  waiting: '等待中',
  running: '进行中',
  completed: '已完成',
  failed: '失败',
}

export const agentToolOutcomeLabels: Readonly<Record<'cancelled' | 'denied', string>> = {
  cancelled: '已取消',
  denied: '已拒绝',
}

export function agentStreamIsFinal(status: AgentStreamStatus): boolean {
  return status === 'completed' || status === 'failed' || status === 'cancelled'
}

export function agentStreamNotice(status: AgentStreamStatus): string {
  if (status === 'waiting') { return '等待确认' }
  if (status === 'cancelled') { return '已取消' }
  return ''
}

export function agentTraceDetail(step: AgentTraceStep): string {
  return step.detail ?? step.content ?? ''
}

export function agentTraceDuration(step: AgentTraceStep): string {
  if (step.duration) { return step.duration }
  return step.durationMs === undefined ? '' : `${(step.durationMs / 1000).toFixed(1)}s`
}

type AgentMessagePart = UIMessage['parts'][number]
type AgentToolCallPart = Extract<AgentMessagePart, { type: 'tool-call' }>
type AgentToolResultPart = Extract<AgentMessagePart, { type: 'tool-result' }>
type AgentActivityPart = Extract<AgentMessagePart, { type: 'activity' }>
type AgentStructuredOutputPart = Extract<AgentMessagePart, { type: 'structured-output' }>

type ApprovalInterrupt = Extract<ChatUIInterrupt, { kind: 'tool-approval' | 'server-tool-approval' }>
export type AgentInterruptIdentity = Pick<ApprovalInterrupt, 'id' | 'threadId' | 'interruptedRunId' | 'generation' | 'kind' | 'toolCallId' | 'toolName'>

const approvalPreviewFields = [
  ['requestedBy', '发起方'],
  ['action', '操作'],
  ['parameters', '参数摘要'],
  ['impact', '影响范围'],
  ['riskLevel', '风险等级'],
  ['reversibility', '可逆性'],
] as const

/** Application-authored display copy, never used to resolve an interrupt. */
export type AgentApprovalPreview = Partial<Record<typeof approvalPreviewFields[number][0], string>>

export interface AgentApprovalDisplay extends AgentInterruptIdentity {
  key: string
  description: string
  statusText: string
  title: string
  preview?: AgentApprovalPreview
  errors: string[]
  canResolve: boolean
}

export interface AgentMessageSegment {
  id: string
  kind: 'text' | 'thinking' | 'tool' | 'data'
  content: string
  tool?: AgentToolPart
  steps: AgentTraceStep[]
}

export interface AgentRenderedMessage {
  id: string
  role: 'assistant' | 'system' | 'user'
  label: string
  timestamp: string
  segments: AgentMessageSegment[]
  final: boolean
  status: AgentStreamStatus
}

export interface AgentInterruptProjection {
  approvals: AgentApprovalDisplay[]
  interruptErrors: string[]
  canRetryInterrupts: boolean
  canCancelInterrupts: boolean
  transactionKey: string
}

export interface AgentSnapshotProjection extends AgentInterruptProjection {
  nextApprovalExpiry?: number
  interruptNotice: string
  error?: string
  message?: UIMessage
  renderedMessage?: AgentRenderedMessage
  messageFinal: boolean
  messageText: string
  reasoning: AgentTraceStep[]
  status: AgentStreamStatus
  tools: AgentToolPart[]
}

/** Return the visible text from standard TanStack message parts. */
export function agentMessageText(message: UIMessage | undefined): string {
  if (!message) { return '' }
  return message.parts
    .filter((part): part is Extract<AgentMessagePart, { type: 'text' }> => part.type === 'text')
    .map(part => part.content)
    .join('')
}

/** Select the active assistant message from the full client transcript. */
export function agentCurrentMessage(snapshot: ChatClientSnapshot): UIMessage | undefined {
  for (let index = snapshot.messages.length - 1; index >= 0; index -= 1) {
    const message = snapshot.messages[index]
    if (message?.role === 'user') { return undefined }
    if (message?.role === 'assistant' && message.parts.length > 0) { return message }
  }
  return undefined
}

/** Preserve SDK messages and their parts by reference; never flatten tool receipts into text. */
export function agentConversationHistory(snapshot: ChatClientSnapshot): UIMessage[] {
  const current = agentCurrentMessage(snapshot)
  return snapshot.messages.filter(message => message !== current && message.parts.length > 0)
}

function hasInterrupts({ interruptState }: ChatClientSnapshot): boolean {
  // Pending client tools block input even when there is no visible approval.
  return interruptState.hasPendingInterrupts || interruptState.interrupts.length > 0 || interruptState.interruptErrors.length > 0
}

export function agentInputBlocked(snapshot: ChatClientSnapshot): boolean {
  return snapshot.isLoading || snapshot.interruptState.resuming || hasInterrupts(snapshot)
}

export function agentSnapshotStatus(snapshot: ChatClientSnapshot): AgentStreamStatus {
  if (snapshot.error || snapshot.status === 'error') { return 'failed' }
  if (snapshot.interruptState.resuming || hasInterrupts(snapshot)) {
    return 'waiting'
  }
  if (snapshot.isLoading || snapshot.status === 'submitted' || snapshot.status === 'streaming') {
    return 'streaming'
  }
  return agentCurrentMessage(snapshot) ? 'completed' : 'idle'
}

function partStatusForSnapshot(status: AgentStreamStatus): AgentPartStatus {
  if (status === 'waiting') { return 'waiting' }
  if (status === 'streaming') { return 'running' }
  if (status === 'failed') { return 'failed' }
  return 'completed'
}

function toolCallStatus(state: AgentToolCallPart['state']): AgentPartStatus {
  if (state === 'approval-requested' || state === 'awaiting-input') { return 'waiting' }
  if (state === 'error') { return 'failed' }
  if (state === 'complete') { return 'completed' }
  return 'running'
}

function toolResultStatus(state: AgentToolResultPart['state']): AgentPartStatus {
  if (state === 'error') { return 'failed' }
  if (state === 'complete') { return 'completed' }
  return 'running'
}

function parseToolInput(argumentsText: string): unknown {
  try { return JSON.parse(argumentsText) }
  catch { return argumentsText }
}

function toolSummary(value: unknown): string | undefined {
  if (typeof value === 'string') { return value }
  if (value === undefined || value === null) { return undefined }
  try { return JSON.stringify(value) }
  catch { return undefined }
}

function activitySummary(part: AgentActivityPart): string {
  const content = part.content
  const fields = [content.title, content.description, content.status]
    .filter((value): value is string => typeof value === 'string' && value.length > 0)
  if (typeof content.progress === 'number' && Number.isFinite(content.progress)) {
    fields.push(`${content.progress}%`)
  }
  return [part.activityType, ...fields].join(' · ')
}

function structuredOutputSummary(part: AgentStructuredOutputPart): string {
  if (part.status === 'error') {
    return [part.errorMessage || '结构化输出失败', part.raw].filter(Boolean).join('\n')
  }
  return part.raw || '结构化输出'
}

type AgentTranscriptDetail = 'full' | 'summary'
const subagentLabels = {
  running: '进行中',
  finished: '已完成',
  error: '失败',
  suspended: '已暂停',
} as const

function selectedTool(selected: ChatUISelectedPart, detail: AgentTranscriptDetail): AgentToolPart | undefined {
  if (selected.key === 'toolCall') {
    const { part, result } = selected
    const outcome = result?.outcome
    const failed = !outcome && (part.state === 'error' || result?.state === 'error')
    const status = outcome ? 'completed' : failed ? 'failed' : result ? toolResultStatus(result.state) : toolCallStatus(part.state)
    if (detail === 'summary') { return { id: part.id, name: part.name, status, ...(outcome ? { outcome } : {}) } }
    const output = part.output ?? result?.content
    const error = outcome ? undefined : result?.error ?? (failed ? toolSummary(output) : undefined)
    return {
      id: part.id,
      input: part.input ?? parseToolInput(part.arguments),
      name: part.name,
      output,
      error,
      status,
      ...(outcome ? { outcome } : {}),
      summary: outcome ? agentToolOutcomeLabels[outcome] : error ?? toolSummary(output),
    }
  }
  if (selected.key === 'toolResult' && !selected.matched) {
    const status = toolResultStatus(selected.part.state)
    const name = selected.part.name ?? '工具结果'
    if (detail === 'summary') {
      return { id: selected.part.toolCallId, name, status: selected.part.outcome ? 'completed' : status, ...(selected.part.outcome ? { outcome: selected.part.outcome } : {}) }
    }
    return {
      id: selected.part.toolCallId,
      name,
      output: selected.part.content,
      error: selected.part.outcome ? undefined : selected.part.error,
      status: selected.part.outcome ? 'completed' : status,
      ...(selected.part.outcome ? { outcome: selected.part.outcome } : {}),
      summary: selected.part.outcome ? agentToolOutcomeLabels[selected.part.outcome] : selected.part.error ?? toolSummary(selected.part.content),
    }
  }
  return undefined
}

function renderMessage(selected: ChatUISelectedMessage, status: AgentStreamStatus, detail: AgentTranscriptDetail, serverApprovals?: ReadonlySet<string>): AgentRenderedMessage {
  const message = selected.message
  const segments: AgentMessageSegment[] = []
  for (const [index, selectedPart] of selected.parts.entries()) {
    const part = selectedPart.part
    const id = `${message.id}:${index}`
    if (selectedPart.key === 'toolResult' && selectedPart.matched) { continue }
    const pendingServerTool = serverApprovals && ((part.type === 'tool-call' && serverApprovals.has(part.id))
      || (part.type === 'tool-result' && serverApprovals.has(part.toolCallId)))
    const tool = selectedTool(selectedPart, pendingServerTool ? 'summary' : detail)
    if (tool) {
      const content = tool.output === undefined ? '' : toolSummary(tool.output) ?? ''
      segments.push({ id, kind: 'tool', content, tool, steps: [] })
    }
    else if (part.type === 'text') {
      segments.push({ id, kind: 'text', content: part.content, steps: [] })
    }
    else if (part.type === 'thinking') {
      segments.push({ id, kind: 'thinking', content: part.content, steps: [{ id, content: part.content, status: partStatusForSnapshot(status), title: '推理过程' }] })
    }
    else if (part.type === 'structured-output' && detail === 'summary') {
      segments.push({ id, kind: 'data', content: structuredOutputSummary(part), steps: [] })
    }
    else if (part.type === 'activity' && detail === 'summary') {
      segments.push({ id, kind: 'data', content: activitySummary(part), steps: [] })
    }
    else if (part.type === 'subagent') {
      // A nested transcript can contain private tool arguments even after its interrupt is gone.
      const content = `子 Agent：${part.subagent.name} · ${subagentLabels[part.subagent.status]}`
      segments.push({ id, kind: 'data', content, steps: [] })
    }
    else {
      const content = detail === 'full' ? toolSummary(part) ?? part.type : part.type
      segments.push({ id, kind: 'data', content, steps: [] })
    }
  }
  return {
    id: message.id,
    role: message.role === 'user' || message.role === 'system' ? message.role : 'assistant',
    label: '',
    timestamp: '',
    segments,
    final: status !== 'streaming',
    status,
  }
}

export function agentConversationProjection(entries: readonly AgentConversationEntry[], context?: readonly UIMessage[], detail: AgentTranscriptDetail = 'full'): AgentRenderedMessage[] {
  const sdkMessages = context ?? entries.filter((entry): entry is UIMessage => 'parts' in entry)
  const selected = new Map(selectChatUI({ messages: sdkMessages }).messages.map(message => [message.message.id, message]))
  return entries.map((entry) => {
    if ('parts' in entry) {
      const message = selected.get(entry.id) ?? selectChatUI({ messages: [entry] }).messages[0]!
      return renderMessage(message, 'completed', detail)
    }
    return {
      id: entry.id,
      role: entry.role,
      label: entry.label ?? '',
      timestamp: entry.timestamp ?? '',
      segments: [{ id: `${entry.id}:text`, kind: 'text' as const, content: entry.content, steps: [] }],
      final: true,
      status: 'completed' as const,
    }
  })
}

function isApproval(item: ChatUIInterrupt): item is ApprovalInterrupt {
  return item.kind === 'tool-approval' || item.kind === 'server-tool-approval'
}

function interruptKey(item: ChatUIInterrupt) {
  const key: (string | number)[] = [item.id, item.threadId, item.interruptedRunId, item.generation, item.kind]
  if (isApproval(item)) { key.push(item.toolCallId, item.toolName) }
  return key
}

export function agentInterruptTransactionKey(snapshot: ChatClientSnapshot): string {
  return JSON.stringify([
    snapshot.interruptState.interrupts.map(interruptKey),
    snapshot.interruptState.interruptErrors.map(({ threadId, interruptedRunId, generation }) => [threadId, interruptedRunId, generation]),
  ])
}

function approvalDeadline(item: ApprovalInterrupt): number | undefined {
  const descriptor = item.expiresAt
  const binding = item.binding.expiresAt
  if (descriptor === undefined && binding === undefined) { return undefined }
  return Math.min(descriptor === undefined ? Infinity : Date.parse(descriptor), binding === undefined ? Infinity : Date.parse(binding))
}

function terminalError({ code }: { code: string }) {
  return code === 'stale' || code === 'expired' || code === 'conflict'
}

// The SDK retries a batch, not an individual error. One terminal item invalidates that batch.
export function agentCanRetryInterrupts({ interruptState }: ChatClientSnapshot, now = Date.now()): boolean {
  const { resuming, interruptErrors } = interruptState
  if (resuming || interruptErrors.some(terminalError)) { return false }
  let retryable = interruptErrors.some(error => error.retryable)
  const interrupts: readonly ChatUIInterrupt[] = interruptState.interrupts
  for (const item of interrupts) {
    if (item.errors.some(terminalError)) { return false }
    if (isApproval(item)) {
      const deadline = approvalDeadline(item)
      if (deadline !== undefined && !(deadline > now)) { return false }
    }
    retryable ||= item.errors.some(error => error.retryable)
  }
  return retryable
}

export function agentApprovalChoiceAllowed(choices: readonly AgentChoice[], value: string): boolean {
  if (!choices.length) { return value === '' }
  return value !== '' && choices.some(choice => choice.value === value && !choice.disabled)
}

function approvalBlockedReason(snapshot: ChatClientSnapshot, item: ApprovalInterrupt, deadline: number | undefined, now: number): string | undefined {
  const { interruptErrors, resuming } = snapshot.interruptState
  if (deadline !== undefined && !Number.isFinite(deadline)) { return '审批期限无效' }
  if ((deadline !== undefined && deadline <= now) || item.errors.some(error => error.code === 'expired')
    || interruptErrors.some(error => error.code === 'expired')) { return '审批已过期' }
  if (item.errors.some(terminalError) || interruptErrors.some(terminalError)) { return '审批已失效' }
  if (item.status === 'submitting') { return '正在提交审批' }
  if (resuming) { return '正在恢复执行' }
  if (item.status === 'validating') { return '正在校验审批' }
  if (item.status === 'staged') { return '已选择，等待提交' }
  if (!item.canResolve || snapshot.error || snapshot.status === 'error') { return '审批不可用' }
  if (item.status === 'pending' && !item.errors.length) { return undefined }
  if (item.status === 'error' && item.errors.length > 0
    && item.errors.every(error => error.code === 'invalid-payload' || error.code === 'invalid-edited-args')) { return undefined }
  return '审批不可用'
}

export function agentCanResolveApproval(snapshot: ChatClientSnapshot, displayed: AgentInterruptIdentity, now = Date.now()): boolean {
  const interrupts: readonly ChatUIInterrupt[] = snapshot.interruptState.interrupts
  const current = interrupts.find(item => item.id === displayed.id && item.threadId === displayed.threadId
    && item.interruptedRunId === displayed.interruptedRunId && item.generation === displayed.generation)
  return !!current && isApproval(current) && current.kind === displayed.kind && current.toolCallId === displayed.toolCallId
    && current.toolName === displayed.toolName && !approvalBlockedReason(snapshot, current, approvalDeadline(current), now)
}

function approvalPreview(metadata: Readonly<Record<string, unknown>> | undefined): AgentApprovalPreview | undefined {
  const input = metadata?.varoApprovalPreview
  if (!input || typeof input !== 'object' || Array.isArray(input)) { return undefined }
  const fields = input as Readonly<Record<string, unknown>>
  let preview: AgentApprovalPreview | undefined
  for (const [key] of approvalPreviewFields) {
    const value = fields[key]
    if (typeof value !== 'string') { continue }
    const text = value.trim()
    if (!text) { continue }
    preview ??= {}
    preview[key] = text
  }
  return preview
}

export function agentApprovalPreviewRows(preview: AgentApprovalPreview | undefined): string[] {
  const rows: string[] = []
  if (preview) {
    for (const [key, label] of approvalPreviewFields) {
      const value = preview[key]
      const text = typeof value === 'string' ? value.trim() : ''
      if (text) { rows.push(`${label}：${text}`) }
    }
  }
  return rows
}

/** Read-only view of SDK state, including errors owned by the interrupt transaction. */
export function agentSnapshotProjection(snapshot: ChatClientSnapshot, detail: AgentTranscriptDetail = 'full', now = Date.now()): AgentSnapshotProjection {
  const message = agentCurrentMessage(snapshot)
  const status = agentSnapshotStatus(snapshot)
  const interrupts: readonly ChatUIInterrupt[] = snapshot.interruptState.interrupts
  const hasInterrupt = hasInterrupts(snapshot)
  const messages: readonly UIMessage[] = snapshot.messages
  const selection = selectChatUI({ messages, interrupts })
  const selected = message ? selection.messages.find(item => item.message.id === message.id) : undefined
  const { resuming } = snapshot.interruptState
  const interruptErrors = [
    ...snapshot.interruptState.interruptErrors.map(error => error.message),
    ...interrupts.flatMap(item => item.errors.map(error => error.message)),
  ]
  if (hasInterrupt && snapshot.error) { interruptErrors.unshift(snapshot.error.message) }
  const approvals: AgentApprovalDisplay[] = []
  let nextApprovalExpiry: number | undefined
  let serverApprovals: Set<string> | undefined
  for (const item of interrupts) {
    if (!isApproval(item)) { continue }
    if (detail === 'full' && item.kind === 'server-tool-approval') {
      serverApprovals ??= new Set()
      serverApprovals.add(item.toolCallId)
    }
    const preview = approvalPreview(item.metadata)
    const deadline = approvalDeadline(item)
    const blocked = approvalBlockedReason(snapshot, item, deadline, now)
    if (deadline !== undefined && deadline > now && (nextApprovalExpiry === undefined || deadline < nextApprovalExpiry)) {
      nextApprovalExpiry = deadline
    }
    approvals.push({
      key: JSON.stringify(interruptKey(item)),
      id: item.id,
      kind: item.kind,
      toolName: item.toolName,
      toolCallId: item.toolCallId,
      threadId: item.threadId,
      interruptedRunId: item.interruptedRunId,
      generation: item.generation,
      title: `确认工具：${item.toolName}`,
      description: item.message ?? item.reason,
      ...(preview ? { preview } : {}),
      statusText: blocked ?? '需要你的确认',
      errors: item.errors.map(error => error.message),
      canResolve: !blocked,
    })
  }
  const messageStatus = resuming ? 'idle' : hasInterrupt ? 'waiting' : status
  const renderedMessage = selected ? renderMessage(selected, messageStatus, detail, serverApprovals) : undefined
  return {
    approvals,
    nextApprovalExpiry,
    interruptNotice: resuming && !approvals.length ? '正在恢复执行' : !message && !approvals.length ? agentStreamNotice(status) : '',
    interruptErrors: [...new Set(interruptErrors)],
    canRetryInterrupts: interruptErrors.length > 0 && agentCanRetryInterrupts(snapshot, now),
    canCancelInterrupts: !snapshot.interruptState.resuming && (interrupts.some(item => item.kind !== 'unbound') || snapshot.interruptState.interruptErrors.length > 0),
    transactionKey: agentInterruptTransactionKey(snapshot),
    error: hasInterrupt ? undefined : snapshot.error?.message,
    message,
    renderedMessage,
    messageFinal: status !== 'streaming',
    messageText: agentMessageText(message),
    reasoning: renderedMessage?.segments.flatMap(segment => segment.steps) ?? [],
    status,
    tools: renderedMessage?.segments.flatMap(segment => segment.tool ? [segment.tool] : []) ?? [],
  }
}
