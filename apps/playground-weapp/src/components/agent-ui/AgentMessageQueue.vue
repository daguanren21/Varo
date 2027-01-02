<script setup lang="ts">
import type { AgentQueueItem } from './agent-run-controls.types'
import { computed } from 'wevu'
import AgentQueueRow from './agent-queue-row.vue'
import { agentQueueRows } from './agent-run-controls.types'

defineOptions({ properties: { items: { type: Array, value: [] } } })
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
  <view v-if="rows.length" class="grid min-w-0 gap-1 text-[var(--varo-ui-text)]" role="region" aria-label="消息队列">
    <text class="text-xs font-semibold text-[var(--varo-ui-text-regular)]" role="status">
      待发送 {{ rows.length }} 条
    </text>
    <view class="grid min-w-0" role="list">
      <AgentQueueRow v-for="row in rows" :key="row.id" :item-id="row.id" :message="row.text" :disabled="row.disabled" :cancel-label="row.cancelLabel" @cancel="cancel" />
    </view>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
