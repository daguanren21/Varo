<script setup lang="ts">
import type { ChatClientSnapshot } from '@tanstack/ai-client'
import type { AgentConversationEntry } from '../agent-ui/types'
import type { AgentChatHistoryItem, AgentChatLayout } from './agent-chat.types'
import { useControllableState } from '@varo-ui/headless'
import { computed, onBeforeUnmount, onMounted, onUpdated, useTemplateRef, watch } from 'vue'
import { varoReactiveRuntime } from '../../lib/varo-primitives'
import {
  AgentComposer,
  AgentConversation,
  AgentEventRenderer,
} from '../agent-ui/conversation'
import { agentSnapshotStatus } from '../agent-ui/presentation'
import { VButton } from '../ui/button'

const props = withDefaults(
  defineProps<{
    busy?: boolean
    disabled?: boolean
    layout?: AgentChatLayout
    history?: AgentChatHistoryItem[]
    activeHistoryId?: string
    closeLabel?: string
    messages?: readonly AgentConversationEntry[]
    modelValue?: string
    snapshot?: ChatClientSnapshot
    subtitle?: string
    suggestions?: string[]
    title?: string
  }>(),
  {
    busy: false,
    disabled: false,
    layout: 'panel',
    history: () => [],
    closeLabel: '关闭 Agent',
    messages: () => [],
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
  onUpdate: value => emit('update:modelValue', value),
})
const prompt = computed(() => promptState.current.value)
const statusLabel = computed(() => props.busy ? '处理中' : '就绪')
const empty = computed(() => props.messages.length === 0 && (!props.snapshot || agentSnapshotStatus(props.snapshot) === 'idle'))
const historyChoices = computed(() => props.history.map(item => ({
  ...item,
  active: item.id === props.activeHistoryId,
})))
const shellStyle = computed(() => ({
  height: props.layout === 'page' ? 'var(--varo-agent-chat-height, 100dvh)' : 'min(80dvh, 720px)',
}))
const viewport = useTemplateRef<HTMLElement>('viewport')
const content = useTemplateRef<HTMLElement>('content')
let nearBottom = true
let resizeObserver: ResizeObserver | undefined

function trackScroll() {
  const element = viewport.value
  if (element) { nearBottom = element.scrollHeight - element.clientHeight - element.scrollTop <= 64 }
}

function followContent() {
  const element = viewport.value
  if (element && nearBottom) { element.scrollTop = Math.max(0, element.scrollHeight - element.clientHeight) }
}

watch([() => props.activeHistoryId, empty], () => {
  nearBottom = true
  followContent()
}, { flush: 'post' })
onMounted(() => {
  followContent()
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(followContent)
    if (content.value) { resizeObserver.observe(content.value) }
    if (viewport.value) { resizeObserver.observe(viewport.value) }
  }
})
onUpdated(followContent)
onBeforeUnmount(() => resizeObserver?.disconnect())

function updatePrompt(value: string) {
  if (props.disabled || props.busy || value === prompt.value) { return }
  promptState.current.value = value
}

function selectHistory(id: string) {
  if (!props.disabled && !props.busy && id !== props.activeHistoryId) { emit('historySelect', id) }
}

function newConversation() {
  if (!props.disabled && !props.busy) { emit('newConversation') }
}

function stop() {
  if (props.busy) { emit('stop') }
}
</script>

<template>
  <section
    class="box-border grid w-full min-w-0 grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] text-sm leading-6 text-[var(--varo-ui-text)]"
    :class="layout === 'page' ? 'rounded-none' : 'rounded-xl'"
    :style="shellStyle"
    :data-layout="layout"
    :aria-label="title"
    :aria-busy="busy"
  >
    <header class="flex min-w-0 items-center gap-2 border-b border-[var(--varo-agent-border)] px-3.5 py-2.5 sm:px-5">
      <div class="grid min-w-0 flex-1 grid-cols-1 gap-1">
        <div class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <h2 class="m-0 min-w-0 text-[17px] font-semibold leading-6 [overflow-wrap:anywhere]">
            {{ title }}
          </h2>
          <span class="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium leading-[18px]" :class="busy ? 'bg-[var(--varo-agent-primary-soft)] text-[var(--varo-ui-primary-text)]' : 'bg-[var(--varo-agent-success-soft)] text-[var(--varo-ui-success-text)]'" role="status">
            <i class="size-1.5 rounded-full bg-current" aria-hidden="true" />
            {{ statusLabel }}
          </span>
        </div>
        <p v-if="subtitle" class="m-0 text-xs leading-[18px] text-[var(--varo-agent-text)] [overflow-wrap:anywhere]">
          {{ subtitle }}
        </p>
      </div>
      <VButton tone="default" variant="ghost" class="!min-h-11 !flex-none !rounded-lg !px-3 !text-sm !shadow-none" :aria-label="closeLabel" @click="emit('close')">
        关闭
      </VButton>
    </header>

    <div ref="viewport" class="agent-chat__viewport min-h-0 min-w-0 overflow-y-auto [overflow-anchor:none]" @scroll="trackScroll">
      <div ref="content" class="agent-chat__content grid min-w-0 grid-cols-1 content-start gap-3.5 p-3 sm:p-5">
        <nav class="flex min-w-0 items-center gap-2 overflow-x-auto overscroll-x-contain py-0.5" aria-label="会话历史">
          <VButton variant="ghost" class="!shrink-0 !rounded-full !bg-[var(--varo-agent-primary-soft)] !px-3 !text-sm !text-[var(--varo-ui-primary-text)]" :disabled="disabled || busy" @click="newConversation">
            新建会话
          </VButton>
          <VButton v-for="item in historyChoices" :key="item.id" class="!shrink-0 !rounded-full !px-3 !text-sm" :class="item.active ? '!bg-[var(--varo-agent-primary-soft)] !text-[var(--varo-ui-primary-text)]' : '!bg-[var(--varo-agent-fill)] !text-[var(--varo-agent-text)]'" variant="ghost" :aria-pressed="item.active" :aria-label="item.title" :disabled="disabled || busy" @click="selectHistory(item.id)">
            <span class="max-w-40 truncate">{{ item.title }}</span>
          </VButton>
        </nav>
        <slot name="context" />
        <div v-if="empty" class="mx-auto grid max-w-72 justify-items-center gap-2 px-3 py-8 text-center" data-chat-state="empty">
          <h3 class="m-0 text-[17px] font-semibold leading-6">
            有什么可以帮你？
          </h3>
          <p class="m-0 text-sm leading-[22px] text-[var(--varo-agent-text)]">
            输入问题，或选择下方建议开始新的对话。
          </p>
        </div>
        <AgentConversation :messages="messages" :context-messages="snapshot?.messages" />
        <AgentEventRenderer
          v-if="snapshot && agentSnapshotStatus(snapshot) !== 'idle'"
          :snapshot="snapshot"
          @approve="emit('approve', $event)"
          @reject="emit('reject', $event)"
          @retry="emit('retry')"
          @retry-interrupts="emit('retryInterrupts')"
          @cancel-interrupts="emit('cancelInterrupts')"
        >
          <template v-if="$slots.actions" #actions>
            <slot name="actions" />
          </template>
        </AgentEventRenderer>
        <slot />
      </div>
    </div>

    <footer class="min-w-0 px-3 pt-2 pb-3 sm:px-5 sm:pb-5">
      <div v-if="busy" class="mb-2 flex justify-end">
        <VButton variant="outline" aria-label="停止生成" @click="stop">
          停止生成
        </VButton>
      </div>
      <AgentComposer :model-value="prompt" :busy="busy" :disabled="disabled" :suggestions="suggestions" aria-label="消息内容" placeholder="给 Agent 发送消息…" @update:model-value="updatePrompt" @submit="emit('submit', $event)" />
    </footer>
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-agent.css';
@import '../agent-ui/agent-conversation.css';
@import '../agent-ui/agent-markdown.css';
@import '../../styles/varo-button.css';
</style>
