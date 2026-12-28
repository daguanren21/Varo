<script setup lang="ts">
import type { MemoryAction, MemoryRow } from './agent-memory-panel.types'
import { computed, onBeforeUnmount, watch } from 'wevu'
import VButton from '../ui/v-button.vue'
import VCard from '../ui/v-card.vue'
import VInput from '../ui/v-input.vue'
import { memoryTextLimit } from './agent-memory-panel.types'

defineOptions({ properties: { row: { type: null, value: null } } })
const props = defineProps<{ row: MemoryRow | null }>()
const emit = defineEmits<{ action: [action: MemoryAction] }>()
const invalid = computed(() => Boolean(props.row?.validation))
// Native attachment can precede the first row. A delayed tap belongs only to that rendered session.
let key: string | undefined
let disposed = false
watch(() => props.row?.key, (value) => { key ||= value }, { immediate: true, flush: 'sync' })
onBeforeUnmount(() => { disposed = true })

function act(kind: Exclude<MemoryAction['kind'], 'input'>) {
  if (!disposed && key && key === props.row?.key && !props.row.locked) { emit('action', { key, kind }) }
}
function input(text: string) {
  if (!disposed && key && key === props.row?.key && !props.row.locked) { emit('action', { key, kind: 'input', text }) }
}
</script>

<template>
  <VCard v-if="row && row.key" variant="outline" role="group" :aria-label="row.title">
    <view class="grid min-w-0 grid-cols-1 gap-3">
      <view class="flex min-w-0 flex-wrap items-center gap-2">
        <text class="min-w-0 flex-1 basis-24 break-all text-base font-semibold">
          {{ row.title }}
        </text>
        <text v-if="row.readonly" class="text-xs text-[var(--varo-agent-text)]">
          只读
        </text>
        <text v-if="row.paused" class="rounded-full bg-[var(--varo-agent-fill)] px-2 py-1 text-xs text-[var(--varo-agent-text)]">
          已暂停
        </text>
        <text v-else class="rounded-full bg-[var(--varo-agent-success-soft)] px-2 py-1 text-xs text-[var(--varo-ui-success-text)]">
          使用中
        </text>
      </view>
      <view v-if="row.mode === 'edit'" class="grid min-w-0 grid-cols-1 gap-1">
        <VInput
          type="textarea" :rows="3" :value="row.draft" :aria-label="row.inputLabel" :disabled="row.locked"
          :invalid="invalid" :error-message="row.validation" @update:value="input"
        />
        <text class="text-right text-xs tabular-nums text-[var(--varo-agent-text)]">
          {{ row.draft.length }}/{{ memoryTextLimit }}
        </text>
      </view>
      <text v-else class="min-w-0 whitespace-pre-wrap break-all leading-6 text-[var(--varo-agent-text)]">
        {{ row.text }}
      </text>
      <text v-if="row.saving" class="text-[var(--varo-ui-primary-text)]" role="status">
        正在保存
      </text>
      <text v-else-if="row.error" class="whitespace-pre-wrap break-all text-[var(--varo-ui-danger-text)]" role="alert">
        {{ row.error }}
      </text>
      <template v-if="!row.readonly">
        <view v-if="row.mode === 'edit'" class="flex flex-wrap justify-end gap-2">
          <VButton variant="outline" :aria-label="row.cancelEditLabel" :disabled="row.locked" @click="act('cancel')">
            取消编辑
          </VButton>
          <VButton :aria-label="row.saveLabel" :disabled="row.saveDisabled" @click="act('save')">
            {{ row.saveText }}
          </VButton>
        </view>
        <template v-else-if="row.mode === 'confirm'">
          <text class="break-all font-semibold" role="status">
            确认删除「{{ row.title }}」？删除后将不再使用这条记忆。
          </text>
          <view class="flex flex-wrap justify-end gap-2">
            <VButton variant="outline" :aria-label="row.cancelDeleteLabel" @click="act('cancel')">
              取消删除
            </VButton>
            <VButton tone="danger" :aria-label="row.confirmLabel" @click="act('confirm')">
              确认删除
            </VButton>
          </view>
        </template>
        <template v-else>
          <text v-if="row.error && !row.locked" class="text-xs text-[var(--varo-agent-text)]">
            请重新操作，删除需再次确认。
          </text>
          <view class="flex flex-wrap justify-end gap-2">
            <VButton variant="outline" :aria-label="row.editLabel" :disabled="row.locked" @click="act('edit')">
              编辑
            </VButton>
            <VButton v-if="row.paused" variant="outline" :aria-label="row.toggleLabel" :disabled="row.locked" @click="act('resume')">
              {{ row.toggleText }}
            </VButton>
            <VButton v-else variant="outline" :aria-label="row.toggleLabel" :disabled="row.locked" @click="act('pause')">
              {{ row.toggleText }}
            </VButton>
            <VButton variant="text" tone="danger" :aria-label="row.deleteLabel" :disabled="row.locked" @click="act('delete')">
              删除
            </VButton>
          </view>
        </template>
      </template>
    </view>
  </VCard>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
