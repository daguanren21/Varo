<script setup lang="ts">
import type { AgentToolPart } from './types'
import { computed } from 'wevu'
import { agentToolOutcomeLabels } from './presentation'

const props = withDefaults(
  defineProps<{
    compact?: boolean
    tool: AgentToolPart
  }>(),
  {
    compact: false,
  },
)

const statusLabel = computed(() => {
  const { status, outcome } = props.tool
  if (outcome) { return agentToolOutcomeLabels[outcome] }
  return status === 'completed' ? '完成' : status === 'failed' ? '失败' : status === 'waiting' ? '等待' : '运行中'
})
function markClass(status: AgentToolPart['status']) {
  if (status === 'completed') { return 'bg-[var(--varo-agent-success)]' }
  if (status === 'failed') { return 'bg-[var(--varo-agent-danger)]' }
  if (status === 'waiting') { return 'bg-[var(--varo-agent-border-strong)]' }
  return 'agent-tool__running bg-[var(--varo-agent-primary)] shadow-[0_0_0_3px_#ccfbf1]'
}
const mark = computed(() => markClass(props.tool.outcome ? 'waiting' : props.tool.status))
</script>

<template>
  <view class="agent-tool box-border inline-flex max-w-full min-w-0 items-center gap-2 rounded-xl border border-[var(--varo-agent-border)] bg-[var(--varo-agent-surface)] px-3 py-2 text-xs leading-5" :data-status="tool.status">
    <view class="h-2 w-2 flex-none rounded-full" :class="mark" aria-hidden="true" />
    <view class="grid min-w-0 grid-cols-1 gap-1">
      <text class="truncate font-semibold text-[var(--varo-agent-foreground)]">
        {{ tool.name }}
      </text>
      <text v-if="tool.summary && !compact" class="whitespace-pre-wrap break-all text-[var(--varo-agent-text)]">
        {{ tool.summary }}
      </text>
    </view>
    <text v-if="!compact" class="flex-none text-[var(--varo-agent-muted)]">
      {{ statusLabel }}
    </text>
  </view>
</template>

<style>
.agent-tool__running {
  animation: agent-tool-pulse 1s ease-in-out infinite;
}

@keyframes agent-tool-pulse {
  50% {
    opacity: 0.5;
    transform: scale(0.72);
  }
}

@media (prefers-reduced-motion: reduce) {
  .agent-tool__running {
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
