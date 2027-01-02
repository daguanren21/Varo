<script setup lang="ts">
import type { QuizFlowIntent, QuizOption } from './quiz-flow-actions'
import { computed } from 'vue'
import { VButton } from '../ui/button'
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
  <section class="grid min-w-0 gap-4 rounded-2xl border border-[var(--varo-ui-border)] bg-[var(--varo-ui-surface)] p-4 text-sm text-[var(--varo-ui-text)]" aria-label="交互测评问卷">
    <div class="grid gap-2">
      <div class="flex items-center justify-between text-xs">
        <span class="font-medium text-[var(--varo-ui-primary-text)]">{{ dimensionLabel }}</span>
        <span class="font-mono tabular-nums text-[var(--varo-ui-text-muted)]">{{ stepText }} · {{ progress }}%</span>
      </div>
      <h2 class="m-0 text-base font-semibold leading-6">
        {{ stem }}
      </h2>
    </div>

    <div class="grid gap-2" role="radiogroup">
      <button
        v-for="opt in options"
        :key="opt.id"
        type="button"
        class="flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors"
        :class="opt.id === selectedOptionId ? 'border-[var(--varo-ui-primary)] bg-[var(--varo-ui-primary-soft)]' : 'border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)]'"
        :aria-pressed="opt.id === selectedOptionId"
        :disabled="disabled"
        @click="selectOption(opt.id)"
      >
        <span class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--varo-ui-fill)] font-mono text-xs font-semibold">{{ opt.keyLabel }}</span>
        <span class="leading-5">{{ opt.label }}</span>
      </button>
    </div>

    <div class="flex gap-2">
      <VButton variant="outline" :disabled="!canPrev" @click="navigate('prev')">
        上一题
      </VButton>
      <VButton class="flex-1" :disabled="!canNext" @click="navigate('next')">
        {{ nextLabel }}
      </VButton>
    </div>
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
</style>
