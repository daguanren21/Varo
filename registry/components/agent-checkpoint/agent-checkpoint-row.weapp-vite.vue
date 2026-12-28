<script setup lang="ts">
import type { CheckpointAction, CheckpointRow } from './agent-checkpoint.types'
import { computed, watch } from 'wevu'
import VButton from '../ui/v-button.vue'

defineOptions({ properties: { row: { type: null, value: null } } })
const props = defineProps<{ row: CheckpointRow | null, failed: boolean }>()
const emit = defineEmits<{ action: [action: CheckpointAction] }>()
const statusClass = computed(() => props.row?.current ? 'font-semibold text-[var(--varo-ui-primary-text)]' : 'font-semibold')
const disclosure = computed(() => props.row?.selected ? '收起快照' : '查看快照')
// Keep the first supplied key across native initialization and queued child clicks.
let key: string | undefined
watch(() => props.row?.key, (value) => { key ??= value }, { immediate: true, flush: 'sync' })

function act(kind: CheckpointAction['kind']) {
  if (key && key === props.row?.key && !props.row.disabled) { emit('action', { key, kind }) }
}
</script>

<template>
  <view v-if="row" class="grid min-w-0 grid-cols-1 gap-1" role="listitem">
    <VButton block variant="outline" class-name="agent-checkpoint__preview min-w-0" :aria-label="row.label" :aria-pressed="row.selected" :disabled="row.disabled" @click="act('preview')">
      <view class="flex w-full min-w-0 items-center gap-3 py-2 text-left">
        <view class="grid min-w-0 flex-1 gap-1">
          <text class="break-all text-sm leading-5">
            {{ row.title }}
          </text>
          <view class="flex min-w-0 flex-wrap items-center gap-x-2 text-xs font-normal leading-4 text-[var(--varo-agent-text)]">
            <text class="min-w-0 break-all tabular-nums">
              {{ row.timeLabel }}
            </text>
            <text v-if="row.status" :class="statusClass">
              {{ row.status }}
            </text>
          </view>
        </view>
        <text class="shrink-0 text-xs leading-5 text-[var(--varo-ui-primary-text)]">
          {{ disclosure }}
        </text>
      </view>
    </VButton>
    <view v-if="row.selected" class="grid min-w-0 grid-cols-1 gap-3 rounded-lg bg-[var(--varo-agent-fill)] p-3">
      <text class="whitespace-pre-wrap break-all leading-6 text-[var(--varo-agent-text)]">
        {{ row.summary }}
      </text>
      <template v-if="row.confirming">
        <text class="break-all font-semibold" role="status">
          确认从「{{ row.title }}」重新开始？
        </text>
        <view class="flex flex-wrap justify-end gap-2">
          <VButton variant="outline" aria-label="取消恢复" @click="act('cancel')">
            取消恢复
          </VButton>
          <VButton aria-label="确认恢复" @click="act('confirm')">
            确认恢复
          </VButton>
        </view>
      </template>
      <template v-else-if="row.restorable">
        <text v-if="failed && !row.disabled" class="text-xs text-[var(--varo-agent-text)]">
          可再次确认后重试。
        </text>
        <VButton block :disabled="row.disabled" aria-label="从此处重新开始" @click="act('restart')">
          从此处重新开始
        </VButton>
      </template>
    </view>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
