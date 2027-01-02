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
    <View className="varo-quiz-flow grid gap-3 pb-24 text-sm text-[var(--varo-ui-text)] antialiased">
      <VCard>
        <View className="grid gap-3">
          <View className="flex items-center justify-between gap-2">
            <VTag tone="primary" size="sm" round>{dimensionLabel}</VTag>
            <Text className="text-xs tabular-nums text-[var(--varo-ui-text-muted)]">
              {`${currentIndex + 1} / ${total}`}
            </Text>
          </View>
          <VProgress percentage={progress} showText={false} />
          <Text className="block text-base font-semibold leading-6">{stem}</Text>
          <Text className="block text-xs text-[var(--varo-ui-text-muted)]">{`按第一直觉选择，AI 将结合前 ${currentIndex} 题生成动态报告。`}</Text>
        </View>
      </VCard>

      <View className="grid gap-2">
        {options.map((opt) => {
          const selected = opt.id === selectedOptionId
          return (
            <VCard
              key={opt.id}
              variant={selected ? 'selected' : 'default'}
              interactive
              onClick={() => selectOption(opt.id)}
            >
              <View className="flex items-center gap-3">
                <VTag tone={selected ? 'primary' : 'default'} variant={selected ? 'solid' : 'soft'} size="sm">{opt.keyLabel}</VTag>
                <Text className="flex-1 leading-5">{opt.label}</Text>
              </View>
            </VCard>
          )
        })}
      </View>

      <View className="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] px-4 pt-3" style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}>
        <View className="flex-1">
          <VButton
            color="var(--varo-ui-primary-soft)"
            foregroundColor="var(--varo-ui-primary-text)"
            block
            disabled={!canNavigateQuiz(currentIndex, total, hasAnswer, 'prev', disabled)}
            onClick={() => navigate('prev')}
          >
            上一题
          </VButton>
        </View>
        <View className="flex-[1.5]">
          <VButton
            block
            disabled={!canNavigateQuiz(currentIndex, total, hasAnswer, 'next', disabled)}
            onClick={() => navigate('next')}
          >
            {currentIndex + 1 >= total ? '生成报告' : `下一题 (${currentIndex + 2} / ${total})`}
          </VButton>
        </View>
      </View>
    </View>
  )
}
