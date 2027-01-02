<script setup lang="ts">
import type { AgentContextSegment } from './agent-context-meter.types'
import { computed, shallowRef } from 'wevu'
import VButton from '../ui/v-button.vue'
import VDrawer from '../ui/v-drawer.vue'
import { contextBudget, contextTokens } from './agent-context-meter.types'

defineOptions({
  properties: {
    segments: { type: Array, value: [] },
    limit: { type: null, value: null },
    warnAt: { type: null, value: null },
    dangerAt: { type: null, value: null },
  },
})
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
const open = shallowRef(false)
const total = computed(() => contextTokens(props.segments))
const showSegments = computed(() => total.value != null && props.segments.length > 0)
const meter = computed(() => contextBudget(total.value, props.limit, props.warnAt, props.dangerAt))
const locked = computed(() => !props.compactable || props.disabled || props.compacting || !meter.value.hasContent)

function setOpen(value: boolean) {
  open.value = value
}

function compact() {
  if (open.value && !locked.value) { emit('compact') }
}
</script>

<template>
  <view class="agent-context-meter min-w-0 max-w-full text-sm text-[var(--varo-ui-text)]" :data-level="meter.level">
    <view class="flex min-w-0 flex-wrap items-center gap-2">
      <VButton class-name="agent-context-meter__trigger max-w-full" shape="round" variant="outline" size="sm" :aria-label="meter.label" @click="setOpen(true)">
        <view class="flex min-w-0 items-center gap-2 leading-5">
          <text class="shrink-0">
            上下文
          </text>
          <view v-if="meter.fill" class="h-1.5 w-12 overflow-hidden rounded-full bg-[var(--varo-ui-fill-darker)]" :style="meter.accent" aria-hidden="true">
            <view class="h-full rounded-full bg-current" :style="meter.fill" />
          </view>
          <text class="min-w-0 break-all tabular-nums" :style="meter.accent">
            {{ meter.value }}
          </text>
        </view>
      </VButton>
      <text v-if="meter.notice && !open" class="text-xs font-semibold" role="status" :style="meter.accent">
        {{ meter.notice }}
      </text>
      <text v-if="meter.invalid && !open" role="alert" :style="meter.accent">
        {{ meter.invalid }}
      </text>
      <text v-if="compacting && !open" role="status">
        正在压缩上下文
      </text>
    </view>
    <text v-if="error && !open" class="mt-2 block whitespace-pre-wrap break-all text-[var(--varo-ui-danger-text)]" role="alert">
      {{ error }}
    </text>
    <VDrawer v-if="open" :open="open" placement="bottom" round safe-area-inset-bottom aria-label="上下文用量明细" @close="setOpen(false)">
      <view class="agent-context-meter__details grid min-w-0 gap-3 p-4">
        <view class="flex flex-wrap items-center justify-between gap-2">
          <text class="text-base font-semibold">
            上下文用量明细
          </text>
          <VButton variant="ghost" size="sm" aria-label="关闭上下文用量明细" @click="setOpen(false)">
            关闭
          </VButton>
        </view>
        <view v-if="meter.usage" class="flex flex-wrap items-baseline justify-between gap-2 break-words tabular-nums">
          <text class="font-semibold">
            {{ meter.usage }}
          </text>
          <text v-if="meter.remaining" :style="meter.accent">
            {{ meter.remaining }}
          </text>
        </view>
        <text v-if="meter.notice" class="text-xs font-semibold" :style="meter.accent">
          {{ meter.notice }}
        </text>
        <scroll-view v-if="showSegments" class="max-h-[42vh] min-w-0" scroll-y aria-label="分项用量">
          <view v-for="segment in segments" :key="segment.id" class="flex min-w-0 items-start justify-between gap-3 py-1">
            <text class="min-w-0 whitespace-pre-wrap break-all text-[var(--varo-ui-text-regular)]">
              {{ segment.label }}
            </text>
            <text class="max-w-[65%] shrink-0 break-all text-right tabular-nums">
              {{ segment.tokens }} tokens
            </text>
          </view>
        </scroll-view>
        <text v-else-if="total === 0">
          暂无分项
        </text>
        <text v-if="meter.invalid" class="text-[var(--varo-ui-danger-text)]" role="alert">
          {{ meter.invalid }}
        </text>
        <text v-if="error" class="whitespace-pre-wrap break-all text-[var(--varo-ui-danger-text)]" role="alert">
          {{ error }}
        </text>
        <text v-if="compacting" role="status">
          正在压缩上下文
        </text>
        <VButton v-if="compactable" class-name="agent-context-meter__compact" variant="outline" size="sm" :disabled="locked" aria-label="压缩上下文" @click="compact">
          压缩上下文
        </VButton>
      </view>
    </VDrawer>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
