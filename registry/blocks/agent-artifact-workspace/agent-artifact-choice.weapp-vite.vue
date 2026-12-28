<script setup lang="ts">
import type { ArtifactChoice } from './agent-artifact-workspace.types'
import { computed, onBeforeUnmount, watch } from 'wevu'
import VButton from '../ui/v-button.vue'

defineOptions({ options: { virtualHost: true }, properties: { choice: { type: null, value: null } } })
const props = defineProps<{ choice: ArtifactChoice | null }>()
const emit = defineEmits<{ choose: [key: string] }>()
const labelClass = computed(() => props.choice?.selected ? 'font-semibold text-[var(--varo-ui-primary-text)]' : 'font-normal text-[var(--varo-agent-text)]')
let key: string | undefined
let disposed = false
watch(() => props.choice?.key, (value) => { key ??= value }, { immediate: true, flush: 'sync' })
onBeforeUnmount(() => { disposed = true })

function choose() {
  if (!disposed && key && key === props.choice?.key && !props.choice.disabled) { emit('choose', key) }
}
</script>

<template>
  <VButton
    v-if="choice" block size="sm" class-name="!min-h-10 min-w-0 !rounded-lg !border-transparent !px-1" :variant="choice.variant" :aria-label="choice.label"
    :aria-pressed="choice.selected" :disabled="choice.disabled" @click="choose"
  >
    <text class="min-w-0 py-1 text-sm leading-5 whitespace-pre-wrap break-all tabular-nums" :class="labelClass">
      {{ choice.label }}
    </text>
  </VButton>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
