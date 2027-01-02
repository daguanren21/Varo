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
const nextLabel = computed(() => (props.currentIndex + 1 >= props.total ? '生成报告' : `下一题 (${props.currentIndex + 2} / ${props.total})`))
const hintText = computed(() => `按第一直觉选择，AI 将结合前 ${props.currentIndex} 题生成动态报告。`)
const optionRows = computed(() => props.options.map((opt) => {
  const active = opt.id === props.selectedOptionId
  return {
    ...opt,
    cardVariant: active ? 'selected' as const : 'default' as const,
    tagTone: active ? 'primary' as const : 'default' as const,
    tagVariant: active ? 'solid' as const : 'soft' as const,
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
  <view class="grid min-w-0 gap-3 pb-24 text-sm text-[var(--varo-ui-text)] antialiased" aria-label="交互测评问卷">
    <VCard>
      <view class="grid gap-3">
        <view class="flex items-center justify-between gap-2">
          <VTag tone="primary" size="sm" round :label="dimensionLabel" />
          <text class="text-xs tabular-nums text-[var(--varo-ui-text-muted)]">
            {{ stepText }}
          </text>
        </view>
        <VProgress :percentage="progress" :show-text="false" />
        <text class="block text-base font-semibold leading-6">
          {{ stem }}
        </text>
        <text class="block text-xs text-[var(--varo-ui-text-muted)]">
          {{ hintText }}
        </text>
      </view>
    </VCard>

    <view class="grid gap-2">
      <VCard
        v-for="opt in optionRows"
        :key="opt.id"
        :variant="opt.cardVariant"
        interactive
        @click="selectOption(opt.id)"
      >
        <view class="flex items-center gap-3">
          <VTag :tone="opt.tagTone" :variant="opt.tagVariant" size="sm" :label="opt.keyLabel" />
          <text class="flex-1 leading-5">
            {{ opt.label }}
          </text>
        </view>
      </VCard>
    </view>

    <view class="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] px-4 pt-3" style="padding-bottom: calc(12px + env(safe-area-inset-bottom));">
      <view class="flex-1">
        <VButton color="var(--varo-ui-primary-soft)" foreground-color="var(--varo-ui-primary-text)" block :disabled="prevDisabled" @click="navigate('prev')">
          上一题
        </VButton>
      </view>
      <view class="flex-[1.5]">
        <VButton block :disabled="nextDisabled" @click="navigate('next')">
          {{ nextLabel }}
        </VButton>
      </view>
    </view>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
