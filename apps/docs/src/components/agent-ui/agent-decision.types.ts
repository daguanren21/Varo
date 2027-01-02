export interface AgentDecisionOption {
  id: string
  label: string
  description?: string
  disabled?: boolean
  recommended?: boolean
}

export type AgentDecisionAnswer
  = | { kind: 'option', optionId: string }
    | { kind: 'options', optionIds: readonly string[] }
    | { kind: 'text', text: string }

export interface AgentDecisionIntent {
  decisionId: string
  answer: AgentDecisionAnswer
}

export interface AgentDecision {
  id: string
  title: string
  description?: string
  options: readonly AgentDecisionOption[]
  multiple?: boolean
  allowCustom?: boolean
  status: 'pending' | 'submitting' | 'answered' | 'error'
  error?: string
  answer?: AgentDecisionAnswer
}

export function isDecisionAnswered(decision: AgentDecision) {
  return decision.status === 'answered' || decision.answer != null
}

export function visibleDecisions(input: AgentDecision | readonly AgentDecision[]): readonly AgentDecision[] {
  if (!input) { return [] }
  if ('id' in input) { return [input] }
  const active = input.findIndex(question => !isDecisionAnswered(question))
  return active < 0 || active === input.length - 1 ? input : input.slice(0, active + 1)
}

function available(decision: AgentDecision, id: string) {
  return decision.options.some(option => option.id === id && !option.disabled)
}

export function decisionSubmission(decision: AgentDecision, draft?: AgentDecisionAnswer): AgentDecisionAnswer | undefined {
  if (!draft || isDecisionAnswered(decision) || decision.status === 'submitting') { return }
  if (draft.kind === 'text') {
    const text = draft.text.trim()
    return decision.allowCustom && text ? { kind: 'text', text } : undefined
  }
  if (draft.kind === 'option') {
    return !decision.multiple && available(decision, draft.optionId) ? draft : undefined
  }
  const ids = draft.optionIds
  if (!decision.multiple || !ids.length) { return }
  const pending = new Set(ids)
  if (pending.size !== ids.length) { return }
  for (const option of decision.options) {
    if (!option.disabled && pending.delete(option.id) && !pending.size) { return draft }
  }
}

export function toggleDecisionOption(decision: AgentDecision, draft: AgentDecisionAnswer | undefined, id: string): AgentDecisionAnswer | undefined {
  if (!available(decision, id)) { return draft }
  if (!decision.multiple) {
    return draft?.kind === 'option' && draft.optionId === id ? draft : { kind: 'option', optionId: id }
  }
  const ids = draft?.kind === 'options' ? draft.optionIds : []
  const next = ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]
  return next.length ? { kind: 'options', optionIds: next } : undefined
}

export function decisionAnswerLabel(decision: AgentDecision) {
  const answer = decision.answer
  if (!answer) { return '' }
  if (answer.kind === 'text') { return answer.text }
  const label = (id: string) => decision.options.find(option => option.id === id)?.label ?? id
  return answer.kind === 'option' ? label(answer.optionId) : answer.optionIds.map(label).join('、')
}

export function decisionChoices(decision: AgentDecision, selection: AgentDecisionAnswer | undefined, locked: boolean) {
  const selectedIds = selection?.kind === 'options' ? new Set(selection.optionIds) : undefined
  return decision.options.map((option) => {
    const selected = !option.disabled && (selectedIds
      ? selectedIds.has(option.id)
      : selection?.kind === 'option' && selection.optionId === option.id)
    const recommendation = option.recommended ? '推荐' : ''
    const availability = option.disabled ? '不可用' : selected ? '已选中' : ''
    return {
      id: option.id,
      label: option.label,
      description: option.description ?? '',
      selected,
      disabled: locked || Boolean(option.disabled),
      statusText: recommendation && availability ? `${recommendation}，${availability}` : recommendation || availability,
      ariaLabel: `${option.label}${recommendation ? '，推荐' : ''}${option.disabled ? '，不可用' : ''}${option.description ? `。${option.description}` : ''}`,
    }
  })
}
