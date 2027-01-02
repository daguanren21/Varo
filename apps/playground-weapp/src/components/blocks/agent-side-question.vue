<script setup lang="ts">
import type { AgentSideQuestionIntent, AgentSideQuestionProps, SideQuestionAction } from './agent-side-question.types'
import { computed, onBeforeUnmount, shallowRef, watch } from 'wevu'
import AgentMessage from '../agent-ui/AgentMessage.vue'
import VButton from '../ui/v-button.vue'
import AgentAssistantSheet from './agent-assistant-sheet.vue'
import AgentSideQuestionEditor from './agent-side-question-editor.vue'
import { sideQuestionAction, sideQuestionQuote, sideQuestionStatus } from './agent-side-question.types'

defineOptions({
  inheritAttrs: false,
  properties: {
    open: { type: null, value: null },
    draft: { type: null, value: '' },
    messages: { type: Array, value: [] },
    quote: { type: null, value: null },
  },
})
const props = withDefaults(defineProps<AgentSideQuestionProps>(), { busy: false, disabled: false })
const emit = defineEmits<{
  'intent': [intent: AgentSideQuestionIntent]
  'update:draft': [value: string]
}>()
const currentOpen = computed(() => props.open === true)
const currentDraft = computed(() => props.draft ?? '')
const status = computed(() => sideQuestionStatus(props.mainTaskStatus))
const contextClass = computed(() => props.mainTaskStatus === 'failed'
  ? 'border-[var(--varo-agent-danger)] bg-[var(--varo-agent-danger-soft)] text-[var(--varo-ui-danger-text)]'
  : 'border-[var(--varo-agent-primary)] bg-[var(--varo-agent-primary-soft)] text-[var(--varo-ui-primary-text)]')
const contextMask = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 2v5a3 3 0 0 0 3 3h9m-4-4 4 4-4 4"/></svg>')}") center/contain no-repeat`
const contextIconStyle = { '-webkit-mask': contextMask, 'mask': contextMask }
const quote = computed(() => sideQuestionQuote(props.quote))
const count = computed(() => props.messages?.length ?? 0)
const anchor = computed(() => `side-end-${count.value}`)
const canReset = computed(() => Boolean(count.value || currentDraft.value || quote.value))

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
  () => props.messages?.[count.value - 1]?.id,
], renewEditor, { flush: 'sync' })
let disposed = false
onBeforeUnmount(() => { disposed = true })

function setOpen(value: boolean) {
  if (disposed || value === currentOpen.value || (value && props.disabled)) { return }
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
  <AgentAssistantSheet isolated inline-entry title="独立提问" entry-label="打开独立提问" :open="currentOpen" :disabled="disabled" @update:open="setOpen">
    <template #isolated>
      <view class="mx-auto box-border grid h-[80vh] max-h-[640px] w-full max-w-2xl min-w-0 grid-cols-1 grid-rows-[auto_minmax(64px,1fr)_auto] overflow-y-auto bg-[var(--varo-ui-surface)] text-sm leading-[22px] text-[var(--varo-ui-text)]">
        <view class="grid min-w-0 grid-cols-1 gap-2 px-3 pt-2.5">
          <view class="h-1 w-10 justify-self-center rounded-full bg-[var(--varo-ui-border-strong)]" aria-hidden="true" />
          <view class="flex min-w-0 items-center justify-between gap-2">
            <text class="text-lg font-semibold">
              独立提问
            </text>
            <VButton class-name="!px-3 !text-[var(--varo-ui-text-regular)]" tone="default" variant="ghost" aria-label="关闭独立提问" @click="setOpen(false)">
              关闭
            </VButton>
          </view>
          <view class="grid min-w-0 grid-cols-1 gap-1 rounded-r-xl border-l-[3px] px-3 py-2.5" :class="contextClass">
            <view class="flex min-w-0 items-center gap-1.5 font-semibold" role="status">
              <view class="size-3.5 shrink-0 bg-current" :style="contextIconStyle" aria-hidden="true" />
              <text>{{ status }}</text>
            </view>
            <scroll-view v-if="mainTaskLabel" scroll-y class="max-h-9 min-w-0 text-xs leading-[18px] text-[var(--varo-ui-text-regular)] tabular-nums">
              <text class="block [overflow-wrap:anywhere]">
                {{ mainTaskLabel }}
              </text>
            </scroll-view>
          </view>
        </view>
        <scroll-view scroll-y :scroll-into-view="anchor" class="box-border h-full w-full min-h-0 min-w-0" role="log" aria-label="独立会话" aria-live="polite">
          <view class="box-border grid min-w-0 grid-cols-1 gap-3 p-3">
            <text v-if="!count && !busy" class="text-xs leading-[18px] text-[var(--varo-ui-text-regular)]">
              只有主动引用的文字会随问题发送。
            </text>
            <AgentMessage v-for="message in messages" :key="message.id" :role="message.role" :content="message.content" />
            <view :id="anchor" />
          </view>
        </scroll-view>
        <AgentSideQuestionEditor
          v-for="editor in editors" :key="editor.revision" :revision="editor.revision"
          :draft="currentDraft" :busy="busy" :disabled="disabled" :quote="quote" :can-reset="canReset" @action="act"
        />
      </view>
    </template>
  </AgentAssistantSheet>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
