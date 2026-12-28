<script setup lang="ts">
import type { AgentArtifactItem } from '../agent-ui/advanced-types'
import type { AgentArtifactReviewIntent, AgentArtifactSelection } from '../agent-ui/agent-artifact-review.types'
import type { AgentArtifactWorkspaceProps, ArtifactView } from './agent-artifact-workspace.types'
import { computed, onBeforeUnmount, shallowRef, watch } from 'wevu'
import AgentArtifact from '../agent-ui/AgentArtifact.vue'
import AgentArtifactReview from '../agent-ui/AgentArtifactReview.vue'
import AgentFileDiff from '../agent-ui/AgentFileDiff.vue'
import VButton from '../ui/v-button.vue'
import AgentArtifactChoice from './agent-artifact-choice.vue'
import { artifactChoiceGroups, artifactDestination, artifactDiffLabels, artifactPreview, isCurrentArtifactReview } from './agent-artifact-workspace.types'

defineOptions({
  properties: {
    files: { type: Array, value: [] },
    selection: { type: null, value: null },
  },
})
const props = withDefaults(defineProps<AgentArtifactWorkspaceProps>(), { disabled: false, busy: false })
const emit = defineEmits<{
  select: [selection: AgentArtifactSelection]
  review: [intent: AgentArtifactReviewIntent]
}>()
const local = shallowRef<AgentArtifactSelection | null>(null)
const view = shallowRef<ArtifactView>('content')
const files = computed(() => props.files ?? [])
const locked = computed(() => props.disabled || props.busy)
const preview = computed(() => artifactPreview(files.value, props.selection ?? local.value))
const previews = computed(() => preview.value ? [preview.value] : [])
const groups = computed(() => artifactChoiceGroups(files.value, preview.value, view.value, locked.value))
const emptyText = computed(() => files.value.length ? '版本不可用，请重新选择文件。' : '暂无产物')
const expanded = computed(() => view.value === 'full')
const reviewDisabled = computed(() => props.disabled || expanded.value)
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

function choose(key: string) {
  if (disposed || locked.value) { return }
  const destination = artifactDestination(groups.value, key)
  if (!destination) { return }
  if (typeof destination === 'string') { view.value = destination; return }
  if (props.selection == null) { local.value = destination }
  emit('select', destination)
}

function open(artifact: AgentArtifactItem) {
  if (!disposed && view.value === 'content' && artifact.id === preview.value?.key) { view.value = 'full' }
}

function close() {
  if (!disposed && expanded.value) { view.value = 'content' }
}

function review(intent: AgentArtifactReviewIntent) {
  if (!disposed && !locked.value && !expanded.value && isCurrentArtifactReview(preview.value, intent)) { emit('review', intent) }
}
</script>

<template>
  <view class="agent-artifact-workspace grid min-w-0 grid-cols-1 gap-3 text-sm leading-[22px] text-[var(--varo-agent-foreground)]" role="region" aria-label="产物工作台">
    <view v-if="groups.length" class="grid min-w-0 grid-cols-1 gap-2 rounded-[var(--varo-agent-radius)] border border-[var(--varo-ui-border-lighter)] bg-[var(--varo-agent-surface)] p-3">
      <view v-for="group in groups" :key="group.label" class="flex min-w-0 items-center gap-2" role="group" :aria-label="group.label">
        <text class="w-9 shrink-0 text-xs leading-[18px] text-[var(--varo-agent-text)]">
          {{ group.label }}
        </text>
        <view class="grid min-w-0 flex-1 grid-cols-2 gap-1 rounded-xl bg-[var(--varo-agent-fill)] p-1">
          <AgentArtifactChoice v-for="choice in group.choices" :key="choice.key" :choice="choice" @choose="choose" />
        </view>
      </view>
    </view>
    <view v-for="item in previews" :key="item.key" class="grid min-w-0 grid-cols-1 gap-3">
      <view class="min-w-0 break-all" :class="previewClass">
        <AgentArtifact v-if="view === 'content'" :artifact="item.artifact" @open="open" />
        <AgentFileDiff
          v-else-if="view === 'diff'" :filename="item.filename" :lines="item.diff" :labels="artifactDiffLabels"
          view="unified" wrap indicators="classic" :show-actions="false" :show-toolbar="false"
        />
        <view v-else class="grid min-w-0 grid-cols-1 gap-3 rounded-xl bg-[var(--varo-agent-surface)] p-3">
          <view class="flex min-w-0 items-center justify-between gap-2">
            <text class="min-w-0 break-all text-base font-semibold">
              {{ item.target.title }}
            </text>
            <VButton class-name="shrink-0 !px-3" variant="outline" aria-label="返回预览" @click="close">
              返回预览
            </VButton>
          </view>
          <scroll-view scroll-y class="max-h-[60vh] w-full min-w-0 rounded-lg bg-[var(--varo-agent-fill)]">
            <text class="block min-w-0 p-3 font-mono leading-[22px] whitespace-pre-wrap break-all">
              {{ item.artifact.content }}
            </text>
          </scroll-view>
        </view>
      </view>
      <view class="min-w-0" :hidden="expanded">
        <AgentArtifactReview :target="item.target" :disabled="reviewDisabled" :busy="busy" @review="review" />
      </view>
    </view>
    <text v-if="!previews.length" class="rounded-xl bg-[var(--varo-agent-surface)] p-3 text-[var(--varo-agent-text)]" role="status">
      {{ emptyText }}
    </text>
  </view>
</template>

<json lang="jsonc">
{ "component": true, "styleIsolation": "apply-shared" }
</json>
