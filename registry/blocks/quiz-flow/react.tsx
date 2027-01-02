import type { QuizFlowIntent, QuizOption } from './quiz-flow-actions'
import { Text, View } from '@weapp-vite/react'
import { VButton } from '../ui/button'
import { calculateQuizProgress, canNavigateQuiz } from './quiz-flow-actions'

export interface QuizFlowProps {
  dimensionLabel?: string
  currentIndex?: number
  total?: number
  stem?: string
  options?: readonly QuizOption[]
  selectedOptionId?: string
  disabled?: boolean
  onIntent?: (intent: QuizFlowIntent) => void
}

export function QuizFlow({
  dimensionLabel = '决策偏好',
  currentIndex = 0,
  total = 1,
  stem = '',
  options = [],
  selectedOptionId = '',
  disabled = false,
  onIntent,
}: QuizFlowProps) {
  const progress = calculateQuizProgress(currentIndex, total)
  const hasAnswer = Boolean(selectedOptionId)

  function selectOption(optionId: string) {
    if (!disabled) { onIntent?.({ action: 'select', optionId }) }
  }
  function navigate(action: 'prev' | 'next') {
    if (canNavigateQuiz(currentIndex, total, hasAnswer, action, disabled)) {
      onIntent?.({ action })
    }
  }

  return (
    <View className="varo-quiz-flow grid gap-4 rounded-2xl border border-[var(--varo-ui-border)] bg-[var(--varo-ui-surface)] p-4 text-sm text-[var(--varo-ui-text)]">
      <View className="grid gap-2">
        <View className="flex items-center justify-between text-xs">
          <Text className="font-medium text-[var(--varo-ui-primary-text)]">{dimensionLabel}</Text>
          <Text className="font-mono tabular-nums text-[var(--varo-ui-text-muted)]">
            {`${currentIndex + 1} / ${total} · ${progress}%`}
          </Text>
        </View>
        <Text className="block text-base font-semibold leading-6">{stem}</Text>
      </View>

      <View className="grid gap-2">
        {options.map((opt) => {
          const selected = opt.id === selectedOptionId
          return (
            <View
              key={opt.id}
              className={selected
                ? 'flex items-center gap-3 rounded-xl border border-[var(--varo-ui-primary)] bg-[var(--varo-ui-primary-soft)] p-3'
                : 'flex items-center gap-3 rounded-xl border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] p-3'}
              onTap={() => selectOption(opt.id)}
            >
              <Text className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--varo-ui-fill)] text-center font-mono text-xs font-semibold">
                {opt.keyLabel}
              </Text>
              <Text className="leading-5">{opt.label}</Text>
            </View>
          )
        })}
      </View>

      <View className="flex gap-2">
        <VButton
          variant="outline"
          disabled={!canNavigateQuiz(currentIndex, total, hasAnswer, 'prev', disabled)}
          onClick={() => navigate('prev')}
        >
          上一题
        </VButton>
        <VButton
          className="flex-1"
          disabled={!canNavigateQuiz(currentIndex, total, hasAnswer, 'next', disabled)}
          onClick={() => navigate('next')}
        >
          {currentIndex + 1 >= total ? '生成报告' : '下一题'}
        </VButton>
      </View>
    </View>
  )
}
