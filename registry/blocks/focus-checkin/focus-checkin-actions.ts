export interface FocusBuddy {
  id: string
  name: string
  statusLabel: string
  checkedIn: boolean
}

export interface FocusCheckinIntent {
  action: 'toggle' | 'reset' | 'checkin'
}

export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function calculateFocusProgress(remainingSeconds: number, totalSeconds: number): number {
  if (totalSeconds <= 0) { return 0 }
  const elapsed = Math.min(totalSeconds, Math.max(0, totalSeconds - Math.max(0, remainingSeconds)))
  return Math.round((elapsed / totalSeconds) * 100)
}

export function countCheckedInBuddies(buddies: readonly FocusBuddy[]): number {
  return buddies.filter(buddy => buddy.checkedIn).length
}

export function canTriggerFocusAction(action: FocusCheckinIntent['action'], remainingSeconds: number, totalSeconds: number, blocked: boolean): boolean {
  if (blocked) { return false }
  if (action === 'reset') { return remainingSeconds !== totalSeconds }
  if (action === 'toggle') { return remainingSeconds > 0 }
  return true
}
