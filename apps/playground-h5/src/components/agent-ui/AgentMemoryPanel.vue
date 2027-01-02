<script setup lang="ts">
import type { AgentMemoryIntent, AgentMemoryPanelProps, MemoryAction, MemoryRow } from './agent-memory-panel.types'
import { nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { VButton } from '../ui/button'
import { VCard } from '../ui/card'
import { VInput } from '../ui/input'
import { memoryRows, memoryStep, memoryTextLimit } from './agent-memory-panel.types'

const props = defineProps<AgentMemoryPanelProps>()
const emit = defineEmits<{ intent: [intent: AgentMemoryIntent] }>()
const panel = shallowRef<HTMLElement>()
const rows = ref<MemoryRow[]>([])
const invalid = shallowRef('')
let generation = 0
let disposed = false
onBeforeUnmount(() => { disposed = true })

watch(() => [props.entries, props.disabled, props.readonly], () => {
  const next = memoryRows(props, rows.value, ++generation)
  invalid.value = typeof next === 'string' ? next : ''
  rows.value = typeof next === 'string' ? [] : next
}, { deep: true, immediate: true, flush: 'sync' })

function act(action: MemoryAction) {
  if (disposed) { return }
  const index = rows.value.findIndex(row => row.key === action.key)
  if (index < 0) { return }
  const current = rows.value[index]
  const next = memoryStep(current, action, ++generation)
  if (!next) { return }
  rows.value[index] = next.row
  if (next.intent) { emit('intent', next.intent) }
  if (action.kind === 'edit' || action.kind === 'delete' || action.kind === 'cancel') {
    const target = action.kind === 'edit' ? 'textarea' : action.kind === 'delete' ? '.agent-memory__cancel' : current.mode === 'edit' ? '.agent-memory__edit' : '.agent-memory__delete'
    void nextTick(() => panel.value?.querySelector<HTMLElement>(`[data-memory-key="${next.row.key}"] ${target}`)?.focus())
  }
}

function escape(event: KeyboardEvent, row: MemoryRow) {
  if (event.isComposing || row.locked || row.mode === 'view') { return }
  event.stopPropagation()
  act({ key: row.key, kind: 'cancel' })
}
</script>

<template>
  <section ref="panel" class="agent-memory-panel grid min-w-0 grid-cols-1 gap-3 text-sm text-[var(--varo-agent-foreground)]" aria-label="长期记忆">
    <p v-if="invalid" class="m-0 text-[var(--varo-ui-danger-text)]" role="alert">
      {{ invalid }}
    </p>
    <p v-else-if="!rows.length" class="m-0 rounded-xl bg-[var(--varo-agent-fill)] p-4 text-[var(--varo-agent-text)]" role="status">
      暂无长期记忆
    </p>
    <template v-else>
      <p v-if="disabled" class="m-0 text-[var(--varo-agent-text)]" role="status">
        记忆管理已停用
      </p>
      <VCard v-for="row in rows" :key="row.key" variant="outline" :aria-label="row.title" :data-memory-key="row.key" @keydown.esc="escape($event, row)">
        <div class="grid min-w-0 grid-cols-1 gap-3">
          <div class="flex min-w-0 flex-wrap items-center gap-2">
            <h3 class="m-0 min-w-0 flex-1 basis-24 break-all text-base font-semibold">
              {{ row.title }}
            </h3>
            <span v-if="row.readonly" class="text-xs text-[var(--varo-agent-text)]">只读</span>
            <span v-if="row.paused" class="rounded-full bg-[var(--varo-agent-fill)] px-2 py-1 text-xs text-[var(--varo-agent-text)]">已暂停</span>
            <span v-else class="rounded-full bg-[var(--varo-agent-success-soft)] px-2 py-1 text-xs text-[var(--varo-ui-success-text)]">使用中</span>
          </div>
          <div v-if="row.mode === 'edit'" class="grid min-w-0 grid-cols-1 gap-1">
            <VInput
              type="textarea" :rows="3" :value="row.draft" :aria-label="row.inputLabel" :disabled="row.locked"
              :invalid="!!row.validation" :error-message="row.validation" @update:value="act({ key: row.key, kind: 'input', text: $event })"
            />
            <span class="text-right text-xs tabular-nums text-[var(--varo-agent-text)]">{{ row.draft.length }}/{{ memoryTextLimit }}</span>
          </div>
          <p v-else class="m-0 min-w-0 whitespace-pre-wrap break-all leading-6 text-[var(--varo-agent-text)]">
            {{ row.text }}
          </p>
          <p v-if="row.saving" class="m-0 text-[var(--varo-ui-primary-text)]" role="status">
            正在保存
          </p>
          <p v-else-if="row.error" class="m-0 whitespace-pre-wrap break-all text-[var(--varo-ui-danger-text)]" role="alert">
            {{ row.error }}
          </p>
          <template v-if="!row.readonly">
            <div v-if="row.mode === 'edit'" class="flex flex-wrap justify-end gap-2">
              <VButton variant="outline" :aria-label="row.cancelEditLabel" :disabled="row.locked" @click="act({ key: row.key, kind: 'cancel' })">
                取消编辑
              </VButton>
              <VButton :aria-label="row.saveLabel" :disabled="row.saveDisabled" @click="act({ key: row.key, kind: 'save' })">
                {{ row.saveText }}
              </VButton>
            </div>
            <template v-else-if="row.mode === 'confirm'">
              <p class="m-0 break-all font-semibold" role="status">
                确认删除「{{ row.title }}」？删除后将不再使用这条记忆。
              </p>
              <div class="flex flex-wrap justify-end gap-2">
                <VButton class="agent-memory__cancel" variant="outline" :aria-label="row.cancelDeleteLabel" @click="act({ key: row.key, kind: 'cancel' })">
                  取消删除
                </VButton>
                <VButton tone="danger" :aria-label="row.confirmLabel" @click="act({ key: row.key, kind: 'confirm' })">
                  确认删除
                </VButton>
              </div>
            </template>
            <template v-else>
              <span v-if="row.error && !row.locked" class="text-xs text-[var(--varo-agent-text)]">请重新操作，删除需再次确认。</span>
              <div class="flex flex-wrap justify-end gap-2">
                <VButton class="agent-memory__edit" variant="outline" :aria-label="row.editLabel" :disabled="row.locked" @click="act({ key: row.key, kind: 'edit' })">
                  编辑
                </VButton>
                <VButton variant="outline" :aria-label="row.toggleLabel" :disabled="row.locked" @click="act({ key: row.key, kind: row.paused ? 'resume' : 'pause' })">
                  {{ row.toggleText }}
                </VButton>
                <VButton class="agent-memory__delete" variant="text" tone="danger" :aria-label="row.deleteLabel" :disabled="row.locked" @click="act({ key: row.key, kind: 'delete' })">
                  删除
                </VButton>
              </div>
            </template>
          </template>
        </div>
      </VCard>
    </template>
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-card.css';
@import '../../styles/varo-icon.css';
@import '../../styles/varo-input.css';
@import '../../styles/varo-agent.css';
</style>
