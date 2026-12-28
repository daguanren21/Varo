<script setup lang="ts">
import type { voiceStatus } from './agent-voice-note.types'
import { computed, shallowRef, watch } from 'wevu'
import VButton from '../ui/v-button.vue'
import VTextarea from '../ui/v-textarea.vue'

defineOptions({ properties: { takeId: { type: null, value: null } } })
const props = defineProps<{ takeId: number | null, phase: keyof typeof voiceStatus, startDisabled: boolean }>()
const emit = defineEmits<{
  start: [id: number]
  stop: [id: number]
  confirm: [review: { id: number, note: string }]
  discard: [id: number]
}>()
const stopDisabled = computed(() => props.phase !== 'recording')
const note = shallowRef('')
// Never retarget a queued native button event to a replacement recording.
let id: number | undefined
watch(() => props.takeId, (value) => {
  if (value != null) { id ??= value }
}, { immediate: true, flush: 'sync' })

function start() {
  if (id != null && props.takeId === id && props.phase === 'idle' && !props.startDisabled) { emit('start', id) }
}
function stop() {
  if (id != null && props.takeId === id && !stopDisabled.value) { emit('stop', id) }
}
function confirm() {
  if (id != null && props.takeId === id && props.phase === 'review') { emit('confirm', { id, note: note.value }) }
}
function discard() {
  if (id != null && props.takeId === id && props.phase !== 'idle') { emit('discard', id) }
}
</script>

<template>
  <VButton v-if="phase === 'idle'" block size="lg" :disabled="startDisabled" aria-label="开始录音" @click="start">
    开始录音
  </VButton>
  <view v-else-if="phase === 'review'" class="grid min-w-0 grid-cols-1 gap-4">
    <view class="grid min-w-0 grid-cols-1 gap-2">
      <text class="text-[var(--varo-agent-text)]">
        附加说明（选填）
      </text>
      <VTextarea :value="note" :rows="2" aria-label="附加说明（选填）" placeholder="写下这段录音的要点" @update:value="note = $event" />
    </view>
    <view class="grid grid-cols-2 gap-2">
      <VButton block variant="outline" size="lg" aria-label="丢弃录音" @click="discard">
        丢弃录音
      </VButton>
      <VButton block size="lg" aria-label="确认发送" @click="confirm">
        确认发送
      </VButton>
    </view>
  </view>
  <view v-else class="grid grid-cols-2 gap-2">
    <VButton block variant="outline" size="lg" aria-label="取消录音" @click="discard">
      取消录音
    </VButton>
    <VButton block size="lg" :disabled="stopDisabled" aria-label="结束录音" @click="stop">
      结束录音
    </VButton>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
