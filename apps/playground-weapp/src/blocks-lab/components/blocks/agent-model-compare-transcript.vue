<script setup lang="ts">
import type { AgentCompareSide, AgentCompareState } from './agent-model-compare.types'
import { computed } from 'wevu'
import AgentConversation from '../../../components/agent-ui/AgentConversation.vue'
import AgentEventRenderer from '../../../components/agent-ui/AgentEventRenderer.vue'
import { provideAgentToolDisclosure } from '../../../components/agent-ui/tool-disclosure'

defineOptions({ options: { virtualHost: true } })
const props = defineProps<{ side: AgentCompareSide, state: AgentCompareState }>()
const emit = defineEmits<{
  approve: [interruptId: string]
  reject: [interruptId: string]
  retry: []
  retryInterrupts: []
  cancelInterrupts: []
}>()
const contextMessages = computed(() => props.state.snapshot?.messages)
const transcriptSpacing = computed(() => {
  const { messages, snapshot } = props.state
  if (messages.length && snapshot) { return 'mt-3 gap-3' }
  return messages.length || snapshot ? 'mt-3' : ''
})
provideAgentToolDisclosure(() => contextMessages.value, () => props.state.messages, () => props.state.sessionId, () => props.state.modelId)
</script>

<template>
  <view class="grid max-h-[40vh] min-w-0 auto-rows-max grid-cols-1 overflow-y-auto" :class="transcriptSpacing">
    <AgentConversation :messages="state.messages" :context-messages="contextMessages" :tool-call-previews="state.toolCallPreviews" />
    <view class="min-w-0" :data-compare-output="side">
      <AgentEventRenderer
        v-if="state.snapshot"
        :snapshot="state.snapshot"
        :tool-call-previews="state.toolCallPreviews"
        :retryable="false"
        @approve="emit('approve', $event)"
        @reject="emit('reject', $event)"
        @retry="emit('retry')"
        @retryInterrupts="emit('retryInterrupts')"
        @cancelInterrupts="emit('cancelInterrupts')"
      />
    </view>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
