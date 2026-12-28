import type { AgentAwaySummaryData } from '../agent-ui/agent-away-summary.types'
import type { AgentInboxTask } from './agent-inbox.types'
import { inboxCategory } from './agent-inbox.types'

export interface AgentCenterTask extends AgentInboxTask {
  updatedAt: number
}

export function summarizeAgentTasks(tasks: readonly AgentCenterTask[], since?: number): AgentAwaySummaryData | null {
  if (since == null || !Number.isSafeInteger(since)) { return null }
  const summary = { watermark: since, pending: 0, failed: 0, running: 0, completed: 0 }
  for (const { status, updatedAt } of tasks) {
    if (updatedAt <= since || !Number.isSafeInteger(updatedAt)) { continue }
    const category = inboxCategory(status)
    if (category === null) { continue }
    summary[category]++
    summary.watermark = Math.max(summary.watermark, updatedAt)
  }
  return summary.watermark === since ? null : summary
}
