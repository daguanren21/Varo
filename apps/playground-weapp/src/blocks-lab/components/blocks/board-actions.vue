<script setup lang="ts">
import type { BoardIntent, BoardRow } from './task-board-actions'
import { onBeforeUnmount, watch } from 'wevu'
import VButton from '../../../components/ui/v-button.vue'

const props = defineProps<{ card: BoardRow, revision: number }>()
const emit = defineEmits<{ request: [payload: { revision: number, intent: BoardIntent }] }>()

// Runtime loop indices resolve against current data. A request must refer to
// the card and grants that were bound to this instance, even after a reorder.
let original = 0
watch(() => props.revision, (value) => {
  if (value && !original) { original = value }
}, { immediate: true, flush: 'sync' })
let disposed = false
onBeforeUnmount(() => { disposed = true })

function request(action: BoardIntent['action'], destination?: string) {
  if (disposed || !original || original !== props.revision || props.card.locked) { return }
  const { id, columnId } = props.card
  if (action === 'select' && !props.card.selected) {
    emit('request', { revision: original, intent: { action, id } })
  }
  else if (action === 'approve' && !props.card.approvalLocked) {
    emit('request', { revision: original, intent: { action, id, columnId } })
  }
  else if (action === 'move' && destination && props.card.destinations.some(item => item.id === destination && !item.locked)) {
    emit('request', { revision: original, intent: { action, id, fromColumnId: columnId, toColumnId: destination } })
  }
}
</script>

<template>
  <view v-if="card" class="grid min-w-0 gap-2">
    <view class="flex flex-wrap gap-2">
      <VButton variant="outline" :aria-label="card.selectLabel" :aria-pressed="card.selected" :disabled="card.locked || card.selected" @click="request('select')">
        Inspect task
      </VButton><VButton variant="outline" :aria-label="card.approveLabel" :disabled="card.approvalLocked" @click="request('approve')">
        Approve task
      </VButton>
    </view>
    <VButton v-for="destination in card.destinations" :key="destination.id" variant="outline" :aria-label="destination.label" :disabled="destination.locked" @click="request('move', destination.id)">
      <text class="whitespace-normal break-words">
        {{ destination.text }}
      </text>
    </VButton>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
