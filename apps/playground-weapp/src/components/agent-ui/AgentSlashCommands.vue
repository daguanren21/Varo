<script setup lang="ts">
import type { AgentSlashCommand, SlashEditor, SlashOption } from './agent-slash-commands.types'
import { computed, ref, shallowRef, watch } from 'wevu'
import VButton from '../ui/v-button.vue'
import { currentSlashOption, slashDraft, slashEditor, slashOptions } from './agent-slash-commands.types'
import AgentSlashEditor from './agent-slash-editor.vue'
import AgentSlashOption from './agent-slash-option.vue'
import AgentComposer from './AgentComposer.vue'

defineOptions({ properties: {
  modelValue: { type: null, value: '' },
  commands: { type: Array, value: [] },
} })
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

const dismissedDraft = shallowRef<string | null>(null)
let sequence = 0
const editor = ref<{ id: number, form: SlashEditor } | null>(null)
const sessions = computed(() => editor.value ? [editor.value] : [])
const locked = computed(() => props.disabled || props.busy)
const query = computed(() => props.modelValue.trimStart().startsWith('/'))
const submitBlocked = computed(() => locked.value || props.submitDisabled || query.value)
const open = computed(() => query.value && !locked.value && dismissedDraft.value === null)
const options = computed(() => open.value ? slashOptions(props.commands, props.modelValue) : [])
const title = computed(() => editor.value?.form.option.label ?? '快捷命令')
const dismissLabel = computed(() => editor.value ? '取消填写' : '收起命令')

watch(() => props.modelValue, (value) => {
  if (value !== dismissedDraft.value) { dismissedDraft.value = null }
}, { flush: 'sync' })
watch(options, (rows) => {
  if (editor.value && !currentSlashOption(rows, editor.value.form.option)) { editor.value = null }
}, { flush: 'sync' })

function update(value: string) {
  if (!locked.value && value !== props.modelValue) { emit('update:modelValue', value) }
}
function submit(prompt: string) {
  if (!submitBlocked.value && prompt && prompt === props.modelValue.trim()) { emit('submit', prompt) }
}
function commit(form: SlashEditor | null) {
  if (!form || !currentSlashOption(options.value, form.option)) { return }
  const value = slashDraft(form)
  if (value === undefined || value === props.modelValue) { return }
  dismissedDraft.value = value
  emit('update:modelValue', value)
  emit('command', form.option.id)
}
function choose(option: SlashOption) {
  const selected = currentSlashOption(options.value, option)
  if (editor.value || !selected) { return }
  const form = slashEditor(selected)
  if (!form.fields.length) { commit(form); return }
  editor.value = { id: ++sequence, form }
}
function insert(session: number) {
  if (session === editor.value?.id) { commit(editor.value.form) }
}
function editField({ session, name, value }: { session: number, name: string, value: string }) {
  if (session !== editor.value?.id) { return }
  const field = editor.value.form.fields.find(item => item.name === name)
  if (field && field.value !== value) { field.value = value }
}
</script>

<template>
  <view class="grid min-w-0 grid-cols-1 gap-2 text-[var(--varo-agent-foreground)]" data-slash-commands="true" aria-label="快捷命令输入">
    <view v-if="open" class="grid min-w-0 grid-cols-1 gap-1 rounded-xl border border-[var(--varo-agent-border)] bg-[var(--varo-agent-surface)] p-2" data-command-menu="true">
      <view class="flex min-w-0 flex-wrap items-center justify-between gap-2 pl-2">
        <text class="min-w-0 break-all text-sm font-semibold">
          {{ title }}
        </text>
        <VButton size="sm" variant="text" :aria-label="dismissLabel" @click="dismissedDraft = modelValue">
          {{ dismissLabel }}
        </VButton>
      </view>
      <template v-if="editor">
        <AgentSlashEditor v-for="item in sessions" :key="item.id" :session="item.id" :form="item.form" @edit="editField" @insert="insert" />
      </template>
      <scroll-view v-else-if="options.length" scroll-y class="max-h-60 min-w-0" role="group" aria-label="命令列表">
        <AgentSlashOption v-for="row in options" :key="row.key" :option="row" @select="choose" />
      </scroll-view>
      <text v-else class="p-2 text-sm text-[var(--varo-agent-text)]" role="status">
        没有匹配的命令，请修改关键词或删除开头的 /。
      </text>
    </view>
    <view v-else-if="query && !locked">
      <VButton variant="text" size="sm" aria-label="显示快捷命令" @click="dismissedDraft = null">
        显示快捷命令
      </VButton>
    </view>
    <AgentComposer :model-value="modelValue" :disabled="locked" :busy="busy" :confirm-hold="false" :submit-disabled="submitBlocked" :placeholder="placeholder" aria-label="消息输入，键入 / 选择快捷命令" @update:modelValue="update" @submit="submit" />
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
