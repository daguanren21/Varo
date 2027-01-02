<script setup lang="ts">
import { computed, nextTick, shallowRef } from 'wevu'
import { agentSendIconStyle } from './agent-icons'
import AgentPromptSuggestions from './AgentPromptSuggestions.vue'

// WeChat validates initial child bindings before Wevu applies setup defaults.
defineOptions({
  properties: {
    modelValue: { type: null, value: '' },
    confirmHold: { type: null, value: null },
    maxLength: { type: null, value: null },
  },
})

const props = withDefaults(
  defineProps<{
    ariaLabel?: string
    busy?: boolean
    confirmHold?: boolean
    disabled?: boolean
    fixed?: boolean
    maxLength?: number
    modelValue?: string
    placeholder?: string
    suggestions?: string[]
    submitDisabled?: boolean
  }>(),
  {
    ariaLabel: 'Agent 输入',
    busy: false,
    disabled: false,
    fixed: false,
    modelValue: '',
    placeholder: '告诉 Agent 你想买什么、退什么或查看什么',
    suggestions: () => [],
    submitDisabled: false,
  },
)

const emit = defineEmits<{
  'submit': [prompt: string]
  'update:modelValue': [value: string]
}>()

const promptValue = computed(() => props.modelValue || '')
const pendingInput = shallowRef<string | null>(null)
const displayedValue = computed(() => pendingInput.value ?? promptValue.value)
let inputRevision = 0
const keepKeyboard = computed(() => props.confirmHold ?? true)
const inputLimit = computed(() => props.maxLength ?? 500)
const promptSuggestions = computed(() => Array.isArray(props.suggestions) ? props.suggestions : [])
const canSubmit = computed(() => promptValue.value.trim().length > 0 && !props.busy && !props.disabled && !props.submitDisabled)
const submitClass = computed(() => canSubmit.value
  ? 'bg-[var(--varo-agent-primary)] text-[var(--varo-agent-primary-foreground)]'
  : 'bg-[var(--varo-agent-border)] text-[var(--varo-agent-muted)]')

function submit(prompt = promptValue.value) {
  const value = prompt.trim()
  if (!value || props.busy || props.disabled || props.submitDisabled) { return }
  emit('submit', value)
}

async function update(event: unknown) {
  if (props.disabled) { return }
  const nativeEvent = event as { detail?: { value?: string }, target?: { value?: string } }
  const value = nativeEvent.detail?.value ?? nativeEvent.target?.value ?? ''
  const revision = ++inputRevision
  // WeChat edits the native field first. Publish that value for one flush so
  // rejecting the edit also writes the unchanged, accepted prompt back.
  pendingInput.value = value
  emit('update:modelValue', value)
  await nextTick()
  if (revision === inputRevision) { pendingInput.value = null }
}
</script>

<template>
  <view class="agent-composer grid w-full min-w-0 grid-cols-1 gap-2.5 overflow-hidden">
    <AgentPromptSuggestions
      v-if="promptSuggestions.length"
      :suggestions="promptSuggestions"
      :disabled="busy || disabled || submitDisabled"
      @select="submit"
    />

    <view class="agent-composer__shell box-border flex h-[62px] w-full min-w-0 items-center gap-2 overflow-hidden rounded-[18px] border border-[var(--varo-agent-border)] bg-[var(--varo-agent-surface)] p-2 shadow-sm">
      <textarea
        class="box-border h-[42px] min-h-[42px] min-w-0 flex-1 overflow-hidden bg-transparent px-2 py-2 text-[13px] leading-[26px] text-[var(--varo-agent-foreground)]"
        :style="{ width: 'auto', height: '42px', minHeight: '42px' }"
        :aria-label="ariaLabel"
        :value="displayedValue"
        :controlled="true"
        :disabled="disabled"
        :fixed="fixed"
        :placeholder="placeholder"
        :maxlength="inputLimit"
        :auto-height="false"
        confirm-type="send"
        :confirm-hold="keepKeyboard"
        @input="update"
        @confirm="submit()"
      />
      <button
        class="agent-native-button agent-composer__submit box-border grid flex-none place-items-center rounded-full border-0 disabled:opacity-45"
        :class="submitClass"
        type="button"
        :disabled="!canSubmit"
        aria-label="发送消息"
        @click="submit()"
      >
        <view v-if="busy" class="agent-composer__busy flex items-center gap-0.5" aria-hidden="true">
          <text class="agent-composer__busy-dot h-1 w-1 rounded-full bg-current" />
          <text class="agent-composer__busy-dot agent-composer__busy-dot--delay-short h-1 w-1 rounded-full bg-current" />
          <text class="agent-composer__busy-dot agent-composer__busy-dot--delay-long h-1 w-1 rounded-full bg-current" />
        </view>
        <view v-else class="agent-composer__send-icon" :style="agentSendIconStyle" aria-hidden="true" />
      </button>
    </view>
  </view>
</template>

<style>
.agent-composer__busy-dot {
  animation: agent-composer-pulse 900ms ease-in-out infinite;
}

.agent-composer__busy-dot--delay-short {
  animation-delay: 120ms;
}

.agent-composer__busy-dot--delay-long {
  animation-delay: 240ms;
}

@keyframes agent-composer-pulse {
  50% {
    opacity: 0.35;
  }
}

@media (prefers-reduced-motion: reduce) {
  .agent-composer__busy-dot {
    animation: none;
  }
}
</style>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>
