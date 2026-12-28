<script setup lang="ts">
import type { AgentGenerativeUIIntent } from '../../components/agent-ui/agent-generative-ui.types'
import { computed, shallowRef } from 'wevu'
import { createReportPreview, reportActions, reportReceipt, selectReportFormat } from '../../../../fixtures/agent-generative'
import AgentGenerativeUI from '../../components/agent-ui/AgentGenerativeUI.vue'
import VButton from '../../components/ui/v-button.vue'

const report = shallowRef(createReportPreview())
const receipt = computed(() => reportReceipt(report.value))

function interact(intent: AgentGenerativeUIIntent) {
  const current = report.value
  if (!current.valid || current.surface.id !== intent.surfaceId || current.revision !== intent.revision) { return }
  if (intent.kind === 'choice' && intent.partId === 'format') { report.value = selectReportFormat(current, intent.value) }
  if (intent.kind === 'action' && intent.partId === 'show' && intent.name === 'preview') { report.value = { ...current, preview: true } }
}
function replace(mode: 'streaming' | 'invalid') {
  report.value = createReportPreview(report.value.edition + 1, mode)
}
function finish(mode: 'ready' | 'cancelled' | 'error') {
  if (report.value.surface.status === 'streaming') { report.value = createReportPreview(report.value.edition, mode) }
}
</script>

<template>
  <view class="mx-auto box-border grid min-h-screen w-full max-w-2xl min-w-0 grid-cols-1 content-start gap-4 bg-[var(--varo-ui-bg)] px-4 pt-5 pb-[calc(env(safe-area-inset-bottom)+32px)] text-[var(--varo-ui-text)]" aria-label="日报预览工作台">
    <view class="flex flex-wrap items-center justify-between gap-2">
      <text class="text-2xl font-semibold">
        售后日报预览
      </text>
      <text class="text-xs text-[var(--varo-ui-text-regular)]">
        本地数据 · 不对外发送
      </text>
    </view>
    <view class="grid min-w-0 grid-cols-1 gap-4 rounded-2xl border border-solid border-[var(--varo-agent-border)] bg-[var(--varo-agent-surface)] p-4" aria-label="日报内容">
      <AgentGenerativeUI :surface="report.surface" :selected="report.selected" :allowed-actions="reportActions" @intent="interact" />
      <text v-if="receipt" class="break-words rounded-lg bg-[var(--varo-ui-primary-soft)] p-3 text-sm leading-6 tabular-nums" role="status" data-generative="receipt">
        {{ receipt }}
      </text>
    </view>
    <view v-if="report.surface.status === 'streaming'" class="flex flex-wrap gap-2" role="group" aria-label="生成进度">
      <VButton aria-label="完成生成" @click="finish('ready')">
        完成生成
      </VButton>
      <VButton variant="outline" aria-label="停止生成" @click="finish('cancelled')">
        停止生成
      </VButton>
      <VButton variant="text" aria-label="模拟失败" @click="finish('error')">
        模拟失败
      </VButton>
    </view>
    <view v-else class="flex flex-wrap gap-2" role="group" aria-label="更换内容">
      <VButton variant="outline" aria-label="换一份日报" @click="replace('streaming')">
        换一份日报
      </VButton>
      <VButton v-if="report.valid" variant="text" aria-label="载入无效内容" @click="replace('invalid')">
        载入无效内容
      </VButton>
    </view>
  </view>
</template>

<json lang="jsonc">
{ "$schema": "https://vite.icebreaker.top/page.json", "navigationBarTitleText": "Agent Generative UI", "usingComponents": {} }
</json>
