export interface AgentAwaySummaryData {
  watermark: number
  pending: number
  failed: number
  running: number
  completed: number
}

function validCount(value: number) {
  return Number.isSafeInteger(value) && value >= 0
}

export function awaySummaryActions(summary: AgentAwaySummaryData | null) {
  if (!summary) { return [] }
  const { watermark, pending, failed, running, completed } = summary
  if (!Number.isSafeInteger(watermark) || !validCount(pending) || !validCount(failed) || !validCount(running) || !validCount(completed)) { return [] }
  if (!pending && !failed && !running && !completed) { return [] }
  // A task can change category without changing the maximum timestamp.
  return [{ key: `${watermark}:${pending}:${failed}:${running}:${completed}`, watermark }]
}
