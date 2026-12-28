<script setup lang="ts">
import { onBeforeUnmount, watch } from 'wevu'
import VButton from '../ui/v-button.vue'

const props = defineProps<{ actionKey: string, disabled: boolean, acknowledging?: boolean }>()
const emit = defineEmits<{ request: [key: string] }>()
// Ignore the native empty initial value and bind only to the first displayed summary.
let key = ''
watch(() => props.actionKey, (value) => {
  if (!key && value) { key = value }
}, { immediate: true, flush: 'sync' })
let disposed = false
onBeforeUnmount(() => { disposed = true })

function request() {
  if (!disposed && key && key === props.actionKey && !props.disabled) { emit('request', key) }
}
</script>

<template>
  <VButton variant="outline" class-name="!min-h-10 !px-3 !text-sm" :disabled="disabled" :loading="acknowledging" loading-text="标为已读" aria-label="标为已读" @click="request">
    标为已读
  </VButton>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
