<script setup lang="ts">
import AgentAssistantSheet from '../components/blocks/agent-assistant-sheet.vue'
import AgentChat from '../components/blocks/agent-chat.vue'
import { VButton } from '../components/ui/button'
import { VInput } from '../components/ui/input'
import AgentScenario from './AgentScenario.vue'
import { useChatBlocksDemo } from './useChatBlocksDemo'

const { activeHistoryId, busy, cancelInterrupts, chatVisible, close, closeChat, context, diagnostic, disabled, draft, expanded, fail, history, insert, inserted, layout, messages, newConversation, open, prompt, quote, removeContext, retry, retryInterrupts, selectedResponse, selectHistory, send, snapshot, stop } = useChatBlocksDemo()
</script>

<template>
  <section id="chat-blocks-demo" class="mx-auto box-border grid w-full max-w-3xl min-w-0 grid-cols-1 gap-3 p-3 text-[var(--varo-ui-text)]" aria-label="Chat Blocks 演示">
    <AgentScenario title="对话与上下文助手">
      <p class="m-0">
        停止会中止本地生成；插入只修改草稿，不会发送。
      </p>
      <div class="flex flex-wrap gap-2">
        <VButton variant="outline" @click="layout = layout === 'panel' ? 'page' : 'panel'">
          切换页面布局
        </VButton>
        <VButton variant="outline" @click="disabled = !disabled">
          {{ disabled ? '启用输入' : '禁用输入' }}
        </VButton>
        <VButton variant="outline" :disabled="disabled" @click="fail">
          演示错误
        </VButton>
      </div>
      <output class="min-w-0 break-all rounded-lg bg-[var(--varo-ui-surface-muted)] p-3 font-mono text-xs leading-5" data-chat-demo="state">{{ diagnostic }}</output>
      <pre class="m-0 min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]" data-chat-demo="draft">{{ draft }}</pre>
    </AgentScenario>
    <AgentChat v-if="chatVisible && !open" v-model="prompt" title="本地写作会话" :layout="layout" :busy="busy" :disabled="disabled" :history="history" :active-history-id="activeHistoryId" :messages="messages" :snapshot="snapshot" :suggestions="['写一段建议']" @submit="send" @stop="stop" @close="closeChat" @history-select="selectHistory" @new-conversation="newConversation" @retry="retry" @retry-interrupts="retryInterrupts" @cancel-interrupts="cancelInterrupts" />
    <div v-if="chatVisible && !open && selectedResponse" class="flex min-w-0 items-center justify-end gap-2">
      <span v-if="inserted" class="text-sm font-medium text-[var(--varo-ui-success-text)]" role="status">已插入草稿</span>
      <VButton v-else variant="outline" :disabled="disabled" @click="insert(selectedResponse)">
        插入到草稿
      </VButton>
    </div>
    <VButton v-if="!chatVisible && !open" variant="outline" @click="chatVisible = true">
      打开会话
    </VButton>
    <section class="grid min-w-0 grid-cols-1 gap-3 rounded-[14px] bg-[var(--varo-ui-surface)] p-3" aria-label="写作草稿">
      <p class="m-0 border-l-[3px] border-[var(--varo-agent-primary)] pl-3 text-sm leading-[22px]">
        把复杂任务拆成可以确认的小步骤，保留用户的决定权。
      </p>
      <div class="flex min-w-0 flex-wrap items-center gap-2">
        <VButton variant="outline" :disabled="disabled" @click="quote(false)">
          引用此段
        </VButton>
        <VButton variant="outline" :disabled="disabled" @click="quote(true)">
          引用长段落
        </VButton>
        <AgentAssistantSheet v-model="prompt" v-model:open="open" v-model:expanded="expanded" inline-entry :busy="busy" :disabled="disabled" :context="context" :history="history" :active-history-id="activeHistoryId" :messages="messages" :snapshot="snapshot" :selected-response="selectedResponse" :inserted="inserted" :suggestions="['写一段建议']" @submit="send" @stop="stop" @close="close" @history-select="selectHistory" @new-conversation="newConversation" @remove-context="removeContext" @insert="insert" @retry="retry" @retry-interrupts="retryInterrupts" @cancel-interrupts="cancelInterrupts" />
      </div>
      <VInput v-model:value="draft" type="textarea" label="草稿" aria-label="草稿" :rows="4" />
    </section>
  </section>
</template>
