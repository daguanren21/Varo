<script setup lang="ts">
import type { AgentApprovalDisplay, AgentInterruptIdentity, AgentInterruptProjection } from './presentation'
import VButton from '../ui/v-button.vue'
import AgentApproval from './AgentApproval.vue'

const props = defineProps<{ projection: AgentInterruptProjection }>()
const emit = defineEmits<{
  approve: [identity: AgentInterruptIdentity]
  reject: [identity: AgentInterruptIdentity]
  retryInterrupts: [transactionKey: string]
  cancelInterrupts: [transactionKey: string]
}>()
// The parent keys this child by transaction. Queued native events retain that transaction's identity.
const transactionKey = props.projection.transactionKey
function resolve(approval: AgentApprovalDisplay, action: 'approve' | 'reject') {
  if (!approval.canResolve || props.projection.transactionKey !== transactionKey) { return }
  const { id, threadId, interruptedRunId, generation, kind, toolCallId, toolName } = approval
  const identity = { id, threadId, interruptedRunId, generation, kind, toolCallId, toolName }
  if (action === 'approve') { emit('approve', identity) }
  else { emit('reject', identity) }
}
function retry() {
  if (props.projection.canRetryInterrupts) { emit('retryInterrupts', transactionKey) }
}
function cancel() {
  if (props.projection.canCancelInterrupts) { emit('cancelInterrupts', transactionKey) }
}
</script>

<template>
  <view class="flex min-w-0 flex-col gap-3">
    <AgentApproval
      v-for="approval in projection.approvals"
      :key="approval.key"
      :description="approval.description"
      :title="approval.title"
      :preview="approval.preview"
      :status-text="approval.statusText"
      :disabled="!approval.canResolve"
      @approve="resolve(approval, 'approve')"
      @reject="resolve(approval, 'reject')"
    />
    <text v-for="error in projection.interruptErrors" :key="error" class="whitespace-pre-wrap break-words text-xs text-[var(--varo-agent-danger)]" role="alert">
      {{ error }}
    </text>
    <view v-if="projection.canRetryInterrupts || projection.canCancelInterrupts" class="flex flex-wrap gap-2">
      <VButton v-if="projection.canRetryInterrupts" variant="outline" @click="retry">
        重试中断
      </VButton>
      <VButton v-if="projection.canCancelInterrupts" variant="outline" @click="cancel">
        取消中断
      </VButton>
    </view>
  </view>
</template>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>
