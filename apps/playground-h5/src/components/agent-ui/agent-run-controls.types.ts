import type { ChatClientSnapshot } from '@tanstack/ai-client'

export interface AgentQueueItem {
  id: string
  text: string
  disabled?: boolean
}

export interface AgentRunControlsProps {
  running?: boolean
  retryable?: boolean
  canQueue?: boolean
  canInterrupt?: boolean
  disabled?: boolean
}

/** Keep the queue ID, not the optional message ID. Never expose media sources or metadata. */
export function agentQueueItems(queue: ChatClientSnapshot['queue']): AgentQueueItem[] {
  return queue.map(({ id, content }) => {
    const body = typeof content === 'string' ? content : content.content
    let text = ''
    if (typeof body === 'string') {
      text = body
    }
    else {
      for (const part of body) {
        if (part.type !== 'text') { continue }
        if (text) { text += '\n' }
        text += part.content
      }
    }
    return { id, text: text.trim() || '无文本消息' }
  })
}

export function agentQueueRows(items: readonly AgentQueueItem[], disabled: boolean) {
  return items.map((item, index) => ({
    id: item.id,
    text: item.text,
    disabled: disabled || Boolean(item.disabled),
    cancelLabel: `取消排队：第 ${index + 1} 条消息`,
  }))
}
