// Generated from registry/blocks/step-form/react.tsx; edit the Registry source.
import type { StepFormField, StepFormIntent, StepFormStep, StepFormValues } from './step-form-actions'
import { Text } from '@weapp-vite/react'
import { Fragment } from 'react'
import { VInput } from '@varo-ui/react'
import { VSelector } from '@varo-ui/react'
import { VSwitch } from '@varo-ui/react'
import { VWizard } from '@varo-ui/react'
import { canChangeStepField, canNavigateStepForm } from './step-form-actions'

export interface StepFormProps {
  steps: StepFormStep[]
  position: number
  values: StepFormValues
  errors?: Record<string, string>
  error?: string
  title?: string
  busy?: boolean
  disabled?: boolean
  submitText?: string
  onIntent?: (intent: StepFormIntent) => void
}

const hasOwn = Object.prototype.hasOwnProperty
const note = { fontSize: '13px', lineHeight: 1.5, whiteSpace: 'pre-wrap', color: 'var(--varo-ui-text-regular)' }
const warning = { ...note, color: 'var(--varo-ui-danger-text)' }

// Navigation submits all steps, including earlier choices no longer on screen.
function actionRevision(steps: StepFormStep[], values: StepFormValues) {
  const ids = new Set<string>()
  const signature: (string | number | boolean | undefined)[] = [steps.length]
  for (const step of steps) {
    signature.push(step.id, step.title, step.description, step.disabled, step.fields.length)
    for (const field of step.fields) {
      if (!field.id.trim() || ids.has(field.id)) { throw new TypeError('StepForm requires globally unique, non-empty field IDs') }
      if (!field.label.trim()) { throw new TypeError('StepForm requires non-empty field labels') }
      ids.add(field.id)
      signature.push(field.id, field.kind, field.label, field.description, field.disabled)
      if (field.kind === 'text') { signature.push(field.placeholder, field.maxLength) }
      if (field.kind === 'choice') {
        signature.push(field.options.length)
        for (const option of field.options) { signature.push(option.value, option.label, option.disabled) }
      }
    }
  }
  for (const key of Object.keys(values)) { signature.push(key, values[key]) }
  return JSON.stringify(signature)
}

export function StepForm({
  steps = [],
  position = -1,
  values = {},
  errors,
  error,
  title = '分步填写',
  busy,
  disabled,
  submitText = '提交',
  onIntent,
}: StepFormProps) {
  const step = Number.isInteger(position) ? steps[position] : undefined
  const blocked = Boolean(busy || disabled || !onIntent)
  const locked = blocked || !!step?.disabled
  const revision = actionRevision(steps, values)

  function navigate(action: 'previous' | 'next' | 'submit') {
    if (!step || !canNavigateStepForm(steps, position, action, blocked)) { return }
    if (revision !== actionRevision(steps, values)) { return }
    onIntent?.({ action, stepId: step.id, position, values: { ...values } })
  }

  function renderField(stepId: string, field: StepFormField) {
    const { id, label, kind, description } = field
    const value = values[id]
    const message = errors && hasOwn.call(errors, id) ? errors[id] : undefined
    const inactive = locked || !!field.disabled
    function change(next: string | boolean) {
      const active = steps[position]
      if (inactive || !active || active.id !== stepId || active.disabled) { return }
      const current = active.fields.find(item => item.id === id)
      if (current !== field || current.kind !== kind || current.label !== label || !canChangeStepField(current, next, values)) { return }
      onIntent?.({ action: 'change', stepId, fieldId: id, value: next })
    }
    // Editing text must keep the host input and keyboard alive. Discrete controls retire old taps on acceptance.
    const key = JSON.stringify([id, kind, label, inactive, kind === 'text' ? field.maxLength : value])
    return (
      <Fragment key={key}>
        {kind === 'text' && (
          <VInput
            label={label}
            value={typeof value === 'string' ? value : ''}
            placeholder={field.placeholder}
            maxLength={field.maxLength}
            disabled={inactive}
            errorMessage={message}
            onChange={change}
          />
        )}
        {kind === 'boolean' && <VSwitch label={label} checked={value === true} disabled={inactive} onChange={change} />}
        {kind === 'choice' && (
          <>
            <Text className="varo-step-form__label" style={{ fontWeight: 600 }}>{label}</Text>
            <VSelector<string>
              columns={field.options.length === 3 ? 3 : 2}
              options={field.options}
              value={typeof value === 'string' ? value : undefined}
              disabled={inactive}
              onChange={change}
            />
          </>
        )}
        {description && <Text style={note}>{description}</Text>}
        {kind !== 'text' && message && <Text className="varo-step-form__error" style={warning}>{message}</Text>}
      </Fragment>
    )
  }

  return (
    <VWizard
      className="varo-step-form"
      steps={steps}
      current={position}
      title={title}
      error={error}
      busy={busy}
      disabled={disabled || !onIntent}
      nextDisabled={step?.disabled}
      finishText={submitText}
      actionKey={revision}
      onChange={next => navigate(next < position ? 'previous' : 'next')}
      onFinish={() => navigate('submit')}
    >
      {step && step.fields.map(field => renderField(step.id, field))}
    </VWizard>
  )
}
