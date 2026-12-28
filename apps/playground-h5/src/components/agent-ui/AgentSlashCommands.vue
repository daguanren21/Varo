<script setup lang="ts">
import type { AgentSlashCommand, SlashEditor, SlashOption } from './agent-slash-commands.types'
import { computed, nextTick, ref, shallowRef, watch } from 'vue'
import { VButton } from '../ui/button'
import { VInput } from '../ui/input'
import { currentSlashOption, slashDraft, slashEditor, slashOptions } from './agent-slash-commands.types'
import { AgentComposer } from './conversation'

const props = withDefaults(defineProps<{
  modelValue: string
  commands: readonly AgentSlashCommand[]
  disabled?: boolean
  busy?: boolean
  submitDisabled?: boolean
  placeholder?: string
}>(), { disabled: false, busy: false, submitDisabled: false, placeholder: '输入消息，或键入 / 选择命令' })
const emit = defineEmits<{
  'update:modelValue': [value: string]
  'command': [id: string]
  'submit': [prompt: string]
}>()

const root = shallowRef<HTMLElement>()
const composing = shallowRef(false)
const dismissedDraft = shallowRef<string | null>(null)
const editor = ref<SlashEditor>()
const locked = computed(() => props.disabled || props.busy)
const query = computed(() => props.modelValue.trimStart().startsWith('/'))
const submitBlocked = computed(() => locked.value || props.submitDisabled || query.value)
const open = computed(() => query.value && !locked.value && dismissedDraft.value === null)
const options = computed(() => open.value ? slashOptions(props.commands, props.modelValue) : [])
const enabled = computed(() => options.value.filter(row => !row.disabled))
const insertDisabled = computed(() => !editor.value || editor.value.fields.some(field => !field.value.trim()))
// A removed keyboard choice must not silently move Enter to another command.
const cursor = shallowRef<SlashOption | null>()
const active = computed(() => cursor.value === undefined ? enabled.value[0] : cursor.value)

watch(() => props.modelValue, (value) => {
  if (value !== dismissedDraft.value) { dismissedDraft.value = null }
  cursor.value = undefined
}, { flush: 'sync' })
watch(options, (rows) => {
  if (editor.value && !currentSlashOption(rows, editor.value.option)) { editor.value = undefined }
  if (cursor.value) { cursor.value = currentSlashOption(rows, cursor.value) ?? null }
}, { flush: 'sync' })

function focusInput(selector: 'input' | 'textarea') {
  void nextTick(() => root.value?.querySelector<HTMLElement>(selector)?.focus())
}
function dismiss(value = props.modelValue) {
  dismissedDraft.value = value
  cursor.value = undefined
  focusInput('textarea')
}
function update(value: string) {
  if (!locked.value && value !== props.modelValue) { emit('update:modelValue', value) }
}
function submit(prompt: string) {
  if (!composing.value && !submitBlocked.value && prompt && prompt === props.modelValue.trim()) { emit('submit', prompt) }
}
function commit(form: SlashEditor | undefined) {
  if (!form || composing.value || !currentSlashOption(options.value, form.option)) { return }
  const value = slashDraft(form)
  if (value === undefined || value === props.modelValue) { return }
  dismiss(value)
  emit('update:modelValue', value)
  emit('command', form.option.id)
}
function choose(option: SlashOption) {
  const selected = currentSlashOption(options.value, option)
  if (composing.value || editor.value || !selected) { return }
  const form = slashEditor(selected)
  if (!form.fields.length) { commit(form); return }
  editor.value = form
  focusInput('input')
}
function move(direction: number) {
  const rows = enabled.value
  if (!rows.length) { return }
  const index = active.value ? rows.indexOf(active.value) : -1
  const start = index < 0 && direction < 0 ? 0 : index
  cursor.value = rows[(start + direction + rows.length) % rows.length]
  void nextTick(() => root.value?.querySelector('[data-command-active="true"]')?.scrollIntoView?.({ block: 'nearest' }))
}
function keydown(event: KeyboardEvent) {
  if (composing.value || event.isComposing || event.keyCode === 229) {
    // Leave the IME's default action intact, even on engines that omit isComposing.
    event.stopPropagation()
    return
  }
  if (locked.value) { return }
  if (event.key === 'Escape' && open.value) {
    event.preventDefault()
    event.stopPropagation()
    dismiss()
    return
  }
  if (event.key === 'Enter' && !event.shiftKey && (query.value || event.repeat)) {
    if (!(event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement)) { return }
    event.preventDefault()
    event.stopPropagation()
    if (event.repeat || !open.value) { return }
    if (event.target instanceof HTMLInputElement) { commit(editor.value) }
    else if (!editor.value && active.value) { choose(active.value) }
    return
  }
  if (!open.value || editor.value || !(event.target instanceof HTMLTextAreaElement) || event.shiftKey) { return }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    event.stopPropagation()
    move(event.key === 'ArrowDown' ? 1 : -1)
  }
}
</script>

<template>
  <section ref="root" class="grid min-w-0 grid-cols-1 gap-2 text-[var(--varo-agent-foreground)]" data-slash-commands aria-label="快捷命令输入" @keydown.capture="keydown" @compositionstart.capture="composing = true" @compositionend.capture="composing = false">
    <div v-if="open" class="grid min-w-0 grid-cols-1 gap-1 rounded-xl border border-[var(--varo-agent-border)] bg-[var(--varo-agent-surface)] p-2" data-command-menu>
      <div class="flex min-w-0 flex-wrap items-center justify-between gap-2 pl-2">
        <strong class="min-w-0 break-all text-sm">{{ editor ? editor.option.label : '快捷命令' }}</strong>
        <VButton size="sm" variant="text" @click="dismiss()">
          {{ editor ? '取消填写' : '收起命令' }}
        </VButton>
      </div>
      <div v-if="editor" class="grid min-w-0 grid-cols-1 gap-3 p-2" role="group" aria-label="命令参数" data-command-fields>
        <p class="m-0 whitespace-pre-wrap break-all text-sm text-[var(--varo-agent-text)]">
          {{ editor.option.template }}
        </p>
        <div v-for="field in editor.fields" :key="field.name" class="min-w-0 break-all" :data-command-param="field.name">
          <VInput :value="field.value" :label="field.name" :aria-label="field.name" aria-required="true" placeholder="必填" @update:value="field.value = $event" />
        </div>
        <VButton block :disabled="insertDisabled" data-command-insert @click="commit(editor)">
          插入草稿
        </VButton>
      </div>
      <div v-else-if="options.length" class="grid max-h-60 min-w-0 grid-cols-1 gap-1 overflow-y-auto p-1" role="group" aria-label="命令列表">
        <span class="sr-only" role="status">{{ active ? `当前命令 ${active.ariaLabel}` : '未选中命令' }}</span>
        <div v-for="row in options" :key="row.key" class="min-w-0 rounded-lg" :class="{ 'bg-[var(--varo-agent-primary-soft)]': active === row }" :data-command-id="row.id" :data-command-active="active === row">
          <VButton block variant="ghost" :disabled="row.disabled" :aria-current="active === row" :aria-label="row.ariaLabel" @click="choose(row)">
            <span class="grid w-full min-w-0 grid-cols-1 gap-0.5 py-2 text-left">
              <span class="whitespace-normal break-all text-sm leading-5">/{{ row.id }} {{ row.label }}<span v-if="row.disabled">（不可用）</span></span>
              <span v-if="row.description" class="whitespace-pre-wrap break-all text-xs font-normal leading-4 text-[var(--varo-agent-text)]">{{ row.description }}</span>
            </span>
          </VButton>
        </div>
      </div>
      <p v-else class="m-0 p-2 text-sm text-[var(--varo-agent-text)]" role="status">
        没有匹配的命令，请修改关键词或删除开头的 /。
      </p>
    </div>
    <div v-else-if="query && !locked">
      <VButton variant="text" size="sm" @click="dismissedDraft = null">
        显示快捷命令
      </VButton>
    </div>
    <AgentComposer :model-value="modelValue" :disabled="locked" :busy="busy" :submit-disabled="submitBlocked" :placeholder="placeholder" aria-label="消息输入，键入 / 选择快捷命令" @update:model-value="update" @submit="submit" />
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-agent.css';
@import './agent-conversation.css';
@import './agent-markdown.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-icon.css';
@import '../../styles/varo-input.css';
</style>
