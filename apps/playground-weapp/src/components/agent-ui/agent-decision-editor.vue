<script setup lang="ts">
import type { AgentDecision, AgentDecisionAnswer, AgentDecisionIntent } from './agent-decision.types'
import { computed, shallowRef, watch } from 'wevu'
import VButton from '../ui/v-button.vue'
import VCard from '../ui/v-card.vue'
import VInput from '../ui/v-input.vue'
import AgentDecisionOption from './agent-decision-option.vue'
import { decisionAnswerLabel, decisionChoices, decisionSubmission, isDecisionAnswered, toggleDecisionOption } from './agent-decision.types'

defineOptions({ properties: { decision: { type: null, value: null } } })
const props = withDefaults(defineProps<{
  decision: AgentDecision | null
  disabled?: boolean
}>(), { disabled: false })
const emit = defineEmits<{ answer: [intent: AgentDecisionIntent] }>()
// Bind this keyed editor to its first supplied question, not to the native initialization value.
let decisionId: string | undefined

const draft = shallowRef<AgentDecisionAnswer | undefined>(undefined)
const submitting = computed(() => props.decision?.status === 'submitting')
const answered = computed(() => !!props.decision && isDecisionAnswered(props.decision))
const locked = computed(() => !props.decision || props.disabled || submitting.value || answered.value)
const selection = computed(() => draft.value?.kind === 'text' ? undefined : draft.value)
const customText = computed(() => draft.value?.kind === 'text' ? draft.value.text : '')
const submission = computed(() => props.decision && decisionSubmission(props.decision, draft.value))
const submitDisabled = computed(() => locked.value || !submission.value)
const unavailable = computed(() => !!props.decision && !props.decision.allowCustom && !props.decision.options.some(option => !option.disabled))
const errorMessage = computed(() => props.decision?.status === 'error' ? props.decision.error || '回答提交失败，请重试。' : '')
const acceptedLabel = computed(() => props.decision ? decisionAnswerLabel(props.decision) : '')
const options = computed(() => props.decision ? decisionChoices(props.decision, selection.value, locked.value) : [])

watch([() => props.decision?.id, answered], ([id]) => {
  decisionId ??= id
  draft.value = undefined
}, { flush: 'sync', immediate: true })

watch(() => draft.value?.kind === 'text'
  ? !props.decision?.allowCustom
  : !submitting.value && !submission.value, (invalid) => {
  if (invalid) { draft.value = undefined }
}, { flush: 'sync' })

function selectOption({ decisionId, optionId }: { decisionId: string, optionId: string }) {
  if (locked.value || props.decision?.id !== decisionId) { return }
  draft.value = toggleDecisionOption(props.decision, draft.value, optionId)
}

function editText(text: string) {
  if (!locked.value && props.decision?.allowCustom && decisionId === props.decision.id) { draft.value = { kind: 'text', text } }
}

function submit() {
  if (decisionId === undefined || decisionId !== props.decision?.id || locked.value || !submission.value) { return }
  emit('answer', { decisionId, answer: submission.value })
}
</script>

<template>
  <VCard v-if="decision" variant="outline" role="group" :aria-label="decision.title">
    <view class="agent-decision grid min-w-0 gap-4" :data-status="decision.status">
      <view class="grid min-w-0 gap-1">
        <text class="whitespace-pre-wrap break-words text-base font-semibold text-[var(--varo-agent-foreground)]">
          {{ decision.title }}
        </text>
        <text v-if="decision.description" class="whitespace-pre-wrap break-words text-sm text-[var(--varo-agent-text)]">
          {{ decision.description }}
        </text>
      </view>

      <view v-if="answered" class="agent-decision__accepted grid min-w-0 gap-1 rounded-lg bg-[var(--varo-agent-success-soft)] p-3" role="status">
        <text class="text-sm font-semibold text-[var(--varo-agent-foreground)]">
          已回答
        </text>
        <text v-if="acceptedLabel" class="whitespace-pre-wrap break-words text-sm text-[var(--varo-agent-text)]">
          {{ acceptedLabel }}
        </text>
      </view>
      <template v-else>
        <view v-if="options.length" class="grid min-w-0 gap-2" role="group" aria-label="回答选项">
          <text v-if="decision.multiple" class="text-sm text-[var(--varo-agent-text)]">
            可多选，再次选择可取消
          </text>
          <AgentDecisionOption
            v-for="option in options"
            :key="option.id"
            :decision-id="decision.id"
            :option-id="option.id"
            :label="option.label"
            :description="option.description"
            :status-text="option.statusText"
            :accessible-label="option.ariaLabel"
            :selected="option.selected"
            :disabled="option.disabled"
            @select="selectOption"
          />
        </view>

        <VInput
          v-if="decision.allowCustom"
          :value="customText"
          :disabled="locked"
          size="lg"
          label="自定义回答"
          aria-label="自定义回答"
          placeholder="请输入你的回答"
          @update:value="editText"
        />
        <text v-if="errorMessage" class="whitespace-pre-wrap break-words text-sm text-[var(--varo-agent-danger)]" role="alert">
          {{ errorMessage }}
        </text>
        <text v-if="unavailable" class="text-sm text-[var(--varo-agent-text)]" role="status">
          暂无可选回答
        </text>
        <VButton class-name="agent-decision__submit" block size="lg" :disabled="submitDisabled" :loading="submitting" loading-text="提交中" @click="submit">
          提交回答
        </VButton>
      </template>
    </view>
  </VCard>
</template>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>
