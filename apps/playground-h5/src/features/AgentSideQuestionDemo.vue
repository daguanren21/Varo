<script setup lang="ts">
import type { RefundProgress } from '../../../fixtures/agent-side-question'
import type { AgentAssistantContext } from '../components/blocks/agent-assistant-sheet.types'
import type { AgentSideQuestionIntent, AgentSideQuestionMessage } from '../components/blocks/agent-side-question.types'
import { onBeforeUnmount, shallowRef } from 'vue'
import { askAboutAmounts, checkRefunds, refundQuote } from '../../../fixtures/agent-side-question'
import AgentSideQuestion from '../components/blocks/agent-side-question.vue'
import { VButton } from '../components/ui/button'

const main = shallowRef<RefundProgress>()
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
  <main v-if="main" class="mx-auto box-border grid min-h-screen w-full max-w-2xl min-w-0 grid-cols-1 content-start gap-3 bg-[var(--varo-ui-bg)] px-3 pt-3 pb-[calc(env(safe-area-inset-bottom)+24px)] text-sm leading-[22px] text-[var(--varo-ui-text)]" aria-label="退款核对工作台">
    <header class="flex min-w-0 flex-wrap items-center justify-between gap-2">
      <h1 class="m-0 text-lg font-semibold">
        退款核对
      </h1>
      <span class="inline-flex items-center gap-1.5 rounded-full bg-[var(--varo-ui-primary-soft)] px-2.5 py-1 text-xs leading-[18px] font-medium text-[var(--varo-ui-primary-text)]">
        <span class="size-1.5 rounded-full bg-current" aria-hidden="true" />{{ main.status === 'running' ? '运行中' : '已完成' }}
      </span>
    </header>
    <section class="grid min-w-0 grid-cols-1 gap-2 rounded-[var(--varo-agent-radius)] border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] p-3" aria-label="主会话" data-side="main">
      <h2 class="m-0 text-base font-semibold">
        主会话 · {{ main.messages.length }} 条消息
      </h2>
      <div class="grid min-w-0 grid-cols-1 gap-2 [overflow-wrap:anywhere]" role="log">
        <p v-for="message in main.messages" :key="message.id" class="m-0" :class="{ 'font-medium text-[var(--varo-ui-primary-text)] tabular-nums': message.role === 'assistant' }">
          {{ message.content }}
        </p>
      </div>
      <div class="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--varo-ui-border-lighter)] pt-2">
        <span class="break-all text-xs text-[var(--varo-ui-text-regular)] tabular-nums">{{ refundQuote.text }}</span>
        <VButton class="!px-3" variant="outline" :disabled="busy" aria-label="引用退款明细" @click="cite">
          引用退款明细
        </VButton>
      </div>
    </section>
    <section class="grid min-w-0 grid-cols-1 gap-3 rounded-[var(--varo-agent-radius)] border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-ui-surface)] p-3" aria-label="独立提问入口">
      <h2 class="m-0 text-base font-semibold" data-side="count">
        独立会话 · {{ messages.length }} 条消息
      </h2>
      <p class="m-0 text-[var(--varo-ui-text-regular)]">
        可问合计或平均金额。引用明细，或直接在问题中列出金额；独立回答不会改变主会话。
      </p>
      <AgentSideQuestion
        v-model:draft="draft" :open="open" :messages="messages" :quote="quote" :busy="busy"
        :main-task-status="main.status" :main-task-label="main.label" @intent="handle"
      />
    </section>
    <span class="justify-self-center text-xs leading-[18px] text-[var(--varo-ui-text-regular)]">本地计算 · 不联网</span>
  </main>
</template>
