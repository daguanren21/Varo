<script setup lang="ts">
import type { AgentStreamStatus } from './types'
import { computed } from 'wevu'
import AgentMarkdown from './AgentMarkdown.vue'
import AgentStream from './AgentStream.vue'

const props = withDefaults(
  defineProps<{
    content?: string
    label?: string
    markdown?: boolean
    role?: 'assistant' | 'user' | 'system'
    stream?: boolean
    streamContent?: string
    streamError?: string
    streamFinal?: boolean
    streamStatus?: AgentStreamStatus
    streamRetryable?: boolean
    timestamp?: string
  }>(),
  {
    content: '',
    label: '',
    markdown: false,
    role: 'assistant',
    stream: false,
    streamContent: '',
    streamError: '',
    streamFinal: false,
    streamStatus: 'idle',
    streamRetryable: true,
    timestamp: '',
  },
)

const emit = defineEmits<{
  retry: []
}>()

const normalizedContent = computed(() => String(props.content ?? ''))
const normalizedLabel = computed(() => props.label || '')
const normalizedRole = computed(() => props.role || 'assistant')
const normalizedStreamContent = computed(() => props.streamContent || '')
const normalizedStreamError = computed(() => props.streamError || '')
const normalizedStreamStatus = computed(() => props.streamStatus || 'idle')
const normalizedTimestamp = computed(() => props.timestamp || '')
const authorLabel = computed(() => {
  if (normalizedLabel.value) { return normalizedLabel.value }
  if (normalizedRole.value === 'assistant') { return 'Varo Agent' }
  if (normalizedRole.value === 'user') { return '你' }
  return '系统'
})
const columnClass = computed(() =>
  normalizedRole.value === 'user' ? 'justify-items-end' : '',
)
const bubbleClass = computed(() => {
  if (normalizedRole.value === 'user') {
    return 'rounded-[14px_4px_14px_14px] border-transparent bg-[var(--varo-agent-primary-soft)] text-[var(--varo-agent-foreground)]'
  }
  if (normalizedRole.value === 'system') {
    return 'rounded-[4px_16px_16px_16px] border-dashed border-[var(--varo-agent-border)] bg-[var(--varo-agent-surface-strong)] text-[var(--varo-agent-foreground)]'
  }
  return 'rounded-[4px_14px_14px_14px] border-transparent bg-[var(--varo-agent-fill)] text-[var(--varo-agent-foreground)]'
})
</script>

<template>
  <view class="agent-message box-border flex w-full min-w-0 max-w-full items-start gap-2.5 overflow-hidden" :class="[normalizedRole === 'user' && 'justify-end']" :data-role="normalizedRole">
    <view v-if="normalizedRole !== 'user'" class="grid h-7 w-7 flex-none place-items-center rounded-[9px] bg-[var(--varo-agent-primary-soft)] text-xs font-bold text-[var(--varo-ui-primary-text)]" aria-hidden="true">
      <text>V</text>
    </view>
    <view class="agent-message__column box-border grid min-w-0 max-w-[85%] grid-cols-1 gap-1" :class="columnClass">
      <view v-if="normalizedLabel || normalizedTimestamp" class="flex w-full min-w-0 flex-wrap items-center justify-between gap-1 px-1 text-xs text-[var(--varo-agent-text)] [overflow-wrap:anywhere]">
        <text>{{ authorLabel }}</text>
        <text v-if="normalizedTimestamp">
          {{ normalizedTimestamp }}
        </text>
      </view>
      <view
        class="box-border min-w-11 max-w-full border px-3.5 py-2.5 text-sm leading-[22px] [overflow-wrap:anywhere]"
        :class="bubbleClass"
      >
        <AgentStream
          v-if="stream"
          class="block w-full min-w-0 max-w-full overflow-hidden"
          :content="normalizedStreamContent"
          :error="normalizedStreamError"
          :final="streamFinal"
          :status="normalizedStreamStatus"
          :retryable="streamRetryable"
          @retry="emit('retry')"
        />
        <AgentMarkdown v-else-if="markdown" class="block w-full min-w-0 max-w-full overflow-hidden" :content="normalizedContent" final />
        <text v-else class="agent-message__plain-text text-sm leading-[22px]">
          {{ normalizedContent }}
        </text>
      </view>
    </view>
  </view>
</template>

<style>
.agent-message__plain-text {
  display: block;
  max-width: 100%;
  word-break: normal;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
</style>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>
