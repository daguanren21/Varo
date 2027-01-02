<script setup lang="ts">
import type { AgentModelOption } from '../../../components/agent-ui/agent-model-selector.types'
import type { AgentCompareApprovalIntent, AgentCompareModelIntent, AgentCompareRunIntent, AgentCompareSide, AgentCompareState } from './agent-model-compare.types'
import { useControllableState } from '@varo-ui/headless'
import { computed } from 'wevu'
import { varoReactiveRuntime } from '../../../lib/varo-primitives'
import { availableModel } from '../../../components/agent-ui/agent-model-selector.types'
import AgentComposer from '../../../components/agent-ui/AgentComposer.vue'
import AgentModelSelector from '../../../components/agent-ui/AgentModelSelector.vue'
import VButton from '../../../components/ui/v-button.vue'
import { comparisonPanel, comparisonRetryable, comparisonRunning } from './agent-model-compare-actions'
import AgentCompareTranscript from './agent-model-compare-transcript.vue'

defineOptions({ properties: {
  models: { type: Array, value: [] },
  modelValue: { type: null, value: null },
  left: { type: null, value: null },
  right: { type: null, value: null },
} })
const props = withDefaults(defineProps<{
  models?: AgentModelOption[]
  left?: AgentCompareState
  right?: AgentCompareState
  modelValue?: string
  disabled?: boolean
  loading?: boolean
  error?: string
  title?: string
}>(), { models: () => [], disabled: false, loading: false, error: '', title: '双模型比较' })
const emit = defineEmits<{
  'update:modelValue': [value: string]
  'modelChange': [intent: AgentCompareModelIntent]
  'run': [intent: AgentCompareRunIntent]
  'retry': [side: AgentCompareSide]
  'stop': [side: AgentCompareSide]
  'approve': [intent: AgentCompareApprovalIntent]
  'reject': [intent: AgentCompareApprovalIntent]
  'retryInterrupts': [side: AgentCompareSide]
  'cancelInterrupts': [side: AgentCompareSide]
}>()
const promptState = useControllableState<string>({
  runtime: varoReactiveRuntime,
  controlled: computed(() => props.modelValue != null),
  value: computed(() => props.modelValue ?? ''),
  defaultValue: '',
  onUpdate: value => emit('update:modelValue', value),
})
const currentPrompt = computed(() => promptState.current.value)
const running = computed(() => comparisonRunning(props.left) || comparisonRunning(props.right))
const locked = computed(() => props.disabled || props.loading || Boolean(props.error))
const selectionLocked = computed(() => locked.value || running.value)
const validPair = computed(() => props.left && props.right && props.left.modelId !== props.right.modelId
  && availableModel(props.models, props.left.modelId) && availableModel(props.models, props.right.modelId))
const composerDisabled = computed(() => selectionLocked.value || !validPair.value)
const panels = computed(() => {
  const result = []
  if (props.left) { result.push(comparisonPanel('left', props.left, props.right)) }
  if (props.right) { result.push(comparisonPanel('right', props.right, props.left)) }
  return result.map(panel => ({ ...panel, retryDisabled: locked.value || !comparisonRetryable(panel.state, props.models) }))
})
const comparisonStatus = computed(() => {
  if (running.value) { return '处理中' }
  if (locked.value || !validPair.value) { return '' }
  return panels.value.every(panel => panel.state.outcome || panel.error) ? '已结束' : '就绪'
})
function updatePrompt(value: string) {
  if (!selectionLocked.value && value !== currentPrompt.value) { promptState.current.value = value }
}
function changeModel(side: AgentCompareSide, modelId: string) {
  const current = props[side]
  const other = side === 'left' ? props.right : props.left
  if (selectionLocked.value || !current || modelId === current.modelId || modelId === other?.modelId || !availableModel(props.models, modelId)) { return }
  emit('modelChange', { side, modelId })
}
function run(value: string) {
  if (composerDisabled.value || !props.left || !props.right || !value.trim()) { return }
  emit('run', { prompt: value.trim(), leftModelId: props.left.modelId, rightModelId: props.right.modelId })
}
function retry(side: AgentCompareSide) {
  if (!locked.value && comparisonRetryable(props[side], props.models)) { emit('retry', side) }
}
function stop(side: AgentCompareSide) {
  if (comparisonRunning(props[side])) { emit('stop', side) }
}
</script>

<template>
  <view class="box-border grid min-h-[80vh] w-full min-w-0 grid-cols-1 grid-rows-[auto_1fr_auto] gap-3 break-all text-sm leading-[22px] text-[var(--varo-ui-text)]" :aria-label="title" :aria-busy="running">
    <view class="grid min-w-0 grid-cols-1 gap-2">
      <view class="flex min-w-0 items-center justify-between gap-2">
        <text class="min-w-0 text-lg font-semibold leading-6">
          {{ title }}
        </text>
        <view v-if="comparisonStatus" class="inline-flex flex-none items-center gap-1.5 rounded-full bg-[var(--varo-ui-primary-soft)] px-2 py-1 text-xs leading-[18px] text-[var(--varo-ui-primary-text)]" role="status">
          <view class="size-1.5 rounded-full bg-current" aria-hidden="true" />
          <text>{{ comparisonStatus }}</text>
        </view>
      </view>
      <text v-if="!validPair && !loading && !error" class="rounded-r-xl border-l-[3px] border-[var(--varo-ui-warning)] bg-[var(--varo-ui-warning-soft)] px-3 py-2 text-[var(--varo-ui-warning-text)]" role="status">
        请选择两个不同的可用模型。
      </text>
    </view>
    <view class="grid min-w-0 grid-cols-1 content-start items-start gap-3">
      <view v-for="panel in panels" :key="panel.id" class="grid min-w-0 grid-cols-1 content-start rounded-xl border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] p-3" :aria-label="panel.state.label" :data-compare-side="panel.id">
        <view class="mb-2 flex min-w-0 items-center gap-2">
          <view class="grid size-6 flex-none place-items-center rounded-lg bg-[var(--varo-ui-primary-soft)] text-base font-semibold text-[var(--varo-ui-primary-text)]">
            <text>{{ panel.mark }}</text>
          </view>
          <view class="flex min-w-0 flex-1 flex-wrap gap-x-3 font-mono text-xs leading-[18px] tabular-nums text-[var(--varo-ui-text-regular)]" data-compare-metrics="true">
            <text class="min-w-0">
              {{ panel.latencyLabel }}
            </text>
            <text class="min-w-0">
              {{ panel.costLabel }}
            </text>
          </view>
          <text class="flex-none rounded-full px-2 py-1 text-xs font-medium leading-[18px]" :class="panel.statusClass" role="status">
            {{ panel.statusLabel }}
          </text>
        </view>
        <AgentModelSelector :models="models" :model-value="panel.state.modelId" :excluded-id="panel.otherModelId" :label="panel.selectorLabel" :disabled="selectionLocked" :loading="loading" :error="error" @update:modelValue="changeModel(panel.id, $event)" />
        <text v-if="!panel.state.messages.length && !panel.hasMessage && !panel.running && !panel.error" class="mt-3 text-[var(--varo-ui-text-regular)]">
          尚无比较结果
        </text>
        <AgentCompareTranscript
          :side="panel.id"
          :state="panel.state"
          @approve="emit('approve', { side: panel.id, interruptId: $event })"
          @reject="emit('reject', { side: panel.id, interruptId: $event })"
          @retry="retry(panel.id)"
          @retryInterrupts="emit('retryInterrupts', panel.id)"
          @cancelInterrupts="emit('cancelInterrupts', panel.id)"
        />
        <view v-if="panel.error" class="mt-3 flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-r-xl border-l-[3px] border-[var(--varo-ui-warning)] bg-[var(--varo-ui-warning-soft)] px-3 py-2 text-[var(--varo-ui-warning-text)]">
          <text v-if="panel.error !== panel.snapshotError" class="min-w-0 flex-1 basis-32 whitespace-pre-wrap" role="alert" aria-role="alert">
            {{ panel.error }}
          </text>
          <text v-else class="min-w-0 flex-1 basis-32 text-xs leading-[18px]">
            停止与失败重试只影响对应侧。
          </text>
          <VButton variant="outline" tone="default" class-name="!min-h-10 !max-w-full !whitespace-normal !break-all !px-3 !py-2 !text-sm !leading-5 !shadow-none" :disabled="panel.retryDisabled" :aria-label="panel.retryLabel" @click="retry(panel.id)">
            {{ panel.retryLabel }}
          </VButton>
        </view>
        <view v-if="panel.running" class="mt-3 flex min-w-0 justify-end">
          <VButton variant="outline" tone="default" class-name="!min-h-10 !max-w-full !whitespace-normal !break-all !px-3 !py-2 !text-sm !leading-5 !shadow-none" :aria-label="panel.stopLabel" @click="stop(panel.id)">
            {{ panel.stopLabel }}
          </VButton>
        </view>
      </view>
    </view>
    <view class="sticky bottom-0 z-10 min-w-0 rounded-2xl bg-[var(--varo-ui-surface)]">
      <AgentComposer :model-value="currentPrompt" :disabled="composerDisabled" :busy="running" aria-label="共享提示词" placeholder="输入两侧共用的提示词" @update:modelValue="updatePrompt" @submit="run" />
    </view>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
