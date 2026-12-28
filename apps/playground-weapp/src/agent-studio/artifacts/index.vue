<script setup lang="ts">
import type { AgentArtifactReviewIntent, AgentArtifactSelection } from '../../components/agent-ui/agent-artifact-review.types'
import type { AgentArtifactFile, AgentArtifactVersion } from '../../components/blocks/agent-artifact-workspace.types'
import { computed, shallowRef } from 'wevu'
import { createArtifactFiles } from '../../../../fixtures/agent-artifacts'
import { artifactReviewBadge } from '../../components/agent-ui/agent-artifact-review.types'
import { artifactPreview } from '../../components/blocks/agent-artifact-workspace.types'
import AgentArtifactWorkspace from '../../components/blocks/agent-artifact-workspace.vue'

const files = shallowRef<readonly AgentArtifactFile[]>(createArtifactFiles())
const selection = shallowRef<AgentArtifactSelection>({ fileId: 'report', versionId: 'v2' })
const badge = computed(() => artifactReviewBadge(artifactPreview(files.value, selection.value)?.target ?? null))

function review(intent: AgentArtifactReviewIntent) {
  if (intent.fileId !== selection.value.fileId || intent.versionId !== selection.value.versionId) { return }
  files.value = files.value.map((file) => {
    if (file.id !== intent.fileId) { return file }
    const versions = file.versions.map((version): AgentArtifactVersion => {
      if (version.id !== intent.versionId || version.review.status !== 'pending') { return version }
      if (intent.action === 'comment') {
        const note = { id: `local-${version.annotations.length}`, author: '我', text: intent.text }
        return { ...version, annotations: [...version.annotations, note] }
      }
      return { ...version, review: intent.action === 'approve' ? { status: 'approved' } : { status: 'changes-requested', reason: intent.reason } }
    })
    return { ...file, versions }
  })
}
</script>

<template>
  <view class="mx-auto box-border grid min-h-screen w-full max-w-2xl min-w-0 grid-cols-1 content-start gap-3 bg-[var(--varo-ui-bg)] px-3 pt-3 pb-[calc(env(safe-area-inset-bottom)+24px)] text-sm leading-[22px] text-[var(--varo-ui-text)]" aria-label="日报产物评审">
    <view class="grid min-w-0 grid-cols-1 gap-1">
      <view class="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <text class="text-lg font-semibold">
          日报产物评审
        </text>
        <view v-if="badge" class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-[18px] font-medium" :class="badge.color">
          <view class="size-1.5 rounded-full bg-current" aria-hidden="true" />
          <text>{{ badge.label }}</text>
        </view>
      </view>
      <text class="text-xs leading-[18px] text-[var(--varo-ui-text-regular)]">
        核对日报和实收算法。批注与结论只记录在所选版本。
      </text>
    </view>
    <AgentArtifactWorkspace :files="files" :selection="selection" @select="selection = $event" @review="review" />
    <text class="justify-self-center text-xs leading-[18px] text-[var(--varo-ui-text-regular)]">
      本地数据 · 不对外发布
    </text>
  </view>
</template>

<json lang="jsonc">
{ "$schema": "https://vite.icebreaker.top/page.json", "navigationBarTitleText": "Agent Artifacts", "usingComponents": {} }
</json>
