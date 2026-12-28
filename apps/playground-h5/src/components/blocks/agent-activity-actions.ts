import type { AgentActivityItem, AgentActivityStatus } from '../agent-ui/advanced-types'

export type AgentActivityAction = 'start' | 'approve' | 'retry' | 'cancel'

/** Application-owned presentation data, not an execution or transport protocol. */
export interface AgentActivityTask extends AgentActivityItem {
  /** Explicit grants. Omitted or empty means no action is eligible. */
  actions?: readonly AgentActivityAction[]
  disabled?: boolean
}

export const agentActivityActions: Readonly<Record<AgentActivityStatus, readonly AgentActivityAction[]>> = {
  queued: ['start', 'cancel'],
  running: ['cancel'],
  waiting: ['approve', 'cancel'],
  failed: ['retry'],
  cancelled: [],
  completed: [],
}

export const agentActivityActionLabels: Readonly<Record<AgentActivityAction, string>> = {
  start: 'Start',
  approve: 'Approve',
  retry: 'Retry',
  cancel: 'Cancel',
}

export function agentActivityRows(items: readonly AgentActivityTask[], disabled: boolean) {
  return items.map(item => ({
    id: item.id,
    title: item.title,
    rowClass: item.status === 'waiting' ? 'border-l-2 border-l-[var(--varo-ui-primary-text)] bg-[var(--varo-agent-primary-soft)]' : '',
    actions: agentActivityActions[item.status].map(action => ({
      action,
      label: agentActivityActionLabels[action],
      ariaLabel: `${agentActivityActionLabels[action]} ${item.title}`,
      variant: action === 'cancel' ? 'ghost' as const : 'outline' as const,
      color: action === 'start' || action === 'approve' ? 'var(--varo-ui-primary-text)' : '',
      disabled: !canRequestAgentActivityAction(item, action, disabled),
    })),
  }))
}

/** Evaluate the current prop item again at activation, not the rendered row snapshot. */
export function canRequestAgentActivityAction(
  item: AgentActivityTask,
  action: AgentActivityAction,
  disabled = false,
): boolean {
  return !disabled && !item.disabled
    && agentActivityActions[item.status].includes(action)
    && item.actions?.includes(action) === true
}
