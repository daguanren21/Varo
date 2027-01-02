// Generated from registry/blocks/onboarding-flow/onboarding-flow-actions.ts; edit the Registry source.
export interface OnboardingStep { id: string, title: string, description: string, canContinue: boolean }
export interface OnboardingIntent { action: 'back' | 'next' | 'finish' | 'close', stepId: string, position: number }

export function canNavigateOnboarding(steps: OnboardingStep[], position: number, action: OnboardingIntent['action'], blocked = false): boolean {
  if (action === 'close') { return true }
  const step = steps[position]
  if (blocked || !Number.isInteger(position) || !step) { return false }
  if (action === 'back') { return position > 0 }
  if (step.canContinue !== true) { return false }
  return action === 'next' ? position < steps.length - 1 : position === steps.length - 1
}
