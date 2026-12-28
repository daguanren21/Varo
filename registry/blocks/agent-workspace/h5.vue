<script setup lang="ts">
import type { AgentThreadVersion } from '@varo-ui/ai'
import type { AgentConversationMessage, AgentTask } from '../agent-ui/types'
import type {
  AgentContextSource,
  AgentRetrievalItem,
  AgentSourceReceiptItem,
  AgentWorkspacePlacement,
} from '../agent-ui/workspace-types'
import { useControllableState } from '@varo-ui/headless'
import { computed } from 'vue'
import { varoReactiveRuntime } from '../../lib/varo-primitives'
import { AgentComposer, AgentConversation } from '../agent-ui/conversation'
import {
  AgentComposerScope,
  AgentRetrievalProgress,
  AgentShell,
  AgentSourceReceipt,
  AgentTaskRunner,
  AgentThreadVersions,
} from '../agent-ui/workspace'

const props = withDefaults(
  defineProps<{
    activeVersionId?: string
    busy?: boolean
    contextUsage?: number
    disabled?: boolean
    messages?: AgentConversationMessage[]
    open?: boolean
    placement?: AgentWorkspacePlacement
    prompt?: string
    receipts?: AgentSourceReceiptItem[]
    retrieval?: AgentRetrievalItem[]
    sources?: AgentContextSource[]
    subtitle?: string
    tasks?: AgentTask[]
    title?: string
    versions?: readonly AgentThreadVersion[]
  }>(),
  {
    activeVersionId: undefined,
    busy: false,
    contextUsage: 0,
    disabled: false,
    messages: () => [],
    open: true,
    placement: 'page',
    receipts: () => [],
    retrieval: () => [],
    sources: () => [],
    subtitle: '先确认可访问来源，再提交任务',
    tasks: () => [],
    title: 'Agent 工作区',
    versions: () => [],
  },
)

const emit = defineEmits<{
  'approveTask': [task: AgentTask]
  'branchVersion': [version: AgentThreadVersion]
  'cancelTask': []
  'close': []
  'connectReceipt': [receipt: AgentSourceReceiptItem]
  'connectSource': [source: AgentContextSource]
  'openReceipt': [receipt: AgentSourceReceiptItem]
  'pinVersion': [version: AgentThreadVersion]
  'retryRetrieval': [item: AgentRetrievalItem]
  'retryTask': [task: AgentTask]
  'selectVersion': [version: AgentThreadVersion]
  'submit': [prompt: string]
  'toggleSource': [source: AgentContextSource, enabled: boolean]
  'update:prompt': [value: string]
}>()

const promptState = useControllableState<string>({
  runtime: varoReactiveRuntime,
  controlled: computed(() => props.prompt != null),
  defaultValue: '',
  value: computed(() => props.prompt ?? ''),
  onUpdate: value => emit('update:prompt', value),
})
const currentPrompt = computed(() => promptState.current.value)
const actionsDisabled = computed(() => props.disabled || props.busy)
const statusClass = computed(() => props.busy
  ? 'bg-[var(--varo-agent-primary)]'
  : 'bg-[var(--varo-agent-success)]')
const statusLabel = computed(() => props.busy ? 'Agent 正在处理' : 'Agent 已就绪')

function updatePrompt(value: string) {
  if (props.disabled || props.busy || value === currentPrompt.value) { return }
  promptState.current.value = value
}

function forwardSourceToggle(source: AgentContextSource, enabled: boolean) {
  const current = props.sources.find(item => item.id === source.id)
  if (actionsDisabled.value || !current || (current.status ?? 'available') !== 'available' || current.enabled === enabled) { return }
  emit('toggleSource', current, enabled)
}

function connectSource(source: AgentContextSource) {
  const current = props.sources.find(item => item.id === source.id)
  if (!actionsDisabled.value && current?.status === 'unavailable') { emit('connectSource', current) }
}

function retryRetrieval(item: AgentRetrievalItem) {
  const current = props.retrieval.find(entry => entry.id === item.id)
  if (!actionsDisabled.value && current?.status === 'failed' && current.retryable) { emit('retryRetrieval', current) }
}

function receiptIntent(action: 'connectReceipt' | 'openReceipt', receipt: AgentSourceReceiptItem) {
  if (actionsDisabled.value) { return }
  const current = props.receipts.find(item => item.id === receipt.id)
  if (action === 'openReceipt' && current?.status === 'read') { emit('openReceipt', current) }
  if (action === 'connectReceipt' && current?.status === 'failed') { emit('connectReceipt', current) }
}

function submit(value: string) {
  if (!actionsDisabled.value && value.trim()) { emit('submit', value.trim()) }
}
</script>

<template>
  <AgentShell
    :open="open"
    :placement="placement"
    :title="title"
    @close="emit('close')"
  >
    <section
      class="agent-workspace grid min-w-0 grid-cols-1 grid-rows-[auto_1fr_auto] gap-3 bg-[var(--varo-agent-surface)] text-sm leading-[22px] [overflow-wrap:anywhere]"
      :class="{ 'min-h-[calc(100vh-56px)]': placement === 'page' }"
      :aria-busy="busy"
      :aria-label="title"
    >
      <div class="grid min-w-0 grid-cols-1 gap-3 px-3 pt-3">
        <header class="flex min-w-0 items-center gap-2 text-xs leading-[18px]">
          <p class="m-0 min-w-0 flex-1 text-[var(--varo-agent-text)]">
            {{ subtitle }}
          </p>
          <span class="inline-flex flex-none items-center gap-1.5 rounded-full bg-[var(--varo-agent-primary-soft)] px-2 py-1 font-medium text-[var(--varo-ui-primary-text)]" role="status">
            <i class="h-1.5 w-1.5 rounded-full" :class="statusClass" aria-hidden="true" />
            {{ statusLabel }}
          </span>
        </header>
        <AgentComposerScope
          :disabled="actionsDisabled"
          :sources="sources"
          :usage-percent="contextUsage"
          @connect="connectSource"
          @toggle="forwardSourceToggle"
        />
        <AgentThreadVersions
          :active-id="activeVersionId"
          :disabled="actionsDisabled"
          :versions="versions"
          @branch="emit('branchVersion', $event)"
          @pin="emit('pinVersion', $event)"
          @select="emit('selectVersion', $event)"
        />
      </div>

      <div class="grid min-h-0 min-w-0 grid-cols-1 content-start gap-3 border-t border-[var(--varo-agent-border)] px-3 pt-3">
        <slot name="execution">
          <AgentConversation :messages="messages" />
          <AgentRetrievalProgress
            :disabled="actionsDisabled"
            :items="retrieval"
            @retry="retryRetrieval"
          />
          <AgentTaskRunner
            :busy="busy"
            :disabled="disabled"
            :tasks="tasks"
            @approve="emit('approveTask', $event)"
            @cancel="emit('cancelTask')"
            @retry="emit('retryTask', $event)"
          />
          <AgentSourceReceipt
            :disabled="actionsDisabled"
            :items="receipts"
            @connect="receiptIntent('connectReceipt', $event)"
            @open="receiptIntent('openReceipt', $event)"
          />
        </slot>
      </div>

      <footer class="min-w-0 px-3 pb-3">
        <AgentComposer
          :model-value="currentPrompt"
          :busy="busy"
          :disabled="disabled"
          @update:model-value="updatePrompt"
          @submit="submit"
        />
      </footer>
    </section>
  </AgentShell>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-agent.css';
@import '../agent-ui/agent-conversation.css';
@import '../agent-ui/agent-markdown.css';
@import '../agent-ui/agent-workspace.css';
</style>
