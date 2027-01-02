<script setup lang="ts">
import type { AgentDecision, AgentDecisionAnswer, AgentDecisionIntent } from './agent-decision.types'
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import { VButton } from '../ui/button'
import { VCard } from '../ui/card'
import { VInput } from '../ui/input'
import { decisionAnswerLabel, decisionChoices, decisionSubmission, isDecisionAnswered, toggleDecisionOption, visibleDecisions } from './agent-decision.types'

const props = withDefaults(defineProps<{
  decision: AgentDecision | readonly AgentDecision[]
  disabled?: boolean
}>(), { disabled: false })
const emit = defineEmits<{ answer: [intent: AgentDecisionIntent] }>()
const container = ref<HTMLElement>()
const questions = computed(() => visibleDecisions(props.decision))
const current = computed(() => questions.value.at(-1))
const draft = shallowRef<AgentDecisionAnswer>()
const locked = computed(() => props.disabled || !current.value || isDecisionAnswered(current.value) || current.value.status === 'submitting')
const selection = computed(() => draft.value?.kind === 'text' ? undefined : draft.value)
const customText = computed(() => draft.value?.kind === 'text' ? draft.value.text : '')
const options = computed(() => current.value && !isDecisionAnswered(current.value) ? decisionChoices(current.value, selection.value, locked.value) : [])
const submission = computed(() => current.value && decisionSubmission(current.value, draft.value))
const unavailable = computed(() => current.value && !current.value.allowCustom && !current.value.options.some(option => !option.disabled))

watch([() => current.value?.id, () => current.value && isDecisionAnswered(current.value)], () => {
  draft.value = undefined
}, { flush: 'sync' })

watch(() => draft.value?.kind === 'text'
  ? !current.value?.allowCustom
  : current.value?.status !== 'submitting' && !submission.value, (invalid) => {
  if (invalid) { draft.value = undefined }
}, { flush: 'sync' })

watch(() => current.value?.id, async () => {
  if (!container.value?.contains(document.activeElement)) { return }
  await nextTick()
  container.value?.querySelector<HTMLElement>('[data-current-question]')?.focus()
})

function selectOption(id: string, optionId: string) {
  if (locked.value || current.value?.id !== id) { return }
  draft.value = toggleDecisionOption(current.value, draft.value, optionId)
}

function editText(id: string, text: string) {
  if (locked.value || current.value?.id !== id || !current.value.allowCustom) { return }
  draft.value = { kind: 'text', text }
}

function submit(decisionId: string) {
  if (locked.value || current.value?.id !== decisionId || !submission.value) { return }
  emit('answer', { decisionId, answer: submission.value })
}
</script>

<template>
  <div ref="container" class="grid min-w-0 gap-3">
    <VCard v-for="question in questions" :key="question.id" variant="outline" role="group" :aria-label="question.title">
      <div class="agent-decision grid min-w-0 gap-4" :data-status="question.status">
        <div class="grid min-w-0 gap-1">
          <h3 class="m-0 min-w-0 whitespace-pre-wrap break-words text-base font-semibold text-[var(--varo-agent-foreground)]" tabindex="-1" :data-current-question="current?.id === question.id ? '' : undefined">
            {{ question.title }}
          </h3>
          <p v-if="question.description" class="m-0 min-w-0 whitespace-pre-wrap break-words text-sm text-[var(--varo-agent-text)]">
            {{ question.description }}
          </p>
        </div>
        <div v-if="isDecisionAnswered(question)" class="agent-decision__accepted grid min-w-0 gap-1 rounded-lg bg-[var(--varo-agent-success-soft)] p-3 text-sm" role="status">
          <strong class="font-semibold text-[var(--varo-agent-foreground)]">已回答</strong>
          <span v-if="question.answer" class="min-w-0 whitespace-pre-wrap break-words text-[var(--varo-agent-text)]">{{ decisionAnswerLabel(question) }}</span>
        </div>
        <template v-else>
          <div v-if="options.length" class="grid min-w-0 gap-2" role="group" aria-label="回答选项">
            <span v-if="question.multiple" class="text-sm text-[var(--varo-agent-text)]">可多选，再次选择可取消</span>
            <VButton
              v-for="option in options" :key="option.id" class="agent-decision__option min-w-0" block size="lg" variant="outline"
              :aria-label="option.ariaLabel" :aria-pressed="option.selected" :disabled="option.disabled"
              :color="option.selected ? 'var(--varo-ui-primary-text)' : undefined" @click="selectOption(question.id, option.id)"
            >
              <span class="grid w-full min-w-0 gap-1 py-2 text-left">
                <span class="min-w-0 whitespace-pre-wrap break-words text-sm font-semibold leading-5">{{ option.label }}</span>
                <span v-if="option.description" class="min-w-0 whitespace-pre-wrap break-words text-xs font-normal leading-4 text-[var(--varo-agent-text)]">{{ option.description }}</span>
                <span v-if="option.statusText" class="text-xs leading-4">{{ option.statusText }}</span>
              </span>
            </VButton>
          </div>
          <VInput
            v-if="question.allowCustom" :value="customText" :disabled="locked" size="lg" label="自定义回答"
            aria-label="自定义回答" placeholder="请输入你的回答" @update:value="editText(question.id, $event)"
          />
          <p v-if="question.status === 'error'" class="m-0 min-w-0 whitespace-pre-wrap break-words text-sm text-[var(--varo-ui-danger-text)]" role="alert">
            {{ question.error || '回答提交失败，请重试。' }}
          </p>
          <p v-if="unavailable" class="m-0 text-sm text-[var(--varo-agent-text)]" role="status">
            暂无可选回答
          </p>
          <VButton class="agent-decision__submit" block size="lg" :disabled="locked || !submission" :loading="question.status === 'submitting'" loading-text="提交中" @click="submit(question.id)">
            提交回答
          </VButton>
        </template>
      </div>
    </VCard>
  </div>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-card.css';
@import '../../styles/varo-icon.css';
@import '../../styles/varo-input.css';
@import '../../styles/varo-agent.css';
</style>
