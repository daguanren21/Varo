<script setup lang="ts">
import type { ChatClientSnapshot } from '@tanstack/ai-client'
import type { AgentConversationEntry, AgentToolCallPreview } from '../agent-ui/types'
import type { AgentChatHistoryItem, AgentChatLayout } from './agent-chat.types'
import { useControllableState } from '@varo-ui/headless'
import { computed, nextTick, onBeforeUnmount, onMounted, onResize, onUpdated, shallowRef, useNativeInstance, watch } from 'wevu'
import { varoReactiveRuntime } from '../../lib/varo-primitives'
import AgentComposer from '../agent-ui/AgentComposer.vue'
import AgentConversation from '../agent-ui/AgentConversation.vue'
import AgentEventRenderer from '../agent-ui/AgentEventRenderer.vue'
import { agentSnapshotStatus } from '../agent-ui/presentation'
import { provideAgentToolDisclosure } from '../agent-ui/tool-disclosure'
import VButton from '../ui/v-button.vue'

// Keep an omitted native model distinct from a controlled empty string.
defineOptions({
  properties: {
    modelValue: { type: null, value: null },
  },
})

const props = withDefaults(
  defineProps<{
    busy?: boolean
    disabled?: boolean
    fixed?: boolean
    layout?: AgentChatLayout
    history?: AgentChatHistoryItem[]
    activeHistoryId?: string
    closeLabel?: string
    messages?: readonly AgentConversationEntry[]
    modelModifiers?: Record<string, boolean>
    modelValue?: string
    snapshot?: ChatClientSnapshot
    subtitle?: string
    suggestions?: string[]
    title?: string
    toolCallPreviews?: Readonly<Record<string, AgentToolCallPreview>>
  }>(),
  {
    busy: false,
    disabled: false,
    fixed: false,
    layout: 'panel',
    history: () => [],
    closeLabel: '关闭 Agent',
    messages: () => [],
    modelModifiers: () => ({}),
    snapshot: undefined,
    subtitle: '工具调用与外部操作始终可见、可确认',
    suggestions: () => [],
    title: 'Varo Agent',
  },
)

const emit = defineEmits<{
  'approve': [interruptId: string]
  'close': []
  'historySelect': [id: string]
  'newConversation': []
  'stop': []
  'reject': [interruptId: string]
  'retry': []
  'retryInterrupts': []
  'cancelInterrupts': []
  'submit': [prompt: string]
  'update:modelValue': [value: string]
}>()
const promptState = useControllableState<string>({
  runtime: varoReactiveRuntime,
  controlled: computed(() => props.modelValue != null),
  defaultValue: '',
  value: computed(() => props.modelValue ?? ''),
  onUpdate(value) {
    emit('update:modelValue', value)
  },
})
const currentPrompt = computed(() => promptState.current.value)
const statusLabel = computed(() => props.busy ? '处理中' : '就绪')
const statusClass = computed(() => props.busy
  ? 'bg-[var(--varo-agent-primary-soft)] text-[var(--varo-ui-primary-text)]'
  : 'bg-[var(--varo-agent-success-soft)] text-[var(--varo-ui-success-text)]')
const empty = computed(() => props.messages.length === 0 && (!props.snapshot || agentSnapshotStatus(props.snapshot) === 'idle'))
const contextMessages = computed(() => props.snapshot?.messages)
provideAgentToolDisclosure(() => contextMessages.value, () => props.messages, () => empty.value ? null : props.activeHistoryId)
const historyChoices = computed(() => props.history.map(item => ({
  ...item,
  active: item.id === props.activeHistoryId,
  buttonClass: item.id === props.activeHistoryId
    ? '!rounded-full !bg-[var(--varo-agent-primary-soft)] !px-3 !text-sm !text-[var(--varo-ui-primary-text)]'
    : '!rounded-full !bg-[var(--varo-agent-fill)] !px-3 !text-sm !text-[var(--varo-agent-text)]',
})))
const shellClass = computed(() => props.layout === 'page' ? 'rounded-none' : 'rounded-xl')
const shellStyle = computed(() => ({
  height: props.layout === 'page' ? 'var(--varo-agent-chat-height, 100vh)' : '72vh',
}))
const nativeInstance = useNativeInstance()
const scrollTop = shallowRef(0)
let nearBottom = true
let viewportHeight = 0
let scheduled = false
let measurementPending = false
let disposed = false

interface ChatScrollEvent {
  detail: { scrollTop: number, scrollHeight: number }
}

function trackScroll(event: ChatScrollEvent) {
  nearBottom = event.detail.scrollHeight - viewportHeight - event.detail.scrollTop <= 64
}

function measureContent() {
  if (disposed) { return }
  if (scheduled) {
    measurementPending = true
    return
  }
  scheduled = true
  void nextTick(() => {
    if (disposed) { return }
    const query = nativeInstance.createSelectorQuery()
    if (!query) { throw new Error('AgentChat requires native selector-query geometry') }
    let height = 0
    let currentTop = 0
    let contentHeight = 0
    query.select('.agent-chat__viewport').fields({ size: true, scrollOffset: true }, (rect) => {
      if (rect) {
        height = rect.height
        currentTop = rect.scrollTop
      }
    })
    query.select('.agent-chat__content').boundingClientRect((rect) => {
      if (rect) { contentHeight = rect.height }
    })
    query.exec(() => {
      scheduled = false
      if (disposed) { return }
      if (height > 0) {
        viewportHeight = height
        const bottom = Math.max(0, contentHeight - height)
        if (nearBottom && Math.abs(currentTop - bottom) > 1) { scrollTop.value = bottom }
      }
      if (measurementPending) {
        measurementPending = false
        measureContent()
      }
    })
  })
}

watch([() => props.activeHistoryId, empty], () => {
  nearBottom = true
})
onMounted(measureContent)
onUpdated(measureContent)
onResize(measureContent)
onBeforeUnmount(() => { disposed = true })

function selectHistory(id: string) {
  if (!props.disabled && !props.busy && id !== props.activeHistoryId) { emit('historySelect', id) }
}

function newConversation() {
  if (!props.disabled && !props.busy) { emit('newConversation') }
}

function stop() {
  if (props.busy) { emit('stop') }
}

function updatePrompt(value: string) {
  if (disposed || props.disabled || value === currentPrompt.value) { return }
  promptState.current.value = value
}
</script>

<template>
  <view
    class="box-border grid w-full min-w-0 grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] text-sm leading-6 text-[var(--varo-ui-text)]"
    :class="shellClass"
    :style="shellStyle"
    :data-layout="layout"
    :aria-label="title"
    :aria-busy="busy"
  >
    <view class="flex min-w-0 items-center gap-2 border-b border-[var(--varo-agent-border)] px-3.5 py-2.5">
      <view class="grid min-w-0 flex-1 grid-cols-1 gap-1">
        <view class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <text class="min-w-0 break-all text-[17px] font-semibold leading-6">
            {{ title }}
          </text>
          <view class="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium leading-[18px]" :class="statusClass" role="status">
            <view class="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
            <text>{{ statusLabel }}</text>
          </view>
        </view>
        <text v-if="subtitle" class="block break-all text-xs leading-[18px] text-[var(--varo-agent-text)]">
          {{ subtitle }}
        </text>
      </view>
      <VButton tone="default" variant="ghost" class-name="!min-h-11 !rounded-lg !px-3 !text-sm !shadow-none" :aria-label="closeLabel" @click="emit('close')">
        关闭
      </VButton>
    </view>

    <scroll-view class="agent-chat__viewport box-border h-full min-h-0 w-full min-w-0" scroll-y :scroll-top="scrollTop" :scroll-with-animation="false" @scroll="trackScroll">
      <view class="agent-chat__content box-border grid w-full min-w-0 grid-cols-1 gap-3.5 p-3">
        <scroll-view scroll-x class="w-full min-w-0" aria-label="会话历史">
          <view class="inline-flex items-center gap-2 whitespace-nowrap">
            <VButton class="shrink-0" class-name="!rounded-full !bg-[var(--varo-agent-primary-soft)] !px-3 !text-sm !text-[var(--varo-ui-primary-text)]" variant="ghost" :disabled="disabled || busy" @click="newConversation">
              新建会话
            </VButton>
            <VButton v-for="item in historyChoices" :key="item.id" class="shrink-0" :class-name="item.buttonClass" variant="ghost" :aria-pressed="item.active" :aria-label="item.title" :disabled="disabled || busy" @click="selectHistory(item.id)">
              <text class="block max-w-40 truncate">
                {{ item.title }}
              </text>
            </VButton>
          </view>
        </scroll-view>
        <slot name="context" />
        <view v-if="empty" class="mx-auto box-border grid max-w-72 justify-items-center gap-2 px-3 py-8 text-center" data-chat-state="empty">
          <text class="text-[17px] font-semibold leading-6">
            有什么可以帮你？
          </text>
          <text class="text-sm leading-[22px] text-[var(--varo-agent-text)]">
            输入问题，或选择下方建议开始新的对话。
          </text>
        </view>
        <AgentConversation :messages="messages" :context-messages="contextMessages" :tool-call-previews="toolCallPreviews" />
        <AgentEventRenderer
          v-if="snapshot && agentSnapshotStatus(snapshot) !== 'idle'"
          :snapshot="snapshot"
          :tool-call-previews="toolCallPreviews"
          @approve="emit('approve', $event)"
          @reject="emit('reject', $event)"
          @retry="emit('retry')"
          @retryInterrupts="emit('retryInterrupts')"
          @cancelInterrupts="emit('cancelInterrupts')"
        >
          <template #actions>
            <slot name="actions" />
          </template>
        </AgentEventRenderer>
        <slot />
      </view>
    </scroll-view>

    <view class="box-border w-full min-w-0 px-3 pt-2 pb-[max(env(safe-area-inset-bottom),12px)]">
      <view v-if="busy" class="mb-2 flex justify-end">
        <VButton variant="outline" aria-label="停止生成" @click="stop">
          停止生成
        </VButton>
      </view>
      <AgentComposer :model-value="currentPrompt" :busy="busy" :disabled="disabled" :fixed="fixed" :suggestions="suggestions" aria-label="消息内容" placeholder="给 Agent 发送消息…" @update:modelValue="updatePrompt" @submit="emit('submit', $event)" />
    </view>
  </view>
</template>

<json lang="jsonc">
{
  "component": true,
  "styleIsolation": "apply-shared"
}
</json>
