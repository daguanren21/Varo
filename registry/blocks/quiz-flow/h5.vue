<script setup lang="ts">
import type { QuizFlowIntent, QuizOption } from './quiz-flow-actions'
import { computed } from 'vue'
import { VButton } from '../ui/button'
import { VCard } from '../ui/card'
import { VProgress } from '../ui/progress'
import { VTag } from '../ui/tag'
import { calculateQuizProgress, canNavigateQuiz } from './quiz-flow-actions'

const props = withDefaults(defineProps<{
  dimensionLabel?: string
  currentIndex?: number
  total?: number
  stem?: string
  options?: QuizOption[]
  selectedOptionId?: string
  disabled?: boolean
}>(), {
  dimensionLabel: '决策偏好',
  currentIndex: 0,
  total: 1,
  stem: '',
  options: () => [],
  selectedOptionId: '',
  disabled: false,
})

const emit = defineEmits<{ intent: [intent: QuizFlowIntent] }>()

const progress = computed(() => calculateQuizProgress(props.currentIndex, props.total))
const stepText = computed(() => `${props.currentIndex + 1} / ${props.total}`)
const canPrev = computed(() => canNavigateQuiz(props.currentIndex, props.total, Boolean(props.selectedOptionId), 'prev', props.disabled))
const canNext = computed(() => canNavigateQuiz(props.currentIndex, props.total, Boolean(props.selectedOptionId), 'next', props.disabled))
const nextLabel = computed(() => (props.currentIndex + 1 >= props.total ? '生成报告' : `下一题 (${props.currentIndex + 2} / ${props.total})`))

function selectOption(optionId: string) {
  if (!props.disabled) { emit('intent', { action: 'select', optionId }) }
}
function navigate(action: 'prev' | 'next') {
  if (canNavigateQuiz(props.currentIndex, props.total, Boolean(props.selectedOptionId), action, props.disabled)) {
    emit('intent', { action })
  }
}
</script>

<template>
  <section class="grid min-w-0 gap-3 pb-24 text-sm text-[var(--varo-ui-text)] antialiased" aria-label="交互测评问卷">
    <VCard class="grid gap-3">
      <div class="flex items-center justify-between gap-2">
        <VTag tone="primary" size="sm" round>
          {{ dimensionLabel }}
        </VTag>
        <span class="text-xs tabular-nums text-[var(--varo-ui-text-muted)]">{{ stepText }}</span>
      </div>
      <VProgress :percentage="progress" :show-text="false" />
      <h2 class="m-0 text-base font-semibold leading-6">
        {{ stem }}
      </h2>
      <p class="m-0 text-xs text-[var(--varo-ui-text-muted)]">
        按第一直觉选择，AI 将结合前 {{ currentIndex }} 题生成动态报告。
      </p>
    </VCard>

    <div class="grid gap-2" role="radiogroup">
      <VCard
        v-for="opt in options"
        :key="opt.id"
        :variant="opt.id === selectedOptionId ? 'selected' : 'default'"
        interactive
        @click="selectOption(opt.id)"
      >
        <div class="flex items-center gap-3">
          <VTag :tone="opt.id === selectedOptionId ? 'primary' : 'default'" :variant="opt.id === selectedOptionId ? 'solid' : 'soft'" size="sm">
            {{ opt.keyLabel }}
          </VTag>
          <span class="flex-1 leading-5">{{ opt.label }}</span>
        </div>
      </VCard>
    </div>

    <div class="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3">
      <VButton color="var(--varo-ui-primary-soft)" foreground-color="var(--varo-ui-primary-text)" class="flex-1" :disabled="!canPrev" @click="navigate('prev')">
        上一题
      </VButton>
      <VButton class="flex-[1.5]" :disabled="!canNext" @click="navigate('next')">
        {{ nextLabel }}
      </VButton>
    </div>
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-card.css';
@import '../../styles/varo-progress.css';
@import '../../styles/varo-icon.css';
@import '../../styles/varo-tag.css';
</style>
