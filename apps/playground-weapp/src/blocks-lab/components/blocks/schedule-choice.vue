<script setup lang="ts">
import { onBeforeUnmount, watch } from 'wevu'
import VButton from '../../../components/ui/v-button.vue'

const props = defineProps<{
  actionKey: string
  label: string
  text: string
  selected: boolean
  disabled: boolean
}>()
const emit = defineEmits<{ request: [key: string] }>()

// A Wevu loop expression resolves against the latest index. Capture this
// keyed control's first binding instead, even when setup precedes binding.
let original = ''
watch(() => props.actionKey, (key) => {
  if (!original && key) { original = key }
}, { immediate: true, flush: 'sync' })
let disposed = false
onBeforeUnmount(() => { disposed = true })

function request() {
  if (!disposed && original && original === props.actionKey && !props.disabled) { emit('request', original) }
}
</script>

<template>
  <VButton variant="outline" :aria-label="label" :aria-pressed="selected" :disabled="disabled" @click="request">
    {{ text }}<text v-if="selected">
      (selected)
    </text>
  </VButton>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
