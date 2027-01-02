<script setup lang="ts">
import type { AgentAssistantContext } from './agent-assistant-sheet.types'
import type { SideQuestionAction } from './agent-side-question.types'
import { computed, onBeforeUnmount, watch } from 'wevu'
import AgentComposer from '../agent-ui/AgentComposer.vue'
import VButton from '../ui/v-button.vue'

defineOptions({ properties: { quote: { type: null, value: null }, draft: { type: null, value: '' } } })
const props = defineProps<{
  revision: number
  quote: AgentAssistantContext | null
  draft: string
  busy: boolean
  disabled: boolean
  canReset: boolean
}>()
const emit = defineEmits<{ action: [action: SideQuestionAction] }>()
const locked = computed(() => props.disabled || props.busy)
// A native tap can arrive after the editor at this index was replaced.
let revision = 0
watch(() => props.revision, (value) => {
  if (!revision && value) { revision = value }
}, { immediate: true, flush: 'sync' })
let disposed = false
onBeforeUnmount(() => { disposed = true })

function request(type: 'stop' | 'reset' | 'remove-quote') {
  if (!disposed && revision === props.revision && !props.disabled) { emit('action', { type, revision }) }
}
function edit(type: 'draft' | 'submit', value: string) {
  if (!disposed && revision === props.revision && !locked.value) { emit('action', { type, revision, value }) }
}
</script>

<template>
  <view class="box-border grid min-w-0 grid-cols-1 gap-2 px-3 pt-1 pb-[max(12px,env(safe-area-inset-bottom))]">
    <view v-if="quote" class="flex min-w-0 items-center gap-2 rounded-r-xl border-l-[3px] border-[var(--varo-agent-primary)] bg-[var(--varo-agent-primary-soft)] py-2 pr-1 pl-3" aria-label="本次引用">
      <scroll-view scroll-y class="max-h-[72px] min-w-0 flex-1 text-xs leading-[18px]">
        <text class="block break-all font-semibold text-[var(--varo-ui-primary-text)]">
          {{ quote.label }}
        </text>
        <text class="block whitespace-pre-wrap break-all">
          {{ quote.text }}
        </text>
      </scroll-view>
      <VButton class-name="!min-h-10 shrink-0 !px-2" size="sm" variant="text" :disabled="locked" aria-label="移除引用" @click="request('remove-quote')">
        移除引用
      </VButton>
    </view>
    <view v-if="busy" class="flex min-w-0 flex-wrap items-center justify-between gap-2">
      <view class="flex items-center gap-1.5 text-xs text-[var(--varo-ui-text-regular)]" role="status">
        <view class="size-1.5 rounded-full bg-[var(--varo-agent-primary)]" aria-hidden="true" />
        <text>正在回答独立提问</text>
      </view>
      <VButton variant="outline" :disabled="disabled" aria-label="停止回答" @click="request('stop')">
        停止回答
      </VButton>
    </view>
    <view v-else-if="canReset" class="flex justify-end">
      <VButton class-name="!min-h-10 !px-2 !text-[var(--varo-ui-text-regular)]" size="sm" variant="ghost" :disabled="disabled" aria-label="重置独立提问" @click="request('reset')">
        重置独立提问
      </VButton>
    </view>
    <AgentComposer
      :model-value="draft" :disabled="locked" :busy="busy" fixed :confirm-hold="false" aria-label="独立问题" placeholder="输入独立问题…"
      @update:modelValue="edit('draft', $event)" @submit="edit('submit', $event)"
    />
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
