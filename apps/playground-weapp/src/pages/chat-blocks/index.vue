<script setup lang="ts">
import AgentScenario from '../../components/AgentScenario.vue'
import AgentAssistantSheet from '../../components/blocks/agent-assistant-sheet.vue'
import AgentChat from '../../components/blocks/agent-chat.vue'
import VButton from '../../components/ui/v-button.vue'
import VInput from '../../components/ui/v-input.vue'
import { useChatBlocksDemo } from './useChatBlocksDemo'

const { activeHistoryId, busy, cancelInterrupts, chatVisible, close, closeChat, context, diagnostic, disabled, disabledLabel, draft, expanded, fail, history, insert, inserted, layout, messages, newConversation, open, prompt, quote, removeContext, retry, retryInterrupts, selectedResponse, selectHistory, send, snapshot, stop, toolCallPreviews } = useChatBlocksDemo()

function toggleLayout() {
  layout.value = layout.value === 'panel' ? 'page' : 'panel'
}
</script>

<template>
  <view class="box-border grid min-h-screen w-full min-w-0 grid-cols-1 content-start gap-3 bg-[var(--varo-ui-bg)] p-3 pb-[calc(env(safe-area-inset-bottom)+24px)] text-[var(--varo-ui-text)]" aria-label="Chat Blocks 演示">
    <AgentScenario title="对话与上下文助手">
      <text>停止会中止本地生成；插入只修改草稿，不会发送。</text>
      <view class="flex flex-wrap gap-2">
        <VButton variant="outline" @click="toggleLayout">
          切换页面布局
        </VButton>
        <VButton variant="outline" @click="disabled = !disabled">
          {{ disabledLabel }}
        </VButton>
        <VButton variant="outline" :disabled="disabled" @click="fail">
          演示错误
        </VButton>
      </view>
      <text class="min-w-0 break-all rounded-lg bg-[var(--varo-ui-surface-muted)] p-3 font-mono text-xs leading-5" data-chat-demo="state">
        {{ diagnostic }}
      </text>
      <text class="min-w-0 whitespace-pre-wrap break-all" data-chat-demo="draft">
        {{ draft }}
      </text>
    </AgentScenario>
    <AgentChat v-if="chatVisible && !open" v-model="prompt" title="本地写作会话" :layout="layout" :busy="busy" :disabled="disabled" :history="history" :active-history-id="activeHistoryId" :messages="messages" :snapshot="snapshot" :tool-call-previews="toolCallPreviews" :suggestions="['写一段建议']" @submit="send" @stop="stop" @close="closeChat" @historySelect="selectHistory" @newConversation="newConversation" @retry="retry" @retryInterrupts="retryInterrupts" @cancelInterrupts="cancelInterrupts" />
    <view v-if="chatVisible && !open && selectedResponse" class="flex min-w-0 items-center justify-end gap-2">
      <text v-if="inserted" class="text-sm font-medium text-[var(--varo-ui-success-text)]" role="status">
        已插入草稿
      </text>
      <VButton v-else variant="outline" :disabled="disabled" @click="insert(selectedResponse)">
        插入到草稿
      </VButton>
    </view>
    <VButton v-if="!chatVisible && !open" variant="outline" @click="chatVisible = true">
      打开会话
    </VButton>
    <view class="grid min-w-0 grid-cols-1 gap-3 rounded-[14px] bg-[var(--varo-ui-surface)] p-3" aria-label="写作草稿">
      <text class="border-l-[3px] border-[var(--varo-agent-primary)] pl-3 text-sm leading-[22px]">
        把复杂任务拆成可以确认的小步骤，保留用户的决定权。
      </text>
      <view class="grid min-w-0 grid-cols-2 gap-2">
        <VButton block variant="outline" :disabled="disabled" @click="quote(false)">
          引用此段
        </VButton>
        <VButton block variant="outline" :disabled="disabled" @click="quote(true)">
          引用长段落
        </VButton>
        <AgentAssistantSheet v-model="prompt" v-model:open="open" v-model:expanded="expanded" class="col-span-2" inline-entry :busy="busy" :disabled="disabled" :context="context" :history="history" :active-history-id="activeHistoryId" :messages="messages" :snapshot="snapshot" :tool-call-previews="toolCallPreviews" :selected-response="selectedResponse" :inserted="inserted" :suggestions="['写一段建议']" @submit="send" @stop="stop" @close="close" @historySelect="selectHistory" @newConversation="newConversation" @removeContext="removeContext" @insert="insert" @retry="retry" @retryInterrupts="retryInterrupts" @cancelInterrupts="cancelInterrupts" />
      </view>
      <VInput v-model:value="draft" type="textarea" label="草稿" aria-label="草稿" :rows="4" />
    </view>
  </view>
</template>

<json lang="jsonc">
{
  "$schema": "https://vite.icebreaker.top/page.json",
  "navigationBarTitleText": "对话与上下文助手",
  "usingComponents": {}
}
</json>
