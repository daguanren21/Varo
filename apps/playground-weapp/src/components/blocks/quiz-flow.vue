<script setup lang="ts">
import type { QuizFlowIntent, QuizOption } from './quiz-flow-actions'
import { computed } from 'wevu'
import VTag from '../ui/tag.vue'
import VButton from '../ui/v-button.vue'
import VCard from '../ui/v-card.vue'
import VProgress from '../ui/v-progress.vue'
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

const progress = computed(() => calculateQuizProgress(props.currentIndex, props.total))
const stepText = computed(() => `${props.currentIndex + 1} / ${props.total}`)
const prevDisabled = computed(() => !canNavigateQuiz(props.currentIndex, props.total, Boolean(props.selectedOptionId), 'prev', props.disabled))
const nextDisabled = computed(() => !canNavigateQuiz(props.currentIndex, props.total, Boolean(props.selectedOptionId), 'next', props.disabled))
const nextLabel = computed(() => (props.currentIndex + 1 >= props.total ? '生成报告' : '下一题'))
const optionRows = computed(() => props.options.map((opt) => {
  const active = opt.id === props.selectedOptionId
  return {
    ...opt,
    cardVariant: active ? 'muted' as const : 'outline' as const,
    tagTone: active ? 'primary' as const : 'default' as const,
  }
}))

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
  <VCard class-name="grid min-w-0 gap-4 text-sm text-[var(--varo-ui-text)]" aria-label="交互测评问卷">
    <view class="grid gap-2.5">
      <view class="flex items-center justify-between gap-2">
        <VTag tone="primary" size="sm" round :label="dimensionLabel" />
        <text class="font-mono text-xs tabular-nums text-[var(--varo-ui-text-muted)]">
          {{ stepText }}
        </text>
      </view>
      <VProgress :percentage="progress" :show-text="false" />
      <text class="block text-base font-semibold leading-6">
        {{ stem }}
      </text>
    </view>

    <view class="grid gap-2">
      <VCard
        v-for="opt in optionRows"
        :key="opt.id"
        :variant="opt.cardVariant"
        interactive
        class-name="flex items-center gap-3"
        @click="selectOption(opt.id)"
      >
        <VTag :tone="opt.tagTone" size="sm" :label="opt.keyLabel" />
        <text class="leading-5">
          {{ opt.label }}
        </text>
      </VCard>
    </view>

    <view class="flex gap-2">
      <VButton variant="outline" :disabled="prevDisabled" @click="navigate('prev')">
        上一题
      </VButton>
      <VButton class-name="flex-1" :disabled="nextDisabled" @click="navigate('next')">
        {{ nextLabel }}
      </VButton>
    </view>
  </VCard>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
