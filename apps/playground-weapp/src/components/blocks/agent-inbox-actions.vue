<script setup lang="ts">
import { onBeforeUnmount, watch } from 'wevu'
import VButton from '../ui/v-button.vue'

const props = withDefaults(defineProps<{
  actionKey: string
  openText: string
  openVariant?: 'outline' | 'ghost'
  openLabel: string
  retryLabel: string
  retryable: boolean
  disabled: boolean
}>(), { openVariant: 'outline' })
const emit = defineEmits<{ request: [intent: { key: string, action: 'open' | 'retry' }] }>()
// Native setup can precede binding. Never retarget a queued tap to a replacement row.
let key = ''
watch(() => props.actionKey, (value) => {
  if (!key && value) { key = value }
}, { immediate: true, flush: 'sync' })
let disposed = false
onBeforeUnmount(() => { disposed = true })

function request(action: 'open' | 'retry') {
  if (disposed || !key || key !== props.actionKey || props.disabled) { return }
  if (action === 'retry' && !props.retryable) { return }
  emit('request', { key, action })
}
</script>

<template>
  <view class="flex min-w-0 flex-wrap justify-end gap-2 text-sm">
    <VButton :variant="openVariant" tone="default" class-name="!min-h-10 !px-3" :aria-label="openLabel" :disabled="disabled" @click="request('open')">
      {{ openText }}
    </VButton>
    <VButton v-if="retryable" variant="outline" class-name="!min-h-10 !px-3" :aria-label="retryLabel" :disabled="disabled" @click="request('retry')">
      重试
    </VButton>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
