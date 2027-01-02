<script setup lang="ts">
import type { AgentAwaySummaryData } from './agent-away-summary.types'
import { computed } from 'vue'
import { VButton } from '../ui/button'
import { VCard } from '../ui/card'
import { awaySummaryActions } from './agent-away-summary.types'

const props = defineProps<{
  summary: AgentAwaySummaryData | null
  acknowledging?: boolean
  disabled?: boolean
}>()
const emit = defineEmits<{ acknowledge: [watermark: number] }>()
const actions = computed(() => awaySummaryActions(props.summary))
const locked = computed(() => props.disabled || props.acknowledging)

function acknowledge(key: string) {
  const action = actions.value[0]
  if (!locked.value && action && action.key === key) { emit('acknowledge', action.watermark) }
}
</script>

<template>
  <VCard v-if="summary && actions.length" variant="outline" :padding="false" aria-label="离开期间的更新">
    <div class="grid min-w-0 grid-cols-1 gap-2 p-3 text-sm">
      <div class="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h3 class="m-0 min-w-0 text-base font-semibold">
          离开期间的更新
        </h3>
        <VButton v-for="action in actions" :key="action.key" variant="outline" class="!min-h-10 !px-3" :disabled="locked" :loading="acknowledging" loading-text="标为已读" aria-label="标为已读" @click="acknowledge(action.key)">
          标为已读
        </VButton>
      </div>
      <div class="grid min-w-0 grid-cols-4 gap-2 break-all text-xs leading-[18px] tabular-nums text-[var(--varo-ui-text-regular)]" role="status">
        <span class="flex min-w-0 flex-col-reverse">待处理 <strong class="text-lg font-semibold text-[var(--varo-ui-text)]">{{ summary.pending }}</strong></span>
        <span class="flex min-w-0 flex-col-reverse">失败 <strong class="text-lg font-semibold text-[var(--varo-ui-text)]">{{ summary.failed }}</strong></span>
        <span class="flex min-w-0 flex-col-reverse">进行中 <strong class="text-lg font-semibold text-[var(--varo-ui-text)]">{{ summary.running }}</strong></span>
        <span class="flex min-w-0 flex-col-reverse">已完成 <strong class="text-lg font-semibold text-[var(--varo-ui-text)]">{{ summary.completed }}</strong></span>
      </div>
    </div>
  </VCard>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-card.css';
</style>
