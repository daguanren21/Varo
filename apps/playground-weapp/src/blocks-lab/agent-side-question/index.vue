<script setup lang="ts">
import type { RefundProgress } from '../../../../fixtures/agent-side-question'
import type { AgentAssistantContext } from '../../components/blocks/agent-assistant-sheet.types'
import type { AgentSideQuestionIntent, AgentSideQuestionMessage } from '../../components/blocks/agent-side-question.types'
import { onBeforeUnmount, shallowRef } from 'wevu'
import { askAboutAmounts, checkRefunds, refundQuote } from '../../../../fixtures/agent-side-question'
import AgentSideQuestion from '../../components/blocks/agent-side-question.vue'
import VButton from '../../components/ui/v-button.vue'

const main = shallowRef<RefundProgress | null>(null)
const cancelCheck = checkRefunds((progress) => { main.value = progress })
const open = shallowRef(false)
const busy = shallowRef(false)
const draft = shallowRef('平均每笔退款是多少？')
const quote = shallowRef<AgentAssistantContext | null>(null)
const messages = shallowRef<AgentSideQuestionMessage[]>([])
let cancelAnswer: (() => void) | undefined
let sequence = 0

function cite() {
  if (busy.value) { return }
  quote.value = refundQuote
  open.value = true
}
function append(role: AgentSideQuestionMessage['role'], content: string) {
  messages.value = [...messages.value, { id: String(++sequence), role, content }]
}
function finish(answer: string) {
  cancelAnswer = undefined
  busy.value = false
  append('assistant', answer)
}
function handle(intent: AgentSideQuestionIntent) {
  if (intent.type === 'open' || intent.type === 'close') { open.value = intent.type === 'open'; return }
  if (!open.value) { return }
  if (intent.type === 'stop' && cancelAnswer) {
    cancelAnswer()
    finish('已停止回答。')
    return
  }
  if (busy.value) { return }
  if (intent.type === 'remove-quote' && quote.value?.id === intent.id) { quote.value = null }
  if (intent.type === 'reset') {
    messages.value = []
    draft.value = ''
    quote.value = null
  }
  if (intent.type === 'submit') {
    append('user', intent.prompt)
    draft.value = ''
    quote.value = null
    busy.value = true
    cancelAnswer = askAboutAmounts(intent.prompt, intent.quote?.text, finish)
  }
}
onBeforeUnmount(() => {
  cancelCheck()
  cancelAnswer?.()
})
</script>

<template>
  <view v-if="main" class="mx-auto box-border grid min-h-screen w-full max-w-2xl min-w-0 grid-cols-1 content-start gap-3 bg-[var(--varo-ui-bg)] px-3 pt-3 pb-[calc(env(safe-area-inset-bottom)+24px)] text-sm leading-[22px] text-[var(--varo-ui-text)]" aria-label="退款核对工作台">
    <view class="flex min-w-0 flex-wrap items-center justify-between gap-2">
      <text class="text-lg font-semibold">
        退款核对
      </text>
      <view class="inline-flex items-center gap-1.5 rounded-full bg-[var(--varo-ui-primary-soft)] px-2.5 py-1 text-xs leading-[18px] font-medium text-[var(--varo-ui-primary-text)]">
        <view class="size-1.5 rounded-full bg-current" aria-hidden="true" />
        <text v-if="main.status === 'running'">
          运行中
        </text>
        <text v-else>
          已完成
        </text>
      </view>
    </view>
    <view class="grid min-w-0 grid-cols-1 gap-2 rounded-[var(--varo-agent-radius)] border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] p-3" aria-label="主会话" data-side="main">
      <text class="text-base font-semibold">
        主会话 · {{ main.messages.length }} 条消息
      </text>
      <view class="grid min-w-0 grid-cols-1 gap-2 [overflow-wrap:anywhere]" role="log">
        <view v-for="message in main.messages" :key="message.id" class="min-w-0">
          <text v-if="message.role === 'assistant'" class="block font-medium text-[var(--varo-ui-primary-text)] tabular-nums">
            {{ message.content }}
          </text>
          <text v-else>
            {{ message.content }}
          </text>
        </view>
      </view>
      <view class="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--varo-ui-border-lighter)] pt-2">
        <text class="break-all text-xs text-[var(--varo-ui-text-regular)] tabular-nums">
          {{ refundQuote.text }}
        </text>
        <VButton class-name="!px-3" variant="outline" :disabled="busy" aria-label="引用退款明细" @click="cite">
          引用退款明细
        </VButton>
      </view>
    </view>
    <view class="grid min-w-0 grid-cols-1 gap-3 rounded-[var(--varo-agent-radius)] border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] p-3" aria-label="独立提问入口">
      <text class="text-base font-semibold" data-side="count">
        独立会话 · {{ messages.length }} 条消息
      </text>
      <text class="text-[var(--varo-ui-text-regular)]">
        可问合计或平均金额。引用明细，或直接在问题中列出金额；独立回答不会改变主会话。
      </text>
      <AgentSideQuestion
        v-model:draft="draft" :open="open" :messages="messages" :quote="quote" :busy="busy"
        :main-task-status="main.status" :main-task-label="main.label" @intent="handle"
      />
    </view>
    <text class="justify-self-center text-xs leading-[18px] text-[var(--varo-ui-text-regular)]">
      本地计算 · 不联网
    </text>
  </view>
</template>

<json lang="jsonc">
{ "$schema": "https://vite.icebreaker.top/page.json", "navigationBarTitleText": "独立提问", "usingComponents": {} }
</json>
