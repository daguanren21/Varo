<script setup lang="ts">
import type { AgentQueueItem } from './agent-run-controls.types'
import { computed } from 'vue'
import { VButton } from '../ui/button'
import { agentQueueRows } from './agent-run-controls.types'

const props = withDefaults(defineProps<{
  items: readonly AgentQueueItem[]
  disabled?: boolean
}>(), { disabled: false })
const emit = defineEmits<{ cancel: [id: string] }>()
const rows = computed(() => agentQueueRows(props.items, props.disabled))

function cancel(id: string) {
  const row = rows.value.find(item => item.id === id)
  if (row && !row.disabled) { emit('cancel', id) }
}
</script>

<template>
  <section v-if="rows.length" class="grid min-w-0 gap-1 text-[var(--varo-ui-text)]" aria-label="消息队列">
    <span class="text-xs font-semibold text-[var(--varo-ui-text-regular)]" role="status">待发送 {{ rows.length }} 条</span>
    <ol class="m-0 grid min-w-0 list-none p-0">
      <li v-for="row in rows" :key="row.id" class="flex min-w-0 items-start gap-2 border-t border-[var(--varo-ui-border-lighter)] py-1">
        <span class="min-w-0 flex-1 whitespace-pre-wrap break-all py-1 text-sm leading-6">{{ row.text }}</span>
        <VButton size="sm" variant="text" tone="default" :disabled="row.disabled" :aria-label="row.cancelLabel" @click="cancel(row.id)">
          取消排队
        </VButton>
      </li>
    </ol>
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
</style>
