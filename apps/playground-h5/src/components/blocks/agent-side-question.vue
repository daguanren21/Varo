<script setup lang="ts">
import type { AgentSideQuestionIntent, AgentSideQuestionProps, SideQuestionAction } from './agent-side-question.types'
import { computed, onBeforeUnmount, shallowRef, watch } from 'vue'
import { AgentComposer, AgentMessage } from '../agent-ui/conversation'
import { VButton } from '../ui/button'
import AgentAssistantSheet from './agent-assistant-sheet.vue'
import { sideQuestionAction, sideQuestionQuote, sideQuestionStatus } from './agent-side-question.types'

defineOptions({ inheritAttrs: false })
const props = defineProps<AgentSideQuestionProps>()
const emit = defineEmits<{
  'intent': [intent: AgentSideQuestionIntent]
  'update:draft': [value: string]
}>()
const status = computed(() => sideQuestionStatus(props.mainTaskStatus))
const quote = computed(() => sideQuestionQuote(props.quote))
const locked = computed(() => props.disabled || props.busy)
const panel = shallowRef<HTMLElement>()
// The mobile keyboard can resize the visual viewport without resizing the fixed drawer.
watch(panel, (element, _, onCleanup) => {
  const visible = window.visualViewport
  if (!element || !visible) { return }
  const fit = () => {
    element.style.maxHeight = `${visible.height}px`
    element.style.marginBottom = `${Math.max(0, window.innerHeight - visible.offsetTop - visible.height)}px`
  }
  fit()
  visible.addEventListener('resize', fit)
  visible.addEventListener('scroll', fit)
  onCleanup(() => {
    visible.removeEventListener('resize', fit)
    visible.removeEventListener('scroll', fit)
  })
})
const viewport = shallowRef<HTMLElement>()
watch([viewport, () => props.messages.length], () => {
  const element = viewport.value
  if (element) { element.scrollTop = element.scrollHeight }
}, { flush: 'post' })

// Bind queued actions to the side turn, never to main-task progress or keystrokes.
let revision = 1
const editors = shallowRef([{ revision }])
function renewEditor() { editors.value = [{ revision: ++revision }] }
watch([
  () => props.open,
  () => props.busy,
  () => props.disabled,
  () => props.quote?.id,
  () => props.quote?.label,
  () => props.quote?.text,
  () => props.messages[props.messages.length - 1]?.id,
], renewEditor, { flush: 'sync' })
let disposed = false
onBeforeUnmount(() => { disposed = true })

function setOpen(value: boolean) {
  if (disposed || value === props.open || (value && props.disabled)) { return }
  emit('intent', { type: value ? 'open' : 'close' })
}
function act(action: SideQuestionAction) {
  if (disposed) { return }
  const result = sideQuestionAction(props, revision, action)
  if (result?.type === 'draft') { emit('update:draft', result.value) }
  else if (result) {
    if (result.type === 'reset') { renewEditor() }
    emit('intent', result)
  }
}
</script>

<template>
  <AgentAssistantSheet isolated inline-entry title="独立提问" entry-label="打开独立提问" :open="open" :disabled="disabled" @update:open="setOpen">
    <template #isolated>
      <section ref="panel" class="mx-auto box-border grid h-[min(80dvh,640px)] w-full max-w-2xl min-w-0 grid-cols-1 grid-rows-[auto_minmax(64px,1fr)_auto] overflow-y-auto overscroll-contain bg-[var(--varo-ui-surface)] text-sm leading-[22px] text-[var(--varo-ui-text)]">
        <header class="grid min-w-0 grid-cols-1 gap-2 px-3 pt-2.5">
          <div class="h-1 w-10 justify-self-center rounded-full bg-[var(--varo-ui-border-strong)]" aria-hidden="true" />
          <div class="flex min-w-0 items-center justify-between gap-2">
            <h2 class="m-0 text-lg font-semibold">
              独立提问
            </h2>
            <VButton class="!px-3 !text-[var(--varo-ui-text-regular)]" tone="default" variant="ghost" aria-label="关闭独立提问" @click="setOpen(false)">
              关闭
            </VButton>
          </div>
          <div
            class="grid min-w-0 grid-cols-1 gap-1 rounded-r-xl border-l-[3px] px-3 py-2.5"
            :class="mainTaskStatus === 'failed' ? 'border-[var(--varo-agent-danger)] bg-[var(--varo-agent-danger-soft)] text-[var(--varo-ui-danger-text)]' : 'border-[var(--varo-agent-primary)] bg-[var(--varo-agent-primary-soft)] text-[var(--varo-ui-primary-text)]'"
          >
            <div class="flex min-w-0 items-center gap-1.5 font-semibold" role="status">
              <svg class="size-3.5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M2 2v5a3 3 0 0 0 3 3h9m-4-4 4 4-4 4" />
              </svg>
              <span>{{ status }}</span>
            </div>
            <span v-if="mainTaskLabel" class="max-h-9 min-w-0 overflow-y-auto text-xs leading-[18px] text-[var(--varo-ui-text-regular)] tabular-nums [overflow-wrap:anywhere]">{{ mainTaskLabel }}</span>
          </div>
        </header>
        <div ref="viewport" class="min-h-0 min-w-0 overflow-y-auto p-3" role="log" aria-label="独立会话" aria-live="polite">
          <p v-if="!messages.length && !busy" class="m-0 text-xs leading-[18px] text-[var(--varo-ui-text-regular)]">
            只有主动引用的文字会随问题发送。
          </p>
          <div class="grid min-w-0 grid-cols-1 gap-3">
            <AgentMessage v-for="message in messages" :key="message.id" :role="message.role">
              <span class="whitespace-pre-wrap [overflow-wrap:anywhere]">{{ message.content }}</span>
            </AgentMessage>
          </div>
        </div>
        <footer v-for="editor in editors" :key="editor.revision" class="grid min-w-0 grid-cols-1 gap-2 px-3 pt-1">
          <aside v-if="quote" class="flex min-w-0 items-center gap-2 rounded-r-xl border-l-[3px] border-[var(--varo-agent-primary)] bg-[var(--varo-agent-primary-soft)] py-2 pr-1 pl-3" aria-label="本次引用">
            <div class="max-h-[72px] min-w-0 flex-1 overflow-y-auto text-xs leading-[18px] whitespace-pre-wrap [overflow-wrap:anywhere]">
              <strong class="block font-semibold text-[var(--varo-ui-primary-text)]">{{ quote.label }}</strong>{{ quote.text }}
            </div>
            <VButton class="!min-h-10 shrink-0 !px-2" size="sm" variant="text" :disabled="locked" aria-label="移除引用" @click="act({ revision: editor.revision, type: 'remove-quote' })">
              移除引用
            </VButton>
          </aside>
          <div v-if="busy" class="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <span class="flex items-center gap-1.5 text-xs text-[var(--varo-ui-text-regular)]" role="status"><span class="size-1.5 rounded-full bg-[var(--varo-agent-primary)]" aria-hidden="true" />正在回答独立提问</span>
            <VButton variant="outline" :disabled="disabled" aria-label="停止回答" @click="act({ revision: editor.revision, type: 'stop' })">
              停止回答
            </VButton>
          </div>
          <VButton v-else-if="messages.length || draft || quote" class="!min-h-10 justify-self-end !px-2 !text-[var(--varo-ui-text-regular)]" size="sm" variant="ghost" :disabled="disabled" aria-label="重置独立提问" @click="act({ revision: editor.revision, type: 'reset' })">
            重置独立提问
          </VButton>
          <AgentComposer
            :model-value="draft" :disabled="locked" :busy="busy" aria-label="独立问题" placeholder="输入独立问题…"
            @update:model-value="act({ revision: editor.revision, type: 'draft', value: $event })"
            @submit="act({ revision: editor.revision, type: 'submit', value: $event })"
          />
        </footer>
      </section>
    </template>
  </AgentAssistantSheet>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-agent.css';
@import '../agent-ui/agent-conversation.css';
@import '../agent-ui/agent-markdown.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-drawer.css';
</style>
