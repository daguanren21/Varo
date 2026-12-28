import type { AgentAssistantContext } from './agent-assistant-sheet.types'

export interface AgentSideQuestionMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
}

export interface AgentSideQuestionProps {
  mainTaskStatus: 'running' | 'completed' | 'failed'
  mainTaskLabel?: string
  messages: readonly AgentSideQuestionMessage[]
  draft: string
  open: boolean
  quote?: AgentAssistantContext | null
  busy?: boolean
  disabled?: boolean
}

export type AgentSideQuestionIntent
  = | { type: 'open' | 'close' | 'stop' | 'reset' }
    | { type: 'submit', prompt: string, quote?: AgentAssistantContext }
    | { type: 'remove-quote', id: string }

export type SideQuestionAction = { revision: number } & (
  | { type: 'stop' | 'reset' | 'remove-quote' }
  | { type: 'draft' | 'submit', value: string }
)

export function sideQuestionStatus(status: AgentSideQuestionProps['mainTaskStatus']): string {
  const task = status === 'running' ? '主任务运行中' : status === 'completed' ? '主任务已完成' : status === 'failed' ? '主任务失败' : '主任务'
  return `${task} · 独立提问不写入主会话`
}

export function sideQuestionQuote(quote: AgentSideQuestionProps['quote']): AgentAssistantContext | null {
  if (!quote?.id?.trim() || !quote.text?.trim()) { return null }
  // Never pass through extra host fields (e.g. the entire source document).
  return { id: quote.id, label: quote.label, text: quote.text }
}

export function sideQuestionAction(props: AgentSideQuestionProps, revision: number, action: SideQuestionAction): AgentSideQuestionIntent | { type: 'draft', value: string } | undefined {
  if (action.revision !== revision || !props.open || props.disabled) { return }
  if (action.type === 'stop') { return props.busy ? { type: 'stop' } : undefined }
  if (props.busy) { return }
  const draft = props.draft ?? ''
  if (action.type === 'draft') { return action.value !== draft ? { type: 'draft', value: action.value } : undefined }
  const quote = sideQuestionQuote(props.quote)
  if (action.type === 'remove-quote' && quote) { return { type: 'remove-quote', id: quote.id } }
  if (action.type === 'reset' && (props.messages?.length || draft || quote)) { return { type: 'reset' } }
  if (action.type === 'submit' && action.value && action.value === draft.trim()) {
    return quote ? { type: 'submit', prompt: action.value, quote } : { type: 'submit', prompt: action.value }
  }
}
