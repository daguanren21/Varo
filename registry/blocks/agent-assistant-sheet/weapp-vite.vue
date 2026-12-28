<script setup lang="ts">
import type { ChatClientSnapshot } from '@tanstack/ai-client'
import type { AgentConversationEntry, AgentToolCallPreview } from '../agent-ui/types'
import type { AgentAssistantContext, AgentAssistantResponse } from './agent-assistant-sheet.types'
import type { AgentChatHistoryItem } from './agent-chat.types'
import { useControllableState } from '@varo-ui/headless'
import { computed } from 'wevu'
import { varoReactiveRuntime } from '../../lib/varo-primitives'
import VButton from '../ui/v-button.vue'
import VDrawer from '../ui/v-drawer.vue'
import AgentChat from './agent-chat.vue'

defineOptions({
  properties: {
    open: { type: null, value: null },
    expanded: { type: null, value: null },
    modelValue: { type: null, value: null },
  },
})
const props = withDefaults(defineProps<{
  activeHistoryId?: string
  busy?: boolean
  context?: AgentAssistantContext
  disabled?: boolean
  entryLabel?: string
  expanded?: boolean
  history?: AgentChatHistoryItem[]
  inlineEntry?: boolean
  isolated?: boolean
  messages?: readonly AgentConversationEntry[]
  modelValue?: string
  open?: boolean
  inserted?: boolean
  selectedResponse?: AgentAssistantResponse
  snapshot?: ChatClientSnapshot
  suggestions?: string[]
  title?: string
  toolCallPreviews?: Readonly<Record<string, AgentToolCallPreview>>
}>(), {
  busy: false,
  disabled: false,
  entryLabel: '打开助手',
  history: () => [],
  messages: () => [],
  suggestions: () => [],
  title: '写作助手',
})
const emit = defineEmits<{
  'approve': [interruptId: string]
  'close': []
  'historySelect': [id: string]
  'insert': [response: AgentAssistantResponse]
  'newConversation': []
  'reject': [interruptId: string]
  'removeContext': [context: AgentAssistantContext]
  'retry': []
  'retryInterrupts': []
  'cancelInterrupts': []
  'stop': []
  'submit': [prompt: string]
  'update:expanded': [expanded: boolean]
  'update:modelValue': [value: string]
  'update:open': [open: boolean]
}>()
const openState = useControllableState<boolean>({
  runtime: varoReactiveRuntime,
  controlled: computed(() => props.open != null),
  defaultValue: false,
  value: computed(() => props.open ?? false),
  onUpdate: value => emit('update:open', value),
})
const expandedState = useControllableState<boolean>({
  runtime: varoReactiveRuntime,
  controlled: computed(() => props.expanded != null),
  defaultValue: false,
  value: computed(() => props.expanded ?? false),
  onUpdate: value => emit('update:expanded', value),
})
const promptState = useControllableState<string>({
  runtime: varoReactiveRuntime,
  controlled: computed(() => props.modelValue != null),
  defaultValue: '',
  value: computed(() => props.modelValue ?? ''),
  onUpdate: value => emit('update:modelValue', value),
})
const currentOpen = computed(() => openState.current.value)
const currentExpanded = computed(() => expandedState.current.value)
const currentPrompt = computed(() => promptState.current.value)
const modeLabel = computed(() => currentExpanded.value ? '返回助手面板' : '展开助手')
const sheetStyle = computed(() => ({ height: currentExpanded.value ? '88vh' : '78vh' }))
const entryClass = computed(() => props.inlineEntry || props.isolated ? '' : '!fixed bottom-[calc(env(safe-area-inset-bottom)+16px)] right-4 z-50')
const insertLabel = computed(() => props.inserted && props.selectedResponse ? '已插入草稿' : '插入到草稿')
const canInsert = computed(() => !props.isolated && !props.inserted && !props.disabled && !props.busy && Boolean(props.selectedResponse?.content.trim()))

function updateOpen(value: boolean) {
  if (value === currentOpen.value || (value && props.disabled)) { return }
  openState.current.value = value
  if (!value) { emit('close') }
}

function toggleExpanded() {
  if (!props.disabled || currentExpanded.value) { expandedState.current.value = !currentExpanded.value }
}

function updatePrompt(value: string) {
  if (props.isolated || props.disabled || value === currentPrompt.value) { return }
  promptState.current.value = value
}

function removeContext() {
  if (props.context && !props.disabled) { emit('removeContext', props.context) }
}

function insert() {
  if (canInsert.value && props.selectedResponse) { emit('insert', props.selectedResponse) }
}
</script>

<template>
  <VButton v-if="!currentOpen" :block="inlineEntry" :class-name="entryClass" :disabled="disabled" :aria-label="entryLabel" @click="updateOpen(true)">
    {{ entryLabel }}
  </VButton>
  <VDrawer v-else class-name="agent-assistant-sheet" :open="currentOpen" :aria-label="title" placement="bottom" :round="!currentExpanded" @update:open="updateOpen">
    <slot v-if="isolated" name="isolated" />
    <view v-else class="box-border grid min-h-0 w-full min-w-0 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] overflow-hidden pt-[env(safe-area-inset-top)]" :style="sheetStyle" :aria-label="title" :data-expanded="currentExpanded">
      <view class="relative flex flex-wrap items-center justify-between gap-2 border-b border-[var(--varo-ui-border-lighter)] px-3 pt-3 pb-2">
        <view v-if="!currentExpanded" class="absolute top-1 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full bg-[var(--varo-agent-border-strong)]" aria-hidden="true" />
        <VButton variant="ghost" :disabled="disabled && !currentExpanded" @click="toggleExpanded">
          {{ modeLabel }}
        </VButton>
        <VButton class-name="agent-workbench-action" :disabled="!canInsert" :aria-label="insertLabel" @click="insert">
          {{ insertLabel }}
        </VButton>
      </view>
      <view class="h-full min-h-0 min-w-0 [--varo-agent-chat-height:100%]">
        <AgentChat class="block h-full min-h-0 min-w-0" :model-value="currentPrompt" fixed layout="page" close-label="关闭助手" :title="title" subtitle="只使用你明确引用的上下文；回答由应用决定是否插入。" :busy="busy" :disabled="disabled" :history="history" :active-history-id="activeHistoryId" :messages="messages" :snapshot="snapshot" :tool-call-previews="toolCallPreviews" :suggestions="suggestions" @update:modelValue="updatePrompt" @close="updateOpen(false)" @submit="emit('submit', $event)" @stop="emit('stop')" @historySelect="emit('historySelect', $event)" @newConversation="emit('newConversation')" @approve="emit('approve', $event)" @reject="emit('reject', $event)" @retry="emit('retry')" @retryInterrupts="emit('retryInterrupts')" @cancelInterrupts="emit('cancelInterrupts')">
          <template #context>
            <view v-if="context" class="grid min-w-0 grid-cols-1 gap-1 rounded-r-xl border-l-[3px] border-[var(--varo-agent-primary)] bg-[var(--varo-agent-primary-soft)] px-3 pt-1 pb-3" aria-label="引用上下文">
              <view class="flex items-center justify-between gap-2">
                <text class="min-w-0 flex-1 break-all font-semibold text-[var(--varo-ui-primary-text)]">
                  {{ context.label }}
                </text>
                <VButton class="shrink-0" variant="ghost" :disabled="disabled" aria-label="移除引用" @click="removeContext">
                  移除引用
                </VButton>
              </view>
              <scroll-view scroll-y class="max-h-24 min-w-0">
                <text class="whitespace-pre-wrap break-all">
                  {{ context.text }}
                </text>
              </scroll-view>
            </view>
          </template>
          <template #actions>
            <slot name="actions" />
          </template>
        </AgentChat>
      </view>
    </view>
  </VDrawer>
</template>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>
