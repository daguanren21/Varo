<script setup lang="ts">
import type { ReportSection } from '../../../../fixtures/agent-runs'
import { computed, shallowRef } from 'wevu'
import { createReportRun, recoverReport, reportNodes, reportSections, reportTasks, restoreReport } from '../../../../fixtures/agent-runs'
import AgentCheckpoint from '../../components/agent-ui/AgentCheckpoint.vue'
import AgentRunTree from '../../components/agent-ui/AgentRunTree.vue'
import AgentTaskCenter from '../../components/blocks/agent-task-center.vue'
import VButton from '../../components/ui/v-button.vue'

const run = shallowRef(createReportRun())
const since = shallowRef(run.value.loadedAt - 1)
const section = shallowRef<ReportSection>('tasks')
const selectedId = shallowRef('')
const sections = computed(() => reportSections(section.value))
const sectionStyles = {
  solid: '!min-h-10 !rounded-lg !bg-[var(--varo-ui-surface)] !px-1 !text-sm !text-[var(--varo-ui-primary-text)] !shadow-[var(--varo-ui-shadow-sm)]',
  outline: '!min-h-10 !rounded-lg !px-1 !text-sm !font-medium !text-[var(--varo-ui-text-regular)]',
}
const current = computed(() => run.value.current)
const tasks = computed(() => reportTasks(run.value))
const nodes = computed(() => reportNodes(run.value))
const selected = computed(() => {
  if (!selectedId.value) { return }
  const rows = section.value === 'tasks' ? tasks.value : nodes.value
  return rows.find(row => row.id === selectedId.value)
})

function view(next: ReportSection) {
  if (next === section.value) { return }
  selectedId.value = ''
  section.value = next
}
function acknowledge(watermark: number) {
  if (watermark > since.value && watermark <= run.value.updatedAt) { since.value = watermark }
}
function retry(id: string) {
  if (section.value === 'tasks' && current.value.id === 'audit') { run.value = recoverReport(run.value, id) }
}
function resume() {
  if (current.value.id === 'orders') { run.value = recoverReport(run.value, 'refund') }
}
function restore(intent: { id: string, revision: string }) {
  if (section.value !== 'history') { return }
  const next = restoreReport(run.value, intent)
  if (next === run.value) { return }
  run.value = next
  view('tasks')
}
</script>

<template>
  <view class="mx-auto box-border grid min-h-screen w-full max-w-2xl min-w-0 grid-cols-1 content-start gap-3 bg-[var(--varo-ui-bg)] p-3 pb-[calc(env(safe-area-inset-bottom)+12px)] text-sm text-[var(--varo-ui-text)]" aria-label="售后日报工作台">
    <view class="grid min-w-0 grid-cols-1 gap-1">
      <view class="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <text class="text-lg font-semibold">
          售后日报
        </text>
        <text class="rounded-full bg-[var(--varo-ui-surface)] px-2 py-1 text-xs text-[var(--varo-ui-text-regular)]">
          本地数据 · 不对外发布
        </text>
      </view>
      <text class="min-w-0 leading-[22px] text-[var(--varo-ui-text-regular)] [overflow-wrap:anywhere]" role="status" data-report="current">
        {{ current.summary }}
      </text>
      <VButton v-if="current.id === 'orders'" block @click="resume">
        从备份继续核对
      </VButton>
    </view>
    <view class="grid min-w-0 grid-cols-3 rounded-xl bg-[var(--varo-ui-surface-muted)] p-1" role="group" aria-label="工作台视图">
      <VButton v-for="item in sections" :key="item.id" :class-name="sectionStyles[item.variant]" block variant="ghost" :aria-pressed="item.active" :aria-label="item.title" @click="view(item.id)">
        {{ item.title }}
      </VButton>
    </view>
    <view v-if="selected" class="grid min-w-0 grid-cols-1 gap-1 rounded-r-xl border-l-2 border-[var(--varo-ui-primary-text)] bg-[var(--varo-ui-primary-soft)] px-3 pt-1 pb-3 [overflow-wrap:anywhere]" data-report="detail">
      <view class="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <text class="min-w-0 text-base font-semibold">
          {{ selected.title }}
        </text>
        <VButton variant="text" class-name="!min-h-10 !px-2 !text-sm" @click="selectedId = ''">
          关闭详情
        </VButton>
      </view>
      <text class="leading-[22px]">
        {{ selected.summary }}
      </text>
    </view>
    <AgentTaskCenter v-if="section === 'tasks'" :tasks="tasks" :since="since" @acknowledge="acknowledge" @retry="retry" @open="selectedId = $event" />
    <AgentRunTree v-else-if="section === 'tree'" :nodes="nodes" :selected-id="selectedId" @select="selectedId = $event" />
    <AgentCheckpoint v-else :checkpoints="run.checkpoints" :current-id="current.id" @restore="restore" />
  </view>
</template>

<json lang="jsonc">
{ "$schema": "https://vite.icebreaker.top/page.json", "navigationBarTitleText": "Agent Runs", "usingComponents": {} }
</json>
