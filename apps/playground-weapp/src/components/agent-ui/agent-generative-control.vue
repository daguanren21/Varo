<script setup lang="ts">
import type { GenerativeUIControl } from './agent-generative-ui.types'
import { onBeforeUnmount, watch } from 'wevu'
import VButton from '../ui/v-button.vue'

defineOptions({ properties: { control: { type: null, value: null } } })
const props = defineProps<{ control: GenerativeUIControl | null }>()
const emit = defineEmits<{ activate: [key: string] }>()
// Native properties may initialize after setup. A queued tap must not follow a reused index.
let key: string | undefined
let disposed = false
watch(() => props.control?.key, (value) => {
  if (value && !key) { key = value }
}, { immediate: true, flush: 'sync' })
onBeforeUnmount(() => { disposed = true })

function activate() {
  const control = props.control
  if (!disposed && key && control?.key === key && !control.disabled && !control.selected) { emit('activate', key) }
}
</script>

<template>
  <VButton v-if="control && control.key" block class-name="!px-2" :variant="control.variant" :aria-label="control.label" :aria-pressed="control.selected" :disabled="control.disabled" @click="activate">
    <text class="min-w-0 break-all py-2 leading-5">
      {{ control.label }}<text v-if="control.selected" class="whitespace-nowrap text-xs">
        · 已选
      </text>
    </text>
  </VButton>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
