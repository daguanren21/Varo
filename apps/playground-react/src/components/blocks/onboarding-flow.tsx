// Generated from registry/blocks/onboarding-flow/react.tsx; edit the Registry source.
import type { OnboardingIntent, OnboardingStep } from './onboarding-flow-actions'
import { VWizard } from '@varo-ui/react'
import { canNavigateOnboarding } from './onboarding-flow-actions'

export interface OnboardingFlowProps {
  steps: OnboardingStep[]
  position: number
  title?: string
  finishText?: string
  closeText?: string
  busy?: boolean
  disabled?: boolean
  error?: string
  onIntent?: (intent: OnboardingIntent) => void
}

function actionRevision(steps: OnboardingStep[]) {
  return JSON.stringify(Array.from(steps, step => [step.id, step.title, step.description, step.canContinue]))
}

export function OnboardingFlow({
  steps = [],
  position = -1,
  title = '使用说明',
  finishText,
  closeText,
  busy,
  disabled,
  error,
  onIntent,
}: OnboardingFlowProps) {
  const step = Number.isInteger(position) ? steps[position] : undefined
  const stepId = step?.id ?? ''
  const revision = actionRevision(steps)

  function request(action: OnboardingIntent['action']) {
    if (!canNavigateOnboarding(steps, position, action, busy || disabled)) { return }
    // A caller can edit the steps or revoke a grant before the next render.
    if (revision !== actionRevision(steps)) { return }
    onIntent?.({ action, stepId, position })
  }

  return (
    <VWizard
      className="varo-onboarding-flow"
      title={title}
      steps={steps}
      current={position}
      actionKey={revision}
      busy={busy}
      disabled={disabled}
      error={error}
      nextDisabled={step?.canContinue !== true}
      finishText={finishText}
      closeText={closeText}
      onChange={onIntent && (next => request(next < position ? 'back' : 'next'))}
      onFinish={onIntent && (() => request('finish'))}
      onClose={onIntent && (() => request('close'))}
    />
  )
}
