import type { OnboardingIntent, OnboardingStep } from '../../components/blocks/onboarding-flow-actions'
import type { StepFormIntent, StepFormStep, StepFormValues } from '../../components/blocks/step-form-actions'
import { VNavbar } from '@varo-ui/react'
import { View } from '@weapp-vite/react'
import { useState } from 'react'
import { OnboardingFlow } from '../../components/blocks/onboarding-flow'
import { canNavigateOnboarding } from '../../components/blocks/onboarding-flow-actions'
import { StepForm } from '../../components/blocks/step-form'
import { canChangeStepField, canNavigateStepForm } from '../../components/blocks/step-form-actions'

export const travelModes = ['高铁', '飞机', '自驾'] as const
export const maxTripDays = 30

const steps: StepFormStep[] = [
  {
    id: 'travel',
    title: '出行信息',
    fields: [
      { kind: 'text', id: 'destination', label: '目的地', placeholder: '例如：杭州' },
      { kind: 'text', id: 'days', label: '出行天数', placeholder: `1 至 ${maxTripDays} 天` },
    ],
  },
  {
    id: 'options',
    title: '清单选项',
    fields: [
      { kind: 'choice', id: 'mode', label: '出行方式', options: travelModes.map(value => ({ label: value, value })) },
      { kind: 'boolean', id: 'pendingOnly', label: '只看未备齐', description: '仅影响本页显示，不会清除已勾选物品。' },
    ],
  },
  { id: 'review', title: '核对设置', fields: [] },
]

const instructions: OnboardingStep[] = [
  { id: 'edit', title: '分步填写', description: `填写目的地和 1 至 ${maxTripDays} 天的行程，再选择出行方式。上一步可以修改已填内容。`, canContinue: true },
  { id: 'filter', title: '筛选物品', description: '打开「只看未备齐」后，清单会隐藏已勾选的物品。关闭开关即可重新查看。', canContinue: true },
  { id: 'save', title: '应用与保存', description: '核对后应用到当前清单。要保留行程，请再点「保存清单」。直接返回会放弃本次修改。', canContinue: true },
]

interface TripBasics { destination: string, days: number, mode: string }
interface QuickSetupProps {
  initial: TripBasics
  pendingOnly: boolean
  onApply: (next: TripBasics, pendingOnly: boolean) => void
  onBack: () => void
}

export function QuickSetup({ initial, pendingOnly, onApply, onBack }: QuickSetupProps) {
  const [values, setValues] = useState<StepFormValues>(() => ({
    destination: initial.destination,
    days: String(initial.days),
    mode: initial.mode,
    pendingOnly,
  }))
  const [position, setPosition] = useState(0)
  const [guide, setGuide] = useState<number>()
  const [attempted, setAttempted] = useState(false)

  if (guide !== undefined) {
    function explain(intent: OnboardingIntent) {
      if (intent.position !== guide || !canNavigateOnboarding(instructions, intent.position, intent.action)) { return }
      if (intent.action === 'next') { setGuide(intent.position + 1) }
      else if (intent.action === 'back') { setGuide(intent.position - 1) }
      else { setGuide(undefined) }
    }
    return (
      <View className="trip-quick">
        <OnboardingFlow
          title="使用说明"
          steps={instructions}
          position={guide}
          closeText="关闭说明"
          finishText="返回设置"
          onIntent={explain}
        />
      </View>
    )
  }

  const destination = String(values.destination).trim()
  const dayText = String(values.days).trim()
  const days = Number(dayText)
  const mode = String(values.mode)
  const errors: Record<string, string> = {}
  if (!destination) { errors.destination = '请输入目的地' }
  if (!/^[1-9]\d*$/.test(dayText) || days > maxTripDays) { errors.days = `请输入 1 至 ${maxTripDays} 的整数` }
  const review = position === steps.length - 1
  const description = review
    ? `${destination} · ${days} 天 · ${mode}\n${values.pendingOnly ? '只看未备齐' : '同时显示已备齐物品'}\n应用不自动保存，原有勾选不变。`
    : undefined

  function decide(intent: StepFormIntent) {
    const step = steps[position]
    if (intent.stepId !== step.id) { return }
    if (intent.action === 'change') {
      const field = step.fields.find(item => item.id === intent.fieldId)
      if (field && canChangeStepField(field, intent.value, values, step.disabled)) {
        setValues(current => ({ ...current, [intent.fieldId]: intent.value }))
      }
      return
    }
    if (intent.position !== position || !canNavigateStepForm(steps, position, intent.action)) { return }
    if (intent.action === 'previous') { setPosition(position - 1); return }
    if (errors.destination || errors.days) { setAttempted(true); return }
    if (intent.action === 'next') { setPosition(position + 1); return }
    onApply({ destination, days, mode }, values.pendingOnly === true)
  }

  return (
    <>
      <VNavbar title="快速设置" leftArrow leftText="返回" rightText="使用说明" onClickLeft={onBack} onClickRight={() => setGuide(0)} />
      <View className="trip-quick">
        <StepForm
          title=""
          steps={review ? steps.map((step, index) => index === position ? { ...step, description } : step) : steps}
          position={position}
          values={values}
          errors={attempted ? errors : undefined}
          onIntent={decide}
          submitText="应用到清单"
        />
      </View>
    </>
  )
}
