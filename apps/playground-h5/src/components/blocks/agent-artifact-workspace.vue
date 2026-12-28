<script setup lang="ts">
import type { AgentArtifactItem } from '../agent-ui/advanced-types'
import type { AgentArtifactReviewIntent, AgentArtifactSelection } from '../agent-ui/agent-artifact-review.types'
import type { AgentArtifactWorkspaceProps, ArtifactChoice, ArtifactView } from './agent-artifact-workspace.types'
import { computed, nextTick, onBeforeUnmount, shallowRef, watch } from 'vue'
import { AgentFileDiff } from '../agent-ui/advanced'
import AgentArtifactReview from '../agent-ui/AgentArtifactReview.vue'
import { AgentArtifact } from '../agent-ui/supplemental'
import { VButton } from '../ui/button'
import { artifactChoiceGroups, artifactDiffLabels, artifactPreview, isCurrentArtifactReview } from './agent-artifact-workspace.types'

const props = defineProps<AgentArtifactWorkspaceProps>()
const emit = defineEmits<{
  select: [selection: AgentArtifactSelection]
  review: [intent: AgentArtifactReviewIntent]
}>()
const container = shallowRef<HTMLElement>()
const local = shallowRef<AgentArtifactSelection | null>(null)
const view = shallowRef<ArtifactView>('content')
const files = computed(() => props.files ?? [])
const locked = computed(() => Boolean(props.disabled || props.busy))
const preview = computed(() => artifactPreview(files.value, props.selection ?? local.value))
const groups = computed(() => artifactChoiceGroups(files.value, preview.value, view.value, locked.value))
const previewClass = String.raw`
  [&_.agent-artifact\_\_header]:!items-center [&_.agent-artifact\_\_header]:!py-2
  [&_.agent-artifact\_\_open]:!min-h-10 [&_.agent-artifact\_\_open]:!text-sm
  [&_.agent-artifact\_\_body]:!p-3 [&_.agent-artifact\_\_body]:!text-sm [&_.agent-artifact\_\_body]:!leading-[22px]
  [&_.agent-file-diff\_\_collapse]:!size-10 [&_.agent-file-diff\_\_collapse]:!min-h-10
  [&_.agent-file-diff\_\_line]:!min-h-10 [&_.agent-file-diff\_\_line]:!items-center [&_.agent-file-diff\_\_hunk]:!min-h-10
  [&_.agent-file-diff\_\_code]:!text-xs [&_.agent-file-diff\_\_code]:!break-all
`
let disposed = false
onBeforeUnmount(() => { disposed = true })
watch(() => preview.value?.key, () => { view.value = 'content' }, { flush: 'sync' })

function choose(choice: ArtifactChoice) {
  if (disposed || locked.value || choice.selected || choice.disabled || !groups.value.some(group => group.choices.includes(choice))) { return }
  const { destination } = choice
  if (!destination) { return }
  if (typeof destination === 'string') { view.value = destination; return }
  if (props.selection == null) { local.value = destination }
  emit('select', destination)
}

function open(artifact: AgentArtifactItem) {
  if (disposed || view.value !== 'content' || artifact.id !== preview.value?.key) { return }
  view.value = 'full'
  void nextTick(() => container.value?.querySelector<HTMLElement>('[aria-label="返回预览"]')?.focus())
}

function close() {
  if (disposed || view.value !== 'full') { return }
  view.value = 'content'
  void nextTick(() => container.value?.querySelector<HTMLElement>('.agent-artifact__open')?.focus())
}

function review(intent: AgentArtifactReviewIntent) {
  if (!disposed && !locked.value && view.value !== 'full' && isCurrentArtifactReview(preview.value, intent)) { emit('review', intent) }
}
</script>

<template>
  <section ref="container" class="agent-artifact-workspace grid min-w-0 grid-cols-1 gap-3 text-sm leading-[22px] text-[var(--varo-agent-foreground)]" aria-label="产物工作台">
    <div v-if="groups.length" class="grid min-w-0 grid-cols-1 gap-2 rounded-[var(--varo-agent-radius)] border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-agent-surface)] p-3">
      <div v-for="group in groups" :key="group.label" class="flex min-w-0 items-center gap-2" role="group" :aria-label="group.label">
        <span class="w-9 shrink-0 text-xs leading-[18px] text-[var(--varo-agent-text)]">{{ group.label }}</span>
        <div class="grid min-w-0 flex-1 grid-cols-2 gap-1 rounded-xl bg-[var(--varo-agent-fill)] p-1">
          <VButton
            v-for="choice in group.choices" :key="choice.key" block size="sm" class="!min-h-10 min-w-0 !rounded-lg !border-transparent !px-1" :variant="choice.variant" :aria-label="choice.label"
            :aria-pressed="choice.selected" :disabled="choice.disabled" @click="choose(choice)"
          >
            <span class="min-w-0 py-1 text-sm leading-5 whitespace-pre-wrap break-all tabular-nums" :class="choice.selected ? 'font-semibold text-[var(--varo-ui-primary-text)]' : 'font-normal text-[var(--varo-agent-text)]'">{{ choice.label }}</span>
          </VButton>
        </div>
      </div>
    </div>
    <template v-if="preview">
      <div :key="preview.key" class="min-w-0 break-all" :class="previewClass">
        <AgentArtifact v-if="view === 'content'" :artifact="preview.artifact" @open="open" />
        <AgentFileDiff
          v-else-if="view === 'diff'" :filename="preview.filename" :lines="preview.diff" :labels="artifactDiffLabels"
          view="unified" wrap indicators="classic" :show-actions="false" :show-toolbar="false"
        />
        <div v-else class="grid min-w-0 grid-cols-1 gap-3 rounded-xl bg-[var(--varo-agent-surface)] p-3" @keydown.esc.stop="close">
          <div class="flex min-w-0 items-center justify-between gap-2">
            <strong class="min-w-0 break-all text-base font-semibold">{{ preview.target.title }}</strong>
            <VButton class="shrink-0 !px-3" variant="outline" aria-label="返回预览" @click="close">
              返回预览
            </VButton>
          </div>
          <pre class="m-0 max-h-[60dvh] min-w-0 overflow-y-auto rounded-lg bg-[var(--varo-agent-fill)] p-3 font-mono leading-[22px] whitespace-pre-wrap break-all" tabindex="0">{{ preview.artifact.content }}</pre>
        </div>
      </div>
      <div class="min-w-0" :hidden="view === 'full'">
        <AgentArtifactReview :target="preview.target" :disabled="disabled || view === 'full'" :busy="busy" @review="review" />
      </div>
    </template>
    <p v-else class="m-0 rounded-xl bg-[var(--varo-agent-surface)] p-3 text-[var(--varo-agent-text)]" role="status">
      {{ files.length ? '版本不可用，请重新选择文件。' : '暂无产物' }}
    </p>
  </section>
</template>

<style>
/* Registry styles: generated from the dependency closure. */
@import '../../styles/varo.css';
@import '../../styles/varo-icon.css';
@import '../../styles/varo-file-type.css';
@import '../../styles/varo-agent.css';
@import '../agent-ui/agent-advanced.css';
@import '../agent-ui/agent-artifact.css';
@import '../../styles/varo-button.css';
@import '../../styles/varo-card.css';
@import '../../styles/varo-input.css';
</style>
