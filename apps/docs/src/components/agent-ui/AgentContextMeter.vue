<script setup lang="ts">
import type { AgentContextSegment } from './agent-context-meter.types'
import { computed, shallowRef, useId } from 'vue'
import { VButton } from '../ui/button'
import { contextBudget, contextTokens } from './agent-context-meter.types'

const props = defineProps<{
  segments: readonly AgentContextSegment[]
  limit?: number
  warnAt?: number
  dangerAt?: number
  compactable?: boolean
  compacting?: boolean
  disabled?: boolean
  error?: string
}>()
const emit = defineEmits<{ compact: [] }>()
const trigger = shallowRef<InstanceType<typeof VButton>>()
const panelId = `agent-context-${useId()}`
const open = shallowRef(false)
const total = computed(() => contextTokens(props.segments))
const meter = computed(() => contextBudget(total.value, props.limit, props.warnAt, props.dangerAt))
const locked = computed(() => !props.compactable || props.disabled || props.compacting || !meter.value.hasContent)

function escape(event: KeyboardEvent) {
  if (!open.value) { return }
  event.stopPropagation()
  open.value = false
  trigger.value?.$el.focus()
}

function compact() {
  if (open.value && !locked.value) { emit('compact') }
}
</script>

<template>
  <div class="agent-context-meter min-w-0 max-w-full text-sm text-[var(--varo-ui-text)]" :data-level="meter.level" @keydown.esc="escape">
    <div class="flex min-w-0 flex-wrap items-center gap-2">
      <VButton
        ref="trigger"
        class="agent-context-meter__trigger box-border max-w-full"
        shape="round"
        variant="outline"
        size="sm"
        :aria-label="meter.label"
        :aria-expanded="open"
        :aria-controls="open ? panelId : undefined"
        @click="open = !open"
      >
        <span class="flex min-w-0 items-center gap-2 leading-5">
          <span class="shrink-0">上下文</span>
          <span v-if="meter.fill" class="h-1.5 w-12 overflow-hidden rounded-full bg-[var(--varo-ui-fill-darker)]" :style="meter.accent" aria-hidden="true">
            <span class="block h-full rounded-full bg-current" :style="meter.fill" />
          </span>
          <span class="min-w-0 break-all tabular-nums" :style="meter.accent">{{ meter.value }}</span>
        </span>
      </VButton>
      <span v-if="meter.notice" class="text-xs font-semibold" role="status" :style="meter.accent">{{ meter.notice }}</span>
      <span v-if="meter.invalid && !open" role="alert" :style="meter.accent">{{ meter.invalid }}</span>
      <span v-if="compacting" role="status">正在压缩上下文</span>
    </div>
    <section
      v-if="open"
      :id="panelId"
      class="agent-context-meter__details mt-2 box-border max-h-[60vh] min-w-0 overflow-y-auto rounded-xl border border-solid border-[var(--varo-ui-border-light)] bg-[var(--varo-ui-surface)] p-3 focus-visible:outline-[var(--varo-ui-focus)]"
      aria-label="上下文用量明细"
      tabindex="0"
    >
      <div class="grid min-w-0 gap-3">
        <div v-if="meter.usage" class="flex flex-wrap items-baseline justify-between gap-2 break-words tabular-nums">
          <strong>{{ meter.usage }}</strong>
          <span v-if="meter.remaining" :style="meter.accent">{{ meter.remaining }}</span>
        </div>
        <ul v-if="total != null && segments.length" class="m-0 grid min-w-0 list-none gap-2 p-0" aria-label="分项用量">
          <li v-for="segment in segments" :key="segment.id" class="flex min-w-0 items-start justify-between gap-3">
            <span class="min-w-0 whitespace-pre-wrap break-all text-[var(--varo-ui-text-regular)]">{{ segment.label }}</span>
            <span class="max-w-[65%] shrink-0 break-all text-right tabular-nums">{{ segment.tokens }} tokens</span>
          </li>
        </ul>
        <span v-else-if="total === 0">暂无分项</span>
        <p v-if="meter.invalid" class="m-0 text-[var(--varo-ui-danger-text)]" role="alert">
          {{ meter.invalid }}
        </p>
        <VButton v-if="compactable" class="agent-context-meter__compact justify-self-start" variant="outline" size="sm" :disabled="locked" aria-label="压缩上下文" @click="compact">
          压缩上下文
        </VButton>
      </div>
    </section>
    <p v-if="error" class="mb-0 mt-2 whitespace-pre-wrap break-all text-[var(--varo-ui-danger-text)]" role="alert">
      {{ error }}
    </p>
  </div>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
</style>
