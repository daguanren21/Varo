<script setup lang="ts">
import type { AgentCheckpointIntent, AgentCheckpointProps, CheckpointAction, CheckpointPreview } from './agent-checkpoint.types'
import { computed, nextTick, shallowRef, useId, watch } from 'vue'
import { VButton } from '../ui/button'
import { checkpointAction, checkpointRows } from './agent-checkpoint.types'

const props = defineProps<AgentCheckpointProps>()
const emit = defineEmits<{ restore: [intent: AgentCheckpointIntent] }>()
const container = shallowRef<HTMLElement>()
const panelId = `agent-checkpoint-${useId()}`
const preview = shallowRef<CheckpointPreview | null>(null)
let step = 0
const rows = computed(() => checkpointRows(props, preview.value))

watch(rows, (items) => {
  if (preview.value && !items.some(item => item.selected)) { preview.value = null }
}, { flush: 'sync' })

function act(key: string, kind: CheckpointAction['kind']) {
  const result = checkpointAction(rows.value, { key, kind }, props.currentId, ++step)
  if (!result) { return }
  preview.value = result.preview
  if (result.restore) { emit('restore', result.restore) }
  if (kind !== 'preview') {
    void nextTick(() => {
      const target = kind === 'restart' ? '.agent-checkpoint__cancel' : '.agent-checkpoint__restart'
      container.value?.querySelector<HTMLElement>(target)?.focus()
    })
  }
}

function escape(event: KeyboardEvent) {
  const row = rows.value.find(item => item.selected)
  if (!row || row.disabled) { return }
  event.stopPropagation()
  if (row.confirming) { act(row.key, 'cancel') }
  else {
    container.value?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus()
    preview.value = null
  }
}
</script>

<template>
  <section ref="container" class="agent-checkpoint grid min-w-0 grid-cols-1 gap-2 text-sm text-[var(--varo-agent-foreground)]" aria-label="检查点历史" @keydown.esc="escape">
    <p v-if="restoring" class="m-0 text-[var(--varo-ui-primary-text)]" role="status">
      正在恢复快照
    </p>
    <p v-else-if="disabled" class="m-0 text-[var(--varo-agent-text)]" role="status">
      检查点已停用
    </p>
    <p v-if="error" class="m-0 whitespace-pre-wrap break-all text-[var(--varo-ui-danger-text)]" role="alert">
      {{ error }}
    </p>
    <ol v-if="rows.length" class="m-0 grid min-w-0 list-none grid-cols-1 gap-2 p-0">
      <li v-for="row in rows" :key="row.id" class="grid min-w-0 grid-cols-1 gap-1" :aria-current="row.current ? 'step' : undefined">
        <VButton
          block variant="outline" class="agent-checkpoint__preview box-border min-w-0" :aria-label="row.label"
          :aria-expanded="row.selected" :aria-controls="row.selected ? panelId : undefined" :disabled="row.disabled"
          @click="act(row.key, 'preview')"
        >
          <span class="flex w-full min-w-0 items-center gap-3 py-2 text-left">
            <span class="grid min-w-0 flex-1 gap-1">
              <span class="break-all text-sm leading-5">{{ row.title }}</span>
              <span class="flex min-w-0 flex-wrap items-center gap-x-2 text-xs font-normal leading-4 text-[var(--varo-agent-text)]">
                <span class="min-w-0 break-all tabular-nums">{{ row.timeLabel }}</span>
                <span v-if="row.status" class="font-semibold" :class="{ 'text-[var(--varo-ui-primary-text)]': row.current }">{{ row.status }}</span>
              </span>
            </span>
            <span class="shrink-0 text-xs leading-5 text-[var(--varo-ui-primary-text)]">{{ row.selected ? '收起快照' : '查看快照' }}</span>
          </span>
        </VButton>
        <div v-if="row.selected" :id="panelId" class="grid min-w-0 grid-cols-1 gap-3 rounded-lg bg-[var(--varo-agent-fill)] p-3">
          <p class="m-0 whitespace-pre-wrap break-all leading-6 text-[var(--varo-agent-text)]">
            {{ row.summary }}
          </p>
          <template v-if="row.confirming">
            <p class="m-0 break-all font-semibold" role="status">
              确认从「{{ row.title }}」重新开始？
            </p>
            <div class="flex flex-wrap justify-end gap-2">
              <VButton class="agent-checkpoint__cancel" variant="outline" aria-label="取消恢复" @click="act(row.key, 'cancel')">
                取消恢复
              </VButton>
              <VButton aria-label="确认恢复" @click="act(row.key, 'confirm')">
                确认恢复
              </VButton>
            </div>
          </template>
          <template v-else-if="row.restorable">
            <span v-if="error && !row.disabled" class="text-xs text-[var(--varo-agent-text)]">可再次确认后重试。</span>
            <VButton class="agent-checkpoint__restart" block :disabled="row.disabled" aria-label="从此处重新开始" @click="act(row.key, 'restart')">
              从此处重新开始
            </VButton>
          </template>
        </div>
      </li>
    </ol>
    <p v-else class="m-0 text-[var(--varo-agent-text)]" role="status">
      暂无检查点
    </p>
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-agent.css';
</style>
