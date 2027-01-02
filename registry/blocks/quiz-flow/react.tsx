import type { QuizFlowIntent, QuizOption } from './quiz-flow-actions'
import { Text, View } from '@weapp-vite/react'
import { VButton } from '../ui/button'
import { VCard } from '../ui/card'
import { VProgress } from '../ui/progress'
import { VTag } from '../ui/tag'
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
    <VCard className="varo-quiz-flow grid gap-4 text-sm text-[var(--varo-ui-text)]">
      <View className="grid gap-2.5">
        <View className="flex items-center justify-between gap-2">
          <VTag tone="primary" size="sm" round>{dimensionLabel}</VTag>
          <Text className="font-mono text-xs tabular-nums text-[var(--varo-ui-text-muted)]">
            {`${currentIndex + 1} / ${total}`}
          </Text>
        </View>
        <VProgress percentage={progress} showText={false} />
        <Text className="block text-base font-semibold leading-6">{stem}</Text>
      </View>

      <View className="grid gap-2">
        {options.map((opt) => {
          const selected = opt.id === selectedOptionId
          return (
            <VCard
              key={opt.id}
              variant={selected ? 'muted' : 'outline'}
              interactive
              className="flex items-center gap-3"
              onClick={() => selectOption(opt.id)}
            >
              <VTag tone={selected ? 'primary' : 'default'} size="sm">{opt.keyLabel}</VTag>
              <Text className="leading-5">{opt.label}</Text>
            </VCard>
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
    </VCard>
  )
}
