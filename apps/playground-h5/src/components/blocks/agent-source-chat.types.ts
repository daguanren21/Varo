export type AgentSourceChatResponseState = 'idle' | 'retrieving' | 'answered' | 'empty' | 'out-of-scope' | 'failed'

export const sourceChatResponses = {
  'idle': { label: '等待提问', tone: 'text-[var(--varo-ui-text-regular)]' },
  'retrieving': { label: '正在检索知识来源', tone: 'text-[var(--varo-ui-primary-text)]' },
  'answered': { label: '已提供有来源的回答', tone: 'text-[var(--varo-ui-success-text)]' },
  'empty': { label: '没有找到相关内容', tone: 'text-[var(--varo-ui-warning-text)]' },
  'out-of-scope': { label: '问题超出当前知识范围', tone: 'text-[var(--varo-ui-warning-text)]' },
  'failed': { label: '检索失败，尚未生成回答', tone: 'text-[var(--varo-ui-danger-text)]' },
} satisfies Record<AgentSourceChatResponseState, { label: string, tone: string }>

/** Application-supplied escalation context, never a created ticket or execution result. */
export interface AgentSourceChatTicketIntent {
  question: string
  reason: Extract<AgentSourceChatResponseState, 'empty' | 'out-of-scope' | 'failed'>
  sourceIds: string[]
}
