<script setup lang="ts">
import type { ChatClientSnapshot } from '@tanstack/ai-client'
import type { AgentInterruptIdentity } from './presentation'
import type { AgentToolCallPreview } from './types'
import { computed, shallowRef, watch } from 'wevu'
import AgentInterruptControls from './AgentInterruptControls.vue'
import AgentLoading from './AgentLoading.vue'
import AgentMessageParts from './AgentMessageParts.vue'
import AgentStream from './AgentStream.vue'
import { agentCanResolveApproval, agentCanRetryInterrupts, agentInputBlocked, agentSnapshotProjection } from './presentation'

const props = withDefaults(defineProps<{
  snapshot: ChatClientSnapshot
  toolCallPreviews?: Readonly<Record<string, AgentToolCallPreview>>
  retryable?: boolean
}>(), { retryable: true })

const emit = defineEmits<{
  approve: [interruptId: string]
  reject: [interruptId: string]
  retry: []
  retryInterrupts: []
  cancelInterrupts: []
}>()
const clock = shallowRef(Date.now())
watch(() => props.snapshot.interruptState.interrupts, () => { clock.value = Date.now() })
const projection = computed(() => agentSnapshotProjection(props.snapshot, 'summary', clock.value))
const showActions = computed(() => projection.value.renderedMessage?.status === 'completed')
watch(projection, ({ nextApprovalExpiry }, _, onCleanup) => {
  if (nextApprovalExpiry === undefined) { return }
  const timer = setTimeout(() => { clock.value = Date.now() }, Math.min(nextApprovalExpiry - Date.now(), 2_147_483_647))
  onCleanup(() => clearTimeout(timer))
}, { immediate: true })
// A keyed list replaces native children across transactions. Never pass the SDK transcript to the controls.
const interruptTransactions = computed(() => {
  const { approvals, interruptErrors, canRetryInterrupts, canCancelInterrupts, transactionKey } = projection.value
  return [{ approvals, interruptErrors, canRetryInterrupts, canCancelInterrupts, transactionKey }]
})
function retry() {
  if (props.retryable && projection.value.status === 'failed' && !agentInputBlocked(props.snapshot)) { emit('retry') }
}
function approve(identity: AgentInterruptIdentity) {
  if (agentCanResolveApproval(props.snapshot, identity)) { emit('approve', identity.id) }
}
function reject(identity: AgentInterruptIdentity) {
  if (agentCanResolveApproval(props.snapshot, identity)) { emit('reject', identity.id) }
}
function retryInterrupts(transactionKey: string) {
  const current = projection.value
  if (current.transactionKey === transactionKey && current.canRetryInterrupts && agentCanRetryInterrupts(props.snapshot)) { emit('retryInterrupts') }
}
function cancelInterrupts(transactionKey: string) {
  const current = projection.value
  if (current.transactionKey === transactionKey && current.canCancelInterrupts) { emit('cancelInterrupts') }
}
</script>

<template>
  <view class="agent-event-renderer grid gap-3" :data-status="projection.status">
    <AgentMessageParts v-if="projection.renderedMessage" :message="projection.renderedMessage" :tool-call-previews="toolCallPreviews" :stream="true" :error="projection.error" :retryable="retryable" @retry="retry" />
    <AgentStream v-else-if="projection.error" :error="projection.error" status="failed" :retryable="retryable" @retry="retry" />
    <slot v-if="showActions" name="actions" />
    <view v-if="projection.interruptNotice" class="text-xs text-[var(--varo-agent-muted)]" role="status">
      <text>{{ projection.interruptNotice }}</text>
    </view>

    <AgentLoading v-if="projection.status === 'streaming' && !projection.messageText" label="正在生成回答" />

    <AgentInterruptControls
      v-for="transaction in interruptTransactions"
      :key="transaction.transactionKey"
      :projection="transaction"
      @approve="approve"
      @reject="reject"
      @retryInterrupts="retryInterrupts"
      @cancelInterrupts="cancelInterrupts"
    />
  </view>
</template>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>
