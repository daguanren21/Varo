export interface AgentContextSegment {
  id: string
  label: string
  tokens: number
}

// Never present a partial sum as the usage of the whole context.
export function contextTokens(segments: readonly AgentContextSegment[]): number | null {
  if (!Array.isArray(segments)) { return null }
  const ids = new Set<string>()
  let total = 0
  for (const item of segments) {
    if (!item || typeof item.id !== 'string' || !item.id.trim() || ids.has(item.id)
      || typeof item.label !== 'string' || !item.label.trim()
      || !Number.isSafeInteger(item.tokens) || item.tokens < 0) { return null }
    ids.add(item.id)
    total += item.tokens
    if (!Number.isSafeInteger(total)) { return null }
  }
  return total
}

function percentage(ratio: number) {
  const rounded = Math.round(ratio * 1000) / 10
  if (rounded === 0 && ratio > 0) { return '<0.1%' }
  if (rounded === 100 && ratio !== 1) { return ratio < 1 ? '>99.9%' : '>100%' }
  return rounded > 999 ? '>999%' : `${rounded}%`
}

export function contextBudget(total: number | null, limit?: number, warnAt?: number, dangerAt?: number) {
  const warn = warnAt ?? 0.8
  const danger = dangerAt ?? 0.95
  const cap = limit != null && Number.isSafeInteger(limit) && limit >= 0 ? limit : null
  const ratio = total != null && cap != null && cap > 0 ? total / cap : null
  const balance = total != null && cap != null ? cap - total : null
  let invalid = ''
  if (total == null) { invalid = '上下文分项或总用量无效' }
  else if (limit != null && cap == null) { invalid = '上下文上限无效' }
  else if (!Number.isFinite(warn) || !Number.isFinite(danger) || warn < 0 || warn >= danger || danger > 1) {
    invalid = '上下文提醒阈值无效'
  }

  let level = 'normal'
  let notice = ''
  if (invalid) { level = 'invalid' }
  else if (balance == null) { level = 'unknown'; notice = '上限未知' }
  else if (balance <= 0) { level = 'danger'; notice = balance < 0 ? '已超上限' : '已达上限' }
  else if (ratio != null && ratio >= danger) { level = 'danger'; notice = '即将用尽' }
  else if (ratio != null && ratio >= warn) { level = 'warning'; notice = '接近上限' }

  const value = ratio != null ? percentage(ratio) : total == null ? '用量无效' : cap === 0 ? '上限为 0' : `${total} tokens`
  const tone = level === 'invalid' || level === 'danger' ? 'danger' : level === 'warning' ? 'warning' : 'primary'
  return {
    level,
    notice,
    invalid,
    value,
    label: `上下文用量 ${value}`,
    accent: `color:var(--varo-ui-${tone}-text)`,
    fill: ratio == null ? '' : `width:${Math.min(1, ratio) * 100}%`,
    usage: total == null ? '' : `已用 ${total}${cap == null ? '' : ` / ${cap}`} tokens`,
    remaining: balance == null ? '' : balance < 0 ? `超出 ${-balance} tokens` : `剩余 ${balance} tokens`,
    hasContent: !invalid && total != null && total > 0,
  }
}
