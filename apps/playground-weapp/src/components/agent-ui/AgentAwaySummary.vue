<script setup lang="ts">
import type { AgentAwaySummaryData } from './agent-away-summary.types'
import { computed } from 'wevu'
import VCard from '../ui/v-card.vue'
import AgentAwayAcknowledge from './agent-away-acknowledge.vue'
import { awaySummaryActions } from './agent-away-summary.types'

defineOptions({ properties: { summary: { type: null, value: null } } })
const props = withDefaults(defineProps<{
  summary: AgentAwaySummaryData | null
  acknowledging?: boolean
  disabled?: boolean
}>(), { acknowledging: false, disabled: false })
const emit = defineEmits<{ acknowledge: [watermark: number] }>()
const actions = computed(() => awaySummaryActions(props.summary))
const locked = computed(() => props.disabled || props.acknowledging)

function acknowledge(key: string) {
  const action = actions.value[0]
  if (!locked.value && action && action.key === key) { emit('acknowledge', action.watermark) }
}
</script>

<template>
  <VCard v-if="summary && actions.length" variant="outline" :padding="false" role="group" aria-label="离开期间的更新">
    <view class="grid min-w-0 grid-cols-1 gap-2 p-3 text-sm">
      <view class="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <text class="block min-w-0 text-base font-semibold">
          离开期间的更新
        </text>
        <AgentAwayAcknowledge v-for="action in actions" :key="action.key" :action-key="action.key" :disabled="locked" :acknowledging="acknowledging" @request="acknowledge" />
      </view>
      <view class="grid min-w-0 grid-cols-4 gap-2 break-all text-xs leading-[18px] tabular-nums text-[var(--varo-ui-text-regular)]" role="status">
        <view class="flex min-w-0 flex-col-reverse">
          <text>待处理 </text><text class="text-lg font-semibold text-[var(--varo-ui-text)]">
            {{ summary.pending }}
          </text>
        </view>
        <view class="flex min-w-0 flex-col-reverse">
          <text>失败 </text><text class="text-lg font-semibold text-[var(--varo-ui-text)]">
            {{ summary.failed }}
          </text>
        </view>
        <view class="flex min-w-0 flex-col-reverse">
          <text>进行中 </text><text class="text-lg font-semibold text-[var(--varo-ui-text)]">
            {{ summary.running }}
          </text>
        </view>
        <view class="flex min-w-0 flex-col-reverse">
          <text>已完成 </text><text class="text-lg font-semibold text-[var(--varo-ui-text)]">
            {{ summary.completed }}
          </text>
        </view>
      </view>
    </view>
  </VCard>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
