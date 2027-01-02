<script setup lang="ts">
import type { ArtifactReviewAction, ArtifactReviewEditor } from './agent-artifact-review.types'
import { computed, onBeforeUnmount, watch } from 'wevu'
import VButton from '../ui/v-button.vue'
import VInput from '../ui/v-input.vue'

defineOptions({ properties: { step: { type: null, value: null } } })
const props = defineProps<{ step: ArtifactReviewEditor | null, title: string, locked: boolean }>()
const emit = defineEmits<{ action: [action: ArtifactReviewAction] }>()
const hasText = computed(() => Boolean(props.step?.draft.trim()))
const needsText = computed(() => props.locked || !hasText.value)
// Bind to the first real step, never a replacement at the same native loop index.
let key: number | undefined
let disposed = false
watch(() => props.step?.key, (value) => { key ??= value }, { immediate: true, flush: 'sync' })
onBeforeUnmount(() => { disposed = true })

function act(type: ArtifactReviewAction['type'], value = '') {
  if (disposed || props.locked || key == null || key !== props.step?.key) { return }
  if (type === 'edit') { emit('action', { key, type, value }) }
  else { emit('action', { key, type }) }
}
</script>

<template>
  <view v-if="step" class="grid min-w-0 grid-cols-1 gap-2">
    <template v-if="step.confirming">
      <view class="grid min-w-0 grid-cols-1 gap-1 rounded-r-xl border-l-[3px] border-[var(--varo-agent-primary)] bg-[var(--varo-agent-primary-soft)] p-3" role="status">
        <text class="font-semibold text-[var(--varo-ui-primary-text)] [overflow-wrap:anywhere]">
          确认通过「{{ title }}」？
        </text>
        <text v-if="hasText" class="text-xs leading-[18px]">
          未提交的批注不会一起发送。
        </text>
      </view>
      <view class="grid min-w-0 grid-cols-2 gap-2">
        <VButton block variant="outline" aria-label="取消通过" @click="act('cancel')">
          取消通过
        </VButton>
        <VButton block :disabled="locked" aria-label="确认通过" @click="act('approve')">
          确认通过
        </VButton>
      </view>
    </template>
    <template v-else>
      <VInput
        type="textarea" :rows="2" :value="step.draft" :disabled="locked" aria-label="评审意见" placeholder="填写批注或修改原因"
        @update:value="act('edit', $event)"
      />
      <view class="grid min-w-0 grid-cols-3 gap-2 text-sm">
        <VButton block class-name="agent-workbench-action min-w-0 !px-1 !text-sm !leading-5" variant="ghost" :disabled="needsText" aria-label="添加批注" @click="act('comment')">
          添加批注
        </VButton>
        <VButton block class-name="agent-workbench-action min-w-0 !px-1 !text-sm !leading-5" variant="outline" :disabled="needsText" aria-label="要求修改" @click="act('request-changes')">
          要求修改
        </VButton>
        <VButton block class-name="agent-workbench-action min-w-0 !px-1 !text-sm !leading-5" :disabled="locked" aria-label="通过版本" @click="act('start')">
          通过版本
        </VButton>
      </view>
    </template>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
