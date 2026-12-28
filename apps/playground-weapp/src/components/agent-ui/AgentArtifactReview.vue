<script setup lang="ts">
import type { AgentArtifactReviewIntent, AgentArtifactReviewProps, ArtifactReviewAction } from './agent-artifact-review.types'
import { computed, onBeforeUnmount, shallowRef, watch } from 'wevu'
import VCard from '../ui/v-card.vue'
import AgentArtifactReviewEditor from './agent-artifact-review-editor.vue'
import { applyArtifactReviewAction, artifactReviewBadge, artifactReviewStep } from './agent-artifact-review.types'

defineOptions({ properties: { target: { type: null, value: null } } })
const props = withDefaults(defineProps<AgentArtifactReviewProps>(), { disabled: false, busy: false })
const emit = defineEmits<{ review: [intent: AgentArtifactReviewIntent] }>()
const badge = computed(() => artifactReviewBadge(props.target))
const status = computed(() => props.busy ? '提交中' : badge.value?.label)
const reason = computed(() => props.target?.review.status === 'changes-requested' ? props.target.review.reason : '')
const locked = computed(() => props.disabled || props.busy)
const editor = shallowRef(artifactReviewStep())
const steps = computed(() => props.target?.review.status === 'pending' ? [editor.value] : [])
let disposed = false
onBeforeUnmount(() => { disposed = true })

watch([() => props.target?.fileId, () => props.target?.versionId, () => props.target?.review.status], () => {
  editor.value = artifactReviewStep(editor.value.key + 1)
}, { flush: 'sync' })
watch(locked, () => {
  editor.value = artifactReviewStep(editor.value.key + 1, editor.value.draft)
}, { flush: 'sync' })

function act(action: ArtifactReviewAction) {
  if (disposed) { return }
  const result = applyArtifactReviewAction(props, editor.value, action)
  if (!result) { return }
  editor.value = result.editor
  if (result.intent) { emit('review', result.intent) }
}
</script>

<template>
  <VCard v-if="target && badge" variant="outline" :padding="false" class-name="min-w-0 !border-[var(--varo-ui-border-lighter)]" role="group" aria-label="版本评审">
    <view class="agent-artifact-review grid min-w-0 grid-cols-1 gap-3 p-3 text-sm leading-[22px] text-[var(--varo-agent-foreground)]" :aria-busy="busy" :data-status="target.review.status">
      <view class="flex min-w-0 items-start justify-between gap-2">
        <text class="min-w-0 text-base font-semibold tabular-nums [overflow-wrap:anywhere]">
          {{ target.title }}
        </text>
        <text class="shrink-0 rounded-full px-2.5 py-1 text-xs leading-[18px] font-medium" :class="badge.color" role="status">
          {{ status }}
        </text>
      </view>
      <text v-if="reason" class="rounded-r-xl border-l-[3px] border-[var(--varo-agent-warning)] bg-[var(--varo-agent-warning-soft)] px-3 py-2 whitespace-pre-wrap [overflow-wrap:anywhere]">
        修改原因：{{ reason }}
      </text>
      <view v-if="target.annotations.length" class="grid min-w-0 grid-cols-1 gap-2" role="list" aria-label="版本批注">
        <view v-for="note in target.annotations" :key="note.id" class="grid min-w-0 grid-cols-1 gap-1 rounded-r-xl border-l-[3px] border-[var(--varo-agent-primary)] bg-[var(--varo-agent-primary-soft)] px-3 py-2 [overflow-wrap:anywhere]" role="listitem">
          <text class="font-semibold text-[var(--varo-ui-primary-text)]">
            {{ note.author }}
          </text>
          <text class="whitespace-pre-wrap">
            {{ note.text }}
          </text>
        </view>
      </view>
      <text v-else class="text-xs leading-[18px] text-[var(--varo-agent-text)]">
        此版本暂无批注
      </text>
      <AgentArtifactReviewEditor v-for="step in steps" :key="step.key" :step="step" :title="target.title" :locked="locked" @action="act" />
    </view>
  </VCard>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
