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
const nextLabel = computed(() => (props.currentIndex + 1 >= props.total ? '生成报告' : '下一题'))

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
  <VCard class="grid min-w-0 gap-4 text-sm text-[var(--varo-ui-text)]" aria-label="交互测评问卷">
    <div class="grid gap-2.5">
      <div class="flex items-center justify-between gap-2">
        <VTag tone="primary" size="sm" round>
          {{ dimensionLabel }}
        </VTag>
        <span class="font-mono text-xs tabular-nums text-[var(--varo-ui-text-muted)]">{{ stepText }}</span>
      </div>
      <VProgress :percentage="progress" :show-text="false" />
      <h2 class="m-0 text-base font-semibold leading-6">
        {{ stem }}
      </h2>
    </div>

    <div class="grid gap-2" role="radiogroup">
      <VCard
        v-for="opt in options"
        :key="opt.id"
        :variant="opt.id === selectedOptionId ? 'muted' : 'outline'"
        interactive
        class="flex items-center gap-3"
        @click="selectOption(opt.id)"
      >
        <VTag :tone="opt.id === selectedOptionId ? 'primary' : 'default'" size="sm">
          {{ opt.keyLabel }}
        </VTag>
        <span class="leading-5">{{ opt.label }}</span>
      </VCard>
    </div>

    <div class="flex gap-2">
      <VButton variant="outline" :disabled="!canPrev" @click="navigate('prev')">
        上一题
      </VButton>
      <VButton class="flex-1" :disabled="!canNext" @click="navigate('next')">
        {{ nextLabel }}
      </VButton>
    </div>
  </VCard>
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
