<script setup lang="ts">
import type { AgentArtifactReviewIntent, AgentArtifactReviewProps, ArtifactReviewAction } from './agent-artifact-review.types'
import { computed, nextTick, onBeforeUnmount, shallowRef, watch } from 'vue'
import { VButton } from '../ui/button'
import { VCard } from '../ui/card'
import { VInput } from '../ui/input'
import { applyArtifactReviewAction, artifactReviewBadge, artifactReviewStep } from './agent-artifact-review.types'

const props = defineProps<AgentArtifactReviewProps>()
const emit = defineEmits<{ review: [intent: AgentArtifactReviewIntent] }>()
const container = shallowRef<HTMLElement>()
const badge = computed(() => artifactReviewBadge(props.target))
const locked = computed(() => Boolean(props.disabled || props.busy))
const editor = shallowRef(artifactReviewStep())
const needsText = computed(() => locked.value || !editor.value.draft.trim())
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
  if (action.type === 'edit') { return }
  void nextTick(() => {
    if (editor.value !== result.editor) { return }
    const selector = result.editor.confirming ? '[aria-label="取消通过"]' : action.type === 'cancel' ? '[aria-label="通过版本"]' : 'textarea'
    container.value?.querySelector<HTMLElement>(selector)?.focus()
  })
}
</script>

<template>
  <VCard v-if="target && badge" variant="outline" :padding="false" class="min-w-0 !border-[var(--varo-ui-border-lighter)]" role="group" aria-label="版本评审">
    <section ref="container" class="agent-artifact-review grid min-w-0 grid-cols-1 gap-3 p-3 text-sm leading-[22px] text-[var(--varo-agent-foreground)]" :aria-busy="busy" :data-status="target.review.status">
      <header class="flex min-w-0 items-start justify-between gap-2">
        <h3 class="m-0 min-w-0 text-base font-semibold tabular-nums [overflow-wrap:anywhere]">
          {{ target.title }}
        </h3>
        <span class="shrink-0 rounded-full px-2.5 py-1 text-xs leading-[18px] font-medium" :class="badge.color" role="status">{{ busy ? '提交中' : badge.label }}</span>
      </header>
      <p v-if="target.review.status === 'changes-requested' && target.review.reason" class="m-0 rounded-r-xl border-l-[3px] border-[var(--varo-agent-warning)] bg-[var(--varo-agent-warning-soft)] px-3 py-2 whitespace-pre-wrap [overflow-wrap:anywhere]">
        修改原因：{{ target.review.reason }}
      </p>
      <div v-if="target.annotations.length" class="grid min-w-0 grid-cols-1 gap-2" role="list" aria-label="版本批注">
        <div v-for="note in target.annotations" :key="note.id" class="grid min-w-0 grid-cols-1 gap-1 rounded-r-xl border-l-[3px] border-[var(--varo-agent-primary)] bg-[var(--varo-agent-primary-soft)] px-3 py-2 [overflow-wrap:anywhere]" role="listitem">
          <span class="font-semibold text-[var(--varo-ui-primary-text)]">{{ note.author }}</span>
          <span class="whitespace-pre-wrap">{{ note.text }}</span>
        </div>
      </div>
      <span v-else class="text-xs leading-[18px] text-[var(--varo-agent-text)]">此版本暂无批注</span>
      <template v-if="target.review.status === 'pending'">
        <div v-for="step in [editor]" :key="step.key" class="grid min-w-0 grid-cols-1 gap-2">
          <div v-if="step.confirming" class="grid min-w-0 grid-cols-1 gap-3" @keydown.esc.stop="act({ key: step.key, type: 'cancel' })">
            <div class="grid min-w-0 grid-cols-1 gap-1 rounded-r-xl border-l-[3px] border-[var(--varo-agent-primary)] bg-[var(--varo-agent-primary-soft)] p-3" role="status">
              <strong class="font-semibold text-[var(--varo-ui-primary-text)] [overflow-wrap:anywhere]">确认通过「{{ target.title }}」？</strong>
              <span v-if="step.draft.trim()" class="text-xs leading-[18px]">未提交的批注不会一起发送。</span>
            </div>
            <div class="grid min-w-0 grid-cols-2 gap-2">
              <VButton block variant="outline" aria-label="取消通过" @click="act({ key: step.key, type: 'cancel' })">
                取消通过
              </VButton>
              <VButton block :disabled="locked" aria-label="确认通过" @click="act({ key: step.key, type: 'approve' })">
                确认通过
              </VButton>
            </div>
          </div>
          <template v-else>
            <VInput
              type="textarea" :rows="2" :value="step.draft" :disabled="locked" aria-label="评审意见" placeholder="填写批注或修改原因"
              @update:value="act({ key: step.key, type: 'edit', value: $event })"
            />
            <div class="grid min-w-0 grid-cols-3 gap-2 text-sm">
              <VButton block class="min-w-0 !px-1 !text-sm !leading-5" variant="ghost" :disabled="needsText" aria-label="添加批注" @click="act({ key: step.key, type: 'comment' })">
                添加批注
              </VButton>
              <VButton block class="min-w-0 !px-1 !text-sm !leading-5" variant="outline" :disabled="needsText" aria-label="要求修改" @click="act({ key: step.key, type: 'request-changes' })">
                要求修改
              </VButton>
              <VButton block class="min-w-0 !px-1 !text-sm !leading-5" :disabled="locked" aria-label="通过版本" @click="act({ key: step.key, type: 'start' })">
                通过版本
              </VButton>
            </div>
          </template>
        </div>
      </template>
    </section>
  </VCard>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-card.css';
@import '../../styles/varo-icon.css';
@import '../../styles/varo-input.css';
@import '../../styles/varo-agent.css';
</style>
