<script setup lang="ts">
import VButton from '../ui/v-button.vue'

const props = defineProps<{
  itemId: string
  message: string
  cancelLabel: string
  disabled: boolean
}>()
const emit = defineEmits<{ cancel: [id: string] }>()
// A queued native click must retain its message ID even when the queue drains.
const id = props.itemId
function cancel() {
  if (!props.disabled) { emit('cancel', id) }
}
</script>

<template>
  <view class="flex min-w-0 items-start gap-2 border-t border-[var(--varo-ui-border-lighter)] py-1" role="listitem">
    <text class="min-w-0 flex-1 whitespace-pre-wrap break-all py-1 text-sm leading-6">
      {{ message }}
    </text>
    <VButton size="sm" variant="text" tone="default" :disabled="disabled" :aria-label="cancelLabel" @click="cancel">
      取消排队
    </VButton>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
