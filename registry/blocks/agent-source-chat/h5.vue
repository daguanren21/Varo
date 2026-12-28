<script setup lang="ts">
import type { AgentCitationItem } from '../agent-ui/advanced-types'
import type { AgentConversationMessage } from '../agent-ui/types'
import type { AgentContextSource, AgentRetrievalItem, AgentSourceReceiptItem } from '../agent-ui/workspace-types'
import type { AgentSourceChatResponseState, AgentSourceChatTicketIntent } from './agent-source-chat.types'
import { useControllableState } from '@varo-ui/headless'
import { computed } from 'vue'
import { varoReactiveRuntime } from '../../lib/varo-primitives'
import { AgentCitations } from '../agent-ui/advanced'
import { AgentComposerScope, AgentRetrievalProgress, AgentSourceReceipt } from '../agent-ui/workspace'
import { VButton } from '../ui/button'
import AgentChat from './agent-chat.vue'
import { sourceChatResponses } from './agent-source-chat.types'

const props = withDefaults(defineProps<{
  busy?: boolean
  citations?: AgentCitationItem[]
  contextUsage?: number
  disabled?: boolean
  messages?: AgentConversationMessage[]
  modelValue?: string
  receipts?: AgentSourceReceiptItem[]
  responseDetail?: string
  responseState?: AgentSourceChatResponseState
  retrieval?: AgentRetrievalItem[]
  sources?: AgentContextSource[]
  suggestions?: string[]
  ticket?: AgentSourceChatTicketIntent
  title?: string
}>(), {
  busy: false,
  citations: () => [],
  contextUsage: 0,
  disabled: false,
  messages: () => [],
  receipts: () => [],
  responseDetail: '',
  responseState: 'idle',
  retrieval: () => [],
  sources: () => [],
  suggestions: () => [],
  title: '知识来源对话',
})
const emit = defineEmits<{
  'close': []
  'connectReceipt': [receipt: AgentSourceReceiptItem]
  'connectSource': [source: AgentContextSource]
  'createTicket': [intent: AgentSourceChatTicketIntent]
  'newConversation': []
  'openCitation': [citation: AgentCitationItem]
  'openReceipt': [receipt: AgentSourceReceiptItem]
  'retryRetrieval': [item: AgentRetrievalItem]
  'stop': []
  'submit': [prompt: string]
  'toggleSource': [source: AgentContextSource, enabled: boolean]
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
const isBusy = computed(() => props.busy || props.responseState === 'retrieving')
const locked = computed(() => props.disabled || isBusy.value)
const hasScope = computed(() => props.sources.some(source => source.enabled && (source.status ?? 'available') === 'available'))
const chatDisabled = computed(() => props.disabled || !hasScope.value)
const blockedReason = computed(() => props.disabled
  ? '操作已禁用；来源与回执仍可核对。'
  : !hasScope.value
      ? '请先连接并启用至少一个可用来源；当前不能发送问题。'
      : isBusy.value ? '正在检索；暂不能修改范围或提交新问题，可以停止。' : '')
const response = computed(() => sourceChatResponses[props.responseState])
const responseRole = computed(() => props.responseState === 'failed' ? 'alert' : 'status')
const canCreateTicket = computed(() => !locked.value && Boolean(props.ticket?.question.trim())
  && props.ticket?.reason === props.responseState
  && (props.responseState === 'empty' || props.responseState === 'out-of-scope' || props.responseState === 'failed'))

const scopeClass = computed(() => hasScope.value
  ? 'border-[var(--varo-ui-primary)] bg-[var(--varo-ui-primary-soft)] text-[var(--varo-ui-primary-text)]'
  : 'border-[var(--varo-ui-warning)] bg-[var(--varo-ui-warning-soft)] text-[var(--varo-ui-warning-text)]')
const evidenceClass = String.raw`
  [&_.agent-composer-scope]:!rounded-none [&_.agent-composer-scope]:!border-0 [&_.agent-composer-scope]:!bg-transparent [&_.agent-composer-scope]:!text-inherit
  [&_.agent-composer-scope_.agent-workspace-card\_\_body]:!text-[var(--varo-ui-text)] [&_.agent-workspace-card\_\_chip]:!text-xs
  [&_.agent-composer-scope_.agent-workspace-card\_\_heading_strong]:!text-base [&_.agent-composer-scope_.agent-workspace-card\_\_heading_strong]:!text-inherit
  [&_.agent-composer-scope\_\_meter]:!grid-cols-[auto_minmax(0,1fr)] [&_.agent-composer-scope\_\_meter]:!items-center [&_.agent-composer-scope\_\_meter]:!px-3 [&_.agent-composer-scope\_\_meter]:!py-2
  [&_.agent-workspace-card\_\_header]:!min-h-0 [&_.agent-workspace-card\_\_header]:!border-0 [&_.agent-workspace-card\_\_header]:!px-3 [&_.agent-workspace-card\_\_header]:!py-2
  [&_.agent-workspace-card\_\_heading]:!flex [&_.agent-workspace-card\_\_heading]:!flex-wrap [&_.agent-workspace-card\_\_heading]:!items-baseline [&_.agent-workspace-card\_\_heading]:!gap-x-2
  [&_.agent-workspace-card\_\_heading_small]:!text-xs [&_.agent-workspace-card\_\_detail]:!text-xs [&_.agent-workspace-card\_\_count]:!text-xs
  [&_.agent-workspace-card\_\_body]:!grid-cols-1 [&_.agent-workspace-card\_\_body]:!px-1 [&_.agent-workspace-card\_\_body]:!pt-0 [&_.agent-workspace-card\_\_body]:!pb-1
  [&_.agent-workspace-card\_\_row]:!min-h-0 [&_.agent-workspace-card\_\_row]:!gap-2 [&_.agent-workspace-card\_\_row]:!px-2 [&_.agent-workspace-card\_\_row]:!py-1
  [&_.agent-workspace-card\_\_copy]:!grid-cols-1 [&_.agent-workspace-card\_\_copy_strong]:!whitespace-normal [&_.agent-workspace-card\_\_copy_strong]:!text-sm
  [&_.agent-workspace-card\_\_row-main]:!flex-wrap [&_.agent-workspace-card\_\_action]:!min-h-10 [&_.agent-workspace-card\_\_action]:!text-sm [&_.agent-workspace-card\_\_action--primary]:!text-[var(--varo-ui-primary-text)]
  [&_.agent-retrieval]:!rounded-none [&_.agent-retrieval]:!border-0 [&_.agent-source-receipt]:!rounded-none [&_.agent-source-receipt]:!border-0
  [&_.agent-citations]:!rounded-none [&_.agent-citations]:!border-0 [&_.agent-citations\_\_copy_strong]:!whitespace-normal [&_.agent-citations\_\_copy_small]:!whitespace-normal
`

function updatePrompt(value: string) {
  if (!chatDisabled.value && value !== prompt.value) { promptState.current.value = value }
}
function submit(value: string) {
  const question = value.trim()
  if (!locked.value && hasScope.value && question) { emit('submit', question) }
}
function toggleSource(source: AgentContextSource, enabled: boolean) {
  const current = props.sources.find(item => item.id === source.id)
  if (!locked.value && current && (current.status ?? 'available') === 'available' && current.enabled !== enabled) {
    emit('toggleSource', current, enabled)
  }
}
function connectSource(source: AgentContextSource) {
  const current = props.sources.find(item => item.id === source.id)
  if (!locked.value && current?.status === 'unavailable') { emit('connectSource', current) }
}
function retryRetrieval(item: AgentRetrievalItem) {
  const current = props.retrieval.find(entry => entry.id === item.id)
  if (!locked.value && current?.status === 'failed' && current.retryable) { emit('retryRetrieval', current) }
}
function openReceipt(item: AgentSourceReceiptItem) {
  const current = props.receipts.find(entry => entry.id === item.id)
  if (!locked.value && current?.status === 'read') { emit('openReceipt', current) }
}
function connectReceipt(item: AgentSourceReceiptItem) {
  const current = props.receipts.find(entry => entry.id === item.id)
  if (!locked.value && current?.status === 'failed') { emit('connectReceipt', current) }
}
function openCitation(item: AgentCitationItem) {
  const current = props.citations.find(entry => entry.id === item.id)
  if (!locked.value && current) { emit('openCitation', current) }
}
function createTicket() {
  if (canCreateTicket.value && props.ticket) { emit('createTicket', props.ticket) }
}
function newConversation() {
  if (!locked.value && (prompt.value || props.messages.length || props.responseState !== 'idle' || props.retrieval.length || props.receipts.length || props.citations.length)) {
    emit('newConversation')
  }
}
function stop() {
  if (isBusy.value) { emit('stop') }
}
</script>

<template>
  <section class="box-border grid w-full min-w-0 grid-cols-1 gap-3 text-sm leading-[22px] text-[var(--varo-ui-text)] [overflow-wrap:anywhere]" :aria-label="title" :aria-busy="isBusy">
    <div class="grid min-w-0 grid-cols-1 gap-3" :class="evidenceClass">
      <div class="min-w-0 overflow-hidden rounded-r-xl border-l-[3px]" :class="scopeClass">
        <AgentComposerScope :sources="sources" :disabled="locked" :usage-percent="contextUsage" title="知识来源范围" @toggle="toggleSource" @connect="connectSource" />
      </div>
      <div class="grid min-w-0 grid-cols-1 overflow-hidden rounded-xl border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)]">
        <div class="grid min-w-0 grid-cols-1 gap-1 px-3 py-2">
          <div class="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <div class="grid min-w-0 flex-1 basis-36 grid-cols-1 gap-1" :role="responseRole" :data-source-response="responseState">
              <strong class="flex min-w-0 items-center gap-2 text-base font-semibold leading-[22px]" :class="response.tone">
                <span class="size-1.5 flex-none rounded-full bg-current" aria-hidden="true" />
                {{ response.label }}
              </strong>
              <p v-if="responseDetail" class="m-0 min-w-0 whitespace-pre-wrap text-xs leading-[18px] text-[var(--varo-ui-text-regular)]">
                {{ responseDetail }}
              </p>
              <p v-if="blockedReason" class="m-0 text-xs leading-[18px] text-[var(--varo-ui-text-regular)]">
                {{ blockedReason }}
              </p>
            </div>
            <VButton tone="default" variant="outline" class="!min-h-10 !shrink-0 !px-3 !text-sm !shadow-none" :disabled="!canCreateTicket" aria-label="创建工单" @click="createTicket">
              创建工单
            </VButton>
          </div>
          <p v-if="canCreateTicket" class="m-0 text-xs leading-[18px] text-[var(--varo-ui-text-regular)]">
            仅在应用允许转交时可用；点击只请求创建工单，不代表工单已创建。
          </p>
        </div>
        <div v-if="retrieval.length" class="min-w-0 border-t border-[var(--varo-ui-border-lighter)]">
          <AgentRetrievalProgress :items="retrieval" :disabled="locked" @retry="retryRetrieval" />
        </div>
        <div v-if="receipts.length" class="min-w-0 border-t border-[var(--varo-ui-border-lighter)]">
          <AgentSourceReceipt :items="receipts" :disabled="locked" @open="openReceipt" @connect="connectReceipt" />
        </div>
        <div v-if="citations.length" class="min-w-0 border-t border-[var(--varo-ui-border-lighter)]">
          <AgentCitations :items="citations" :disabled="locked" default-open title="回答引用" @open="openCitation" />
        </div>
      </div>
    </div>
    <div class="min-w-0 overflow-hidden rounded-xl [--varo-agent-chat-height:clamp(360px,52dvh,600px)]">
      <AgentChat layout="page" :model-value="prompt" :busy="isBusy" :disabled="chatDisabled" :messages="messages" :suggestions="suggestions" :title="title" subtitle="" @update:model-value="updatePrompt" @submit="submit" @stop="stop" @close="emit('close')" @new-conversation="newConversation" />
    </div>
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-agent.css';
@import '../agent-ui/agent-conversation.css';
@import '../agent-ui/agent-markdown.css';
@import '../../styles/varo-button.css';
@import '../agent-ui/agent-workspace.css';
@import '../../styles/varo-icon.css';
@import '../../styles/varo-file-type.css';
@import '../agent-ui/agent-advanced.css';
@import '../agent-ui/agent-artifact.css';
</style>
