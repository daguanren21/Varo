<script setup lang="ts">
import type { AgentRunControlsProps } from './agent-run-controls.types'
import { computed } from 'vue'
import { VButton } from '../ui/button'

const props = withDefaults(defineProps<AgentRunControlsProps>(), {
  running: false,
  retryable: false,
  canQueue: false,
  canInterrupt: false,
  disabled: false,
})
const emit = defineEmits<{ stop: [], retry: [], queue: [], interrupt: [] }>()
const showRetry = computed(() => !props.running && props.retryable)
const showQueue = computed(() => props.running && props.canQueue)
const showInterrupt = computed(() => props.running && props.canInterrupt)

function stop() {
  if (!props.disabled && props.running) { emit('stop') }
}
function retry() {
  if (!props.disabled && showRetry.value) { emit('retry') }
}
function queue() {
  if (!props.disabled && showQueue.value) { emit('queue') }
}
function interrupt() {
  if (!props.disabled && showInterrupt.value) { emit('interrupt') }
}
</script>

<template>
  <div v-if="running || retryable" class="flex min-w-0 flex-wrap items-center gap-2" role="group" aria-label="生成操作">
    <VButton v-if="running" size="sm" variant="outline" :disabled="disabled" aria-label="停止生成" @click="stop">
      停止生成
    </VButton>
    <VButton v-if="showRetry" size="sm" variant="outline" :disabled="disabled" aria-label="重试" @click="retry">
      重试
    </VButton>
    <VButton v-if="showQueue" size="sm" variant="outline" :disabled="disabled" aria-label="加入队列" @click="queue">
      加入队列
    </VButton>
    <VButton v-if="showInterrupt" size="sm" variant="ghost" :disabled="disabled" aria-label="中断并发送" @click="interrupt">
      中断并发送
    </VButton>
  </div>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
</style>
