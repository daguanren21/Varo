<script setup lang="ts">
import type { QuizFlowIntent, QuizOption } from './quiz-flow-actions'
import { computed } from 'wevu'
import VButton from '../ui/v-button.vue'
import { calculateQuizProgress, canNavigateQuiz } from './quiz-flow-actions'

defineOptions({ properties: { options: { type: Array, value: [] } } })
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

const progressText = computed(() => `${props.currentIndex + 1} / ${props.total} · ${calculateQuizProgress(props.currentIndex, props.total)}%`)
const prevDisabled = computed(() => !canNavigateQuiz(props.currentIndex, props.total, Boolean(props.selectedOptionId), 'prev', props.disabled))
const nextDisabled = computed(() => !canNavigateQuiz(props.currentIndex, props.total, Boolean(props.selectedOptionId), 'next', props.disabled))
const nextLabel = computed(() => (props.currentIndex + 1 >= props.total ? '生成报告' : '下一题'))
const optionRows = computed(() => props.options.map(opt => ({
  ...opt,
  rowClass: opt.id === props.selectedOptionId
    ? 'flex items-center gap-3 rounded-xl border border-[var(--varo-ui-primary)] bg-[var(--varo-ui-primary-soft)] p-3'
    : 'flex items-center gap-3 rounded-xl border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] p-3',
})))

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
  <view class="grid min-w-0 gap-4 rounded-2xl border border-[var(--varo-ui-border)] bg-[var(--varo-ui-surface)] p-4 text-sm text-[var(--varo-ui-text)]" aria-label="交互测评问卷">
    <view class="grid gap-2">
      <view class="flex items-center justify-between text-xs">
        <text class="font-medium text-[var(--varo-ui-primary-text)]">
          {{ dimensionLabel }}
        </text>
        <text class="font-mono tabular-nums text-[var(--varo-ui-text-muted)]">
          {{ progressText }}
        </text>
      </view>
      <text class="block text-base font-semibold leading-6">
        {{ stem }}
      </text>
    </view>

    <view class="grid gap-2">
      <view
        v-for="opt in optionRows"
        :key="opt.id"
        :class="opt.rowClass"
        @tap="selectOption(opt.id)"
      >
        <text class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--varo-ui-fill)] text-center font-mono text-xs font-semibold">
          {{ opt.keyLabel }}
        </text>
        <text class="leading-5">
          {{ opt.label }}
        </text>
      </view>
    </view>

    <view class="flex gap-2">
      <VButton variant="outline" :disabled="prevDisabled" @click="navigate('prev')">
        上一题
      </VButton>
      <VButton class-name="flex-1" :disabled="nextDisabled" @click="navigate('next')">
        {{ nextLabel }}
      </VButton>
    </view>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
